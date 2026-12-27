import { Annotation, Command, StateGraph, START, END, interrupt, type BaseCheckpointSaver } from '@langchain/langgraph';

// What a queue of things waiting for a person must offer.
export type ReviewQueue<Item, Decision> = {
  findById(id: string): Promise<Item | null>;
  listPending(): Promise<Item[]>;
  // Only a pending item can be decided. False if it no longer was.
  decide(id: string, decision: Decision): Promise<boolean>;
};

export type DecisionOutcome = 'decided' | 'not_found' | 'already_decided';

// One graph run per item: it stops at `interrupt()` until a person resumes it.
// Writing the decision is a separate node because a resumed node runs again
// from its first line.
function buildReviewGraph<Decision>(
  decide: (id: string, decision: Decision) => Promise<boolean>,
  threadPrefix: string,
  checkpointer: BaseCheckpointSaver,
) {
  const ReviewState = Annotation.Root({
    requestId: Annotation<string>,
    decision: Annotation<Decision>,
    applied: Annotation<boolean>,
  });

  return new StateGraph(ReviewState)
    .addNode('review', (state) => ({
      decision: interrupt<{ requestId: string }, Decision>({ requestId: state.requestId }),
    }))
    .addNode('apply', async (state, config) => {
      // From the thread id, which reviews paused by earlier versions also have.
      const id = String(config.configurable?.thread_id).slice(threadPrefix.length);
      return { applied: await decide(id, state.decision) };
    })
    .addEdge(START, 'review')
    .addEdge('review', 'apply')
    .addEdge('apply', END)
    .compile({ checkpointer });
}

export class HumanReview<Item extends { id: string; status: string }, Decision extends string> {
  private readonly queue: ReviewQueue<Item, Decision>;
  private readonly threadPrefix: string;
  private readonly graph: ReturnType<typeof buildReviewGraph<Decision>>;

  constructor(queue: ReviewQueue<Item, Decision>, threadPrefix: string, checkpointer: BaseCheckpointSaver) {
    this.queue = queue;
    this.threadPrefix = threadPrefix;
    this.graph = buildReviewGraph<Decision>((id, decision) => queue.decide(id, decision), threadPrefix, checkpointer);
  }

  listPending(): Promise<Item[]> {
    return this.queue.listPending();
  }

  // Never call this from inside another graph: the pause would propagate to it.
  async openPendingReviews(): Promise<void> {
    for (const item of await this.queue.listPending()) await this.pause(item.id);
  }

  async decide(id: string, decision: Decision): Promise<DecisionOutcome> {
    const item = await this.queue.findById(id);
    if (!item) return 'not_found';
    if (item.status !== 'pending') return 'already_decided';

    await this.pause(id);
    const result = await this.graph.invoke(new Command({ resume: decision }), this.thread(id));
    return result.applied ? 'decided' : 'already_decided';
  }

  private async pause(id: string): Promise<void> {
    const { next } = await this.graph.getState(this.thread(id));
    if (next.length === 0) await this.graph.invoke({ requestId: id }, this.thread(id));
  }

  private thread(id: string) {
    return { configurable: { thread_id: `${this.threadPrefix}${id}` } };
  }
}
