import type { PostgresSaver } from '@langchain/langgraph-checkpoint-postgres';
import type { LLMPort } from './ports/LLMPort.ts';
import type { OrderLookupPort } from './ports/OrderLookupPort.ts';
import { buildChatGraph } from './graph.ts';

// Factory that receives the already-implemented ports (coming from the
// composition root) and returns the compiled graph, ready for the use case
// to call.
export function createChatGraph(llm: LLMPort, orderLookup: OrderLookupPort, checkpointer: PostgresSaver) {
  return buildChatGraph(llm, orderLookup, checkpointer);
}
