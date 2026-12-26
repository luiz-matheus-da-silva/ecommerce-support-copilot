import { StateGraph, START, END, type BaseCheckpointSaver } from '@langchain/langgraph';

import { ChatStateAnnotation, DOMAINS, type ChatState, type Domain } from './state.ts';
import { createSupervisorNode } from './nodes/supervisorNode.ts';
import { createCatalogAgent, createGeneralAgent, createOrdersAgent, createReturnsAgent } from './agents/specialists.ts';
import type { ToolCallingPort } from './ports/ToolCallingPort.ts';
import type { OrderLookupPort } from './ports/OrderLookupPort.ts';
import type { FulfilmentLookupPort } from './ports/FulfilmentLookupPort.ts';
import type { ProductSearchPort } from './ports/ProductSearchPort.ts';
import type { ReturnRequestPort } from '../returns/ports/ReturnRequestPort.ts';

export type { ChatState };

export type ChatPorts = {
  llm: ToolCallingPort;
  orders: OrderLookupPort;
  products: ProductSearchPort;
  returns: ReturnRequestPort;
  fulfilment: FulfilmentLookupPort;
  autoApproveLimitCents?: number;
};

const routeToSpecialist = (state: ChatState): Domain => state.domain ?? 'general';

// This function only receives PORTS (interfaces), never concrete Prisma or
// OpenRouter classes. The composition root (main/container.ts) decides the
// concrete implementation.
export function buildChatGraph(ports: ChatPorts, checkpointer?: BaseCheckpointSaver) {
  const { llm, orders, products, returns, fulfilment, autoApproveLimitCents } = ports;

  const workflow = new StateGraph({ stateSchema: ChatStateAnnotation })
    .addNode('supervisor', createSupervisorNode(llm))
    .addNode('orders', createOrdersAgent(llm, orders, returns, fulfilment))
    .addNode('catalog', createCatalogAgent(llm, products))
    .addNode('returns', createReturnsAgent(llm, orders, returns, autoApproveLimitCents))
    .addNode('general', createGeneralAgent(llm))
    .addEdge(START, 'supervisor')
    .addConditionalEdges('supervisor', routeToSpecialist, [...DOMAINS])
    .addEdge('orders', END)
    .addEdge('catalog', END)
    .addEdge('returns', END)
    .addEdge('general', END);

  return workflow.compile({ checkpointer });
}
