import { MessagesZodMeta } from '@langchain/langgraph';
import { withLangGraph } from '@langchain/langgraph/zod';
import type { BaseMessage } from '@langchain/core/messages';
import { z } from 'zod/v3';

export const DOMAINS = ['orders', 'catalog', 'returns', 'general'] as const;
export type Domain = (typeof DOMAINS)[number];

// Shared by the parent graph and every specialist subgraph.
export const ChatStateAnnotation = z.object({
  messages: withLangGraph(z.custom<BaseMessage[]>(), MessagesZodMeta),

  // The frontend's language switcher ('pt-BR' | 'en-US' | 'es'). Only a
  // fallback: the reply follows the language the customer writes in.
  locale: z.string().optional(),

  // Specialist chosen by the supervisor for the current message.
  domain: z.enum(DOMAINS).optional(),

  // The current message was registered as a serious complaint.
  escalated: z.boolean().optional(),
});

export type ChatState = z.infer<typeof ChatStateAnnotation>;
