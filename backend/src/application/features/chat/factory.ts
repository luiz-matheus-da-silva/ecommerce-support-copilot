import type { PostgresSaver } from '@langchain/langgraph-checkpoint-postgres';
import type { ToolCallingPort } from './ports/ToolCallingPort.ts';
import type { OrderLookupPort } from './ports/OrderLookupPort.ts';
import type { ProductSearchPort } from './ports/ProductSearchPort.ts';
import { buildChatGraph } from './graph.ts';

// Factory that receives the already-implemented ports (coming from the
// composition root) and returns the compiled graph, ready for the use case
// to call.
export function createChatGraph(
  llm: ToolCallingPort,
  orderLookup: OrderLookupPort,
  productSearch: ProductSearchPort,
  checkpointer?: PostgresSaver,
) {
  return buildChatGraph(llm, orderLookup, productSearch, checkpointer);
}
