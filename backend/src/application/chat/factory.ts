import type { LLMPort } from '../ports/LLMPort.ts';
import type { OrderRepositoryPort } from '../ports/OrderRepositoryPort.ts';
import { buildChatGraph } from './graph.ts';

// Factory that receives the already-implemented ports (coming from the
// composition root) and returns the compiled graph, ready for the use case
// to call.
export function createChatGraph(llm: LLMPort, orderRepository: OrderRepositoryPort) {
  return buildChatGraph(llm, orderRepository);
}
