import {
  StateGraph,
  START,
  END,
  MessagesZodMeta,
} from '@langchain/langgraph';
import { withLangGraph } from '@langchain/langgraph/zod';
import type { AIMessage, BaseMessage } from '@langchain/core/messages';
import type { PostgresSaver } from '@langchain/langgraph-checkpoint-postgres';
import { z } from 'zod/v3';

import type { ToolCallingPort } from './ports/ToolCallingPort.ts';
import type { OrderLookupPort } from './ports/OrderLookupPort.ts';
import type { ProductSearchPort } from './ports/ProductSearchPort.ts';
import { createAgentNode } from './nodes/agentNode.ts';
import { createToolsNode } from './nodes/toolsNode.ts';
import { createGetOrderStatusTool } from './tools/getOrderStatusTool.ts';
import { createSearchProductsTool } from './tools/searchProductsTool.ts';

const ChatStateAnnotation = z.object({
  messages: withLangGraph(z.custom<BaseMessage[]>(), MessagesZodMeta),

  // The frontend's language switcher ('pt-BR' | 'en-US' | 'es'). Only a
  // fallback: the reply follows the language the customer writes in.
  locale: z.string().optional(),
});

export type ChatState = z.infer<typeof ChatStateAnnotation>;

// A pure function of state, so it has a unit test of its own.
export function routeAfterAgent(state: ChatState): 'tools' | typeof END {
  const lastMessage = state.messages.at(-1) as AIMessage | undefined;
  return lastMessage?.tool_calls?.length ? 'tools' : END;
}

// This function only receives PORTS (interfaces), never concrete Prisma or
// OpenRouter classes. The composition root (main/container.ts) decides the
// concrete implementation — this inversion is what keeps the graph
// (orchestration rule, application layer) independent of infrastructure,
// rather than the other way around.
export function buildChatGraph(
  llm: ToolCallingPort,
  orderLookup: OrderLookupPort,
  productSearch: ProductSearchPort,
  checkpointer?: PostgresSaver,
) {
  const tools = [createGetOrderStatusTool(orderLookup), createSearchProductsTool(productSearch)];

  const workflow = new StateGraph({
    stateSchema: ChatStateAnnotation,
  })
    .addNode('agent', createAgentNode(llm, tools))
    .addNode('tools', createToolsNode(tools))

    .addEdge(START, 'agent')
    .addConditionalEdges('agent', routeAfterAgent, ['tools', END])
    .addEdge('tools', 'agent');

  return workflow.compile({ checkpointer });
}
