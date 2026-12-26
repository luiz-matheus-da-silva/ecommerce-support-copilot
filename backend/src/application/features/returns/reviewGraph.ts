import { Annotation, StateGraph, START, END, interrupt, type BaseCheckpointSaver } from '@langchain/langgraph';
import type { ReturnDecision } from '../../../domain/entities/ReturnRequest.ts';
import type { ReturnRequestPort } from './ports/ReturnRequestPort.ts';

const ReviewState = Annotation.Root({
  returnRequestId: Annotation<string>,
  decision: Annotation<ReturnDecision>,
  applied: Annotation<boolean>,
});

// One run per return request: it stops at `interrupt()` until a person
// resumes it. Writing the decision is a separate node because a resumed node
// runs again from its first line.
export function buildReturnReviewGraph(returns: ReturnRequestPort, checkpointer: BaseCheckpointSaver) {
  return new StateGraph(ReviewState)
    .addNode('review', (state) => ({
      decision: interrupt<{ returnRequestId: string }, ReturnDecision>({ returnRequestId: state.returnRequestId }),
    }))
    .addNode('apply', async (state) => ({ applied: await returns.decide(state.returnRequestId, state.decision) }))
    .addEdge(START, 'review')
    .addEdge('review', 'apply')
    .addEdge('apply', END)
    .compile({ checkpointer });
}
