import type { LLMPort } from '../ports/LLMPort.ts';
import type { OrderRepositoryPort } from '../ports/OrderRepositoryPort.ts';
import { buildChatGraph } from './graph.ts';

// Fábrica que recebe as portas já implementadas (vindas do composition root) e
// devolve o grafo compilado, pronto para ser usado pelo caso de uso.
export function createChatGraph(llm: LLMPort, orderRepository: OrderRepositoryPort) {
  return buildChatGraph(llm, orderRepository);
}
