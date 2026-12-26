import {
  StateGraph,
  START,
  END,
  MessagesZodMeta,
} from '@langchain/langgraph';
import { withLangGraph } from '@langchain/langgraph/zod';
import type { BaseMessage } from '@langchain/core/messages';
import type { PostgresSaver } from '@langchain/langgraph-checkpoint-postgres';
import { z } from 'zod/v3';

import type { LLMPort } from './ports/LLMPort.ts';
import type { OrderLookupPort } from './ports/OrderLookupPort.ts';
import { createIdentifyIntentNode } from './nodes/identifyIntentNode.ts';
import { createOrderStatusNode } from './nodes/orderStatusNode.ts';
import { createMessageGeneratorNode } from './nodes/messageGeneratorNode.ts';

// State that flows between nodes. Compared to the original medical
// appointment project, the structure is identical in spirit — only the
// domain fields changed (orderNumber/orderData instead of
// professionalId/appointmentData).
const ChatStateAnnotation = z.object({
  messages: withLangGraph(z.custom<BaseMessage[]>(), MessagesZodMeta),

  intent: z.enum(['order_status', 'unknown']).optional(),
  orderNumber: z.string().optional(),
  customerEmail: z.string().optional(),
  // Which language the reply should be written in ('pt-BR' | 'en-US' |
  // 'es'), set from the frontend's language switcher. Only the
  // messageGeneratorNode reads this — everything else is language-agnostic.
  locale: z.string().optional(),

  actionSuccess: z.boolean().optional(),
  actionError: z.string().optional(),
  orderData: z.any().optional(),

  error: z.string().optional(),
});

export type ChatState = z.infer<typeof ChatStateAnnotation>;

// Extracted (not an inline arrow function) specifically so it has a unit
// test of its own — a pure function of state, no I/O, no LLM call.
export function routeAfterIdentifyIntent(state: ChatState): 'orderStatus' | 'message' {
  if (state.error || state.intent !== 'order_status') {
    return 'message';
  }
  return 'orderStatus';
}

// This function only receives PORTS (interfaces), never concrete Prisma or
// OpenRouter classes. The composition root (main/container.ts) decides the
// concrete implementation — this inversion is what keeps the graph
// (orchestration rule, application layer) independent of infrastructure,
// rather than the other way around.
export function buildChatGraph(llm: LLMPort, orderLookup: OrderLookupPort, checkpointer: PostgresSaver) {
  const workflow = new StateGraph({
    stateSchema: ChatStateAnnotation,
  })
    .addNode('identifyIntent', createIdentifyIntentNode(llm))
    .addNode('orderStatus', createOrderStatusNode(orderLookup))
    .addNode('message', createMessageGeneratorNode(llm))

    .addEdge(START, 'identifyIntent')

    .addConditionalEdges('identifyIntent', routeAfterIdentifyIntent, {
      orderStatus: 'orderStatus',
      message: 'message',
    })

    .addEdge('orderStatus', 'message')
    .addEdge('message', END);

  return workflow.compile({ checkpointer });
}
