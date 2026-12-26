import { Command, type BaseCheckpointSaver } from '@langchain/langgraph';
import type { ReturnDecision, ReturnRequest } from '../../../domain/entities/ReturnRequest.ts';
import type { ReturnRequestPort } from './ports/ReturnRequestPort.ts';
import { buildReturnReviewGraph } from './reviewGraph.ts';

export type DecisionOutcome = 'decided' | 'not_found' | 'already_decided';

export class ReturnReviewService {
  private readonly returns: ReturnRequestPort;
  private readonly graph: ReturnType<typeof buildReturnReviewGraph>;

  constructor(returns: ReturnRequestPort, checkpointer: BaseCheckpointSaver) {
    this.returns = returns;
    this.graph = buildReturnReviewGraph(returns, checkpointer);
  }

  listPending(): Promise<ReturnRequest[]> {
    return this.returns.listPending();
  }

  // Never call this from inside another graph: the pause would propagate to it.
  async openPendingReviews(): Promise<void> {
    for (const request of await this.returns.listPending()) await this.pause(request.id);
  }

  async decide(id: string, decision: ReturnDecision): Promise<DecisionOutcome> {
    const request = await this.returns.findById(id);
    if (!request) return 'not_found';
    if (request.status !== 'pending') return 'already_decided';

    await this.pause(id);
    const result = await this.graph.invoke(new Command({ resume: decision }), this.thread(id));
    return result.applied ? 'decided' : 'already_decided';
  }

  private async pause(id: string): Promise<void> {
    const { next } = await this.graph.getState(this.thread(id));
    if (next.length === 0) await this.graph.invoke({ returnRequestId: id }, this.thread(id));
  }

  private thread(id: string) {
    return { configurable: { thread_id: `return-review-${id}` } };
  }
}
