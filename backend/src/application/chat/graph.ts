import {
  StateGraph,
  START,
  END,
  MessagesZodMeta,
} from '@langchain/langgraph';
import { withLangGraph } from '@langchain/langgraph/zod';
import type { BaseMessage } from '@langchain/core/messages';
import { z } from 'zod/v3';

import type { LLMPort } from '../ports/LLMPort.ts';
import type { OrderRepositoryPort } from '../ports/OrderRepositoryPort.ts';
import { createIdentifyIntentNode } from './nodes/identifyIntentNode.ts';
import { createOrderStatusNode } from './nodes/orderStatusNode.ts';
import { createMessageGeneratorNode } from './nodes/messageGeneratorNode.ts';

// Estado que flui entre os nós. Comparado ao projeto de agendamento médico, a
// estrutura é idêntica no espírito — só os campos de domínio mudaram
// (orderNumber/orderData em vez de professionalId/appointmentData).
const ChatStateAnnotation = z.object({
  messages: withLangGraph(z.custom<BaseMessage[]>(), MessagesZodMeta),

  intent: z.enum(['order_status', 'unknown']).optional(),
  orderNumber: z.string().optional(),
  customerEmail: z.string().optional(),

  actionSuccess: z.boolean().optional(),
  actionError: z.string().optional(),
  orderData: z.any().optional(),

  error: z.string().optional(),
});

export type ChatState = z.infer<typeof ChatStateAnnotation>;

// Esta função só recebe PORTAS (interfaces), nunca classes concretas do Prisma ou
// do OpenRouter. Quem decide a implementação concreta é o composition root
// (main/container.ts) — é essa inversão que faz o grafo (regra de orquestração,
// camada de aplicação) não depender de infraestrutura, e sim o contrário.
export function buildChatGraph(llm: LLMPort, orderRepository: OrderRepositoryPort) {
  const workflow = new StateGraph({
    stateSchema: ChatStateAnnotation,
  })
    .addNode('identifyIntent', createIdentifyIntentNode(llm))
    .addNode('orderStatus', createOrderStatusNode(orderRepository))
    .addNode('message', createMessageGeneratorNode(llm))

    .addEdge(START, 'identifyIntent')

    .addConditionalEdges(
      'identifyIntent',
      (state: ChatState): string => {
        if (state.error || state.intent !== 'order_status') {
          return 'message';
        }
        return 'orderStatus';
      },
      {
        orderStatus: 'orderStatus',
        message: 'message',
      },
    )

    .addEdge('orderStatus', 'message')
    .addEdge('message', END);

  return workflow.compile();
}
