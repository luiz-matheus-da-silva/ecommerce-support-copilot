import { StateGraph, START, END, type BaseCheckpointSaver } from '@langchain/langgraph';

import { ChatStateAnnotation, DOMAINS, type ChatState, type Domain } from './state.ts';
import { createSupervisorNode } from './nodes/supervisorNode.ts';
import { createTriageNode } from './nodes/triageNode.ts';
import { createGuardrailNode } from './nodes/guardrailNode.ts';
import { createCatalogAgent, createGeneralAgent, createOrdersAgent, createReturnsAgent } from './agents/specialists.ts';
import type { ToolCallingPort } from './ports/ToolCallingPort.ts';
import type { LLMPort } from './ports/LLMPort.ts';
import type { OrderLookupPort } from './ports/OrderLookupPort.ts';
import type { FulfilmentLookupPort } from './ports/FulfilmentLookupPort.ts';
import type { ProductSearchPort } from './ports/ProductSearchPort.ts';
import type { ComplaintPort } from '../complaints/ports/ComplaintPort.ts';
import type { ReturnRequestPort } from '../returns/ports/ReturnRequestPort.ts';

export type { ChatState };

export type ChatPorts = {
  llm: ToolCallingPort & LLMPort;
  orders: OrderLookupPort;
  products: ProductSearchPort;
  returns: ReturnRequestPort;
  fulfilment: FulfilmentLookupPort;
  complaints: ComplaintPort;
  autoApproveLimitCents?: number;
};

const routeToSpecialist = (state: ChatState): Domain => state.domain ?? 'general';

// This function only receives PORTS (interfaces), never concrete Prisma or
// OpenRouter classes. The composition root (main/container.ts) decides the
// concrete implementation.
export function buildChatGraph(ports: ChatPorts, checkpointer?: BaseCheckpointSaver) {
  const { llm, orders, products, returns, fulfilment, complaints, autoApproveLimitCents } = ports;

  const workflow = new StateGraph({ stateSchema: ChatStateAnnotation })
    .addNode('triage', createTriageNode(llm, complaints))
    .addNode('supervisor', createSupervisorNode(llm))
    .addNode('orders', createOrdersAgent(llm, orders, returns, fulfilment))
    .addNode('catalog', createCatalogAgent(llm, products))
    .addNode('returns', createReturnsAgent(llm, orders, returns, autoApproveLimitCents))
    .addNode('general', createGeneralAgent(llm))
    .addNode('guardrail', createGuardrailNode(llm))
    .addEdge(START, 'triage')
    // An escalated message already has its (fixed) reply.
    .addConditionalEdges('triage', (state) => (state.escalated ? END : 'supervisor'), ['supervisor', END])
    .addConditionalEdges('supervisor', routeToSpecialist, [...DOMAINS])
    .addEdge('orders', 'guardrail')
    .addEdge('catalog', 'guardrail')
    .addEdge('returns', 'guardrail')
    .addEdge('general', 'guardrail')
    .addEdge('guardrail', END);

  return workflow.compile({ checkpointer });
}
