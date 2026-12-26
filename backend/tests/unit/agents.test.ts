import { describe, it, expect, vi } from 'vitest';
import { AIMessage, HumanMessage, type ToolMessage } from '@langchain/core/messages';
import { MemorySaver } from '@langchain/langgraph';

import { buildChatGraph } from '../../src/application/features/chat/graph.ts';
import { createSupervisorNode } from '../../src/application/features/chat/nodes/supervisorNode.ts';
import {
  createCatalogAgent,
  createOrdersAgent,
  createReturnsAgent,
} from '../../src/application/features/chat/agents/specialists.ts';
import type { ToolCallingPort } from '../../src/application/features/chat/ports/ToolCallingPort.ts';
import type { Order } from '../../src/domain/entities/Order.ts';
import type { ReturnRequest } from '../../src/domain/entities/ReturnRequest.ts';

const order: Order = {
  id: 'order-1',
  number: 'ORD-000123',
  status: 'delivered',
  customerId: 'customer-1',
  customerName: 'Ana Souza',
  items: [],
  totalCents: 10000,
  createdAt: new Date('2026-01-10'),
};

const ACCESS = { orderNumber: 'ORD-000123', email: 'ana@example.com' };

const call = (name: string, args: Record<string, unknown>) =>
  new AIMessage({ content: '', tool_calls: [{ id: `id-${name}`, name, args }] });

// A model that answers with the given messages, in order.
function scripted(...replies: AIMessage[]) {
  const invokeWithTools = vi.fn<ToolCallingPort['invokeWithTools']>();
  replies.forEach((reply) => invokeWithTools.mockResolvedValueOnce(reply));
  return { llm: { invokeWithTools }, invokeWithTools };
}

function ports(found: Order = order, existing: ReturnRequest | null = null) {
  return {
    orders: { findForCustomer: vi.fn().mockResolvedValue(found) },
    products: { search: vi.fn().mockResolvedValue([]) },
    returns: {
      findByOrderNumber: vi.fn().mockResolvedValue(existing),
      create: vi.fn().mockResolvedValue({ id: 'return-1', status: 'pending' }),
      findById: vi.fn(),
      listPending: vi.fn(),
      decide: vi.fn().mockResolvedValue(true),
    },
  };
}

const offered = (invoke: ReturnType<typeof scripted>['invokeWithTools'], index = 0) =>
  invoke.mock.calls[index]![2].map((tool) => tool.name);

const toolResult = (messages: unknown[]) =>
  JSON.parse((messages as ToolMessage[]).find((message) => message.getType?.() === 'tool')!.text);

describe('supervisor', () => {
  it('routes to the specialist the model chose', async () => {
    const { llm } = scripted(call('route', { domain: 'returns' }));

    const result = await createSupervisorNode(llm)({ messages: [new HumanMessage('I want to return it')] });

    expect(result.domain).toBe('returns');
  });

  it.each([
    ['no tool call', new AIMessage('hello')],
    ['an unknown specialist', call('route', { domain: 'finance' })],
  ])('falls back to general on %s', async (_label, reply) => {
    const { llm } = scripted(reply);

    const result = await createSupervisorNode(llm)({ messages: [new HumanMessage('hi')] });

    expect(result.domain).toBe('general');
  });
});

describe('specialists, each on its own', () => {
  it('orders only offers the order lookup', async () => {
    const { llm, invokeWithTools } = scripted(call('get_order_status', ACCESS), new AIMessage('ok'));
    const p = ports();

    await createOrdersAgent(llm, p.orders, p.returns).invoke({ messages: [new HumanMessage('status?')] });

    expect(offered(invokeWithTools)).toEqual(['get_order_status']);
    expect(p.orders.findForCustomer).toHaveBeenCalledWith('ORD-000123', 'ana@example.com');
  });

  it('catalog only offers the product search', async () => {
    const { llm, invokeWithTools } = scripted(call('search_products', { query: 'keyboard' }), new AIMessage('ok'));
    const p = ports();

    await createCatalogAgent(llm, p.products).invoke({ messages: [new HumanMessage('keyboards?')] });

    expect(offered(invokeWithTools)).toEqual(['search_products']);
    expect(p.products.search).toHaveBeenCalledWith('keyboard', 5);
  });

  async function requestReturn(p: ReturnType<typeof ports>, autoApproveLimitCents = 0) {
    const { llm } = scripted(
      call('request_return', { ...ACCESS, reason: 'arrived broken' }),
      new AIMessage('ok'),
    );
    const result = await createReturnsAgent(llm, p.orders, p.returns, autoApproveLimitCents).invoke({
      messages: [new HumanMessage('return ORD-000123, it arrived broken')],
    });
    return toolResult(result.messages);
  }

  it('returns registers a pending request for a delivered order', async () => {
    const p = ports();

    expect(await requestReturn(p)).toMatchObject({ registered: true, status: 'pending' });
    expect(p.returns.create).toHaveBeenCalledWith('ORD-000123', 'arrived broken');
  });

  it.each(['pending', 'paid', 'shipped', 'cancelled', 'refunded'] as const)(
    'returns refuses a %s order, whatever the model asks',
    async (status) => {
      const p = ports({ ...order, status });

      expect(await requestReturn(p)).toMatchObject({ registered: false, orderStatus: status });
      expect(p.returns.create).not.toHaveBeenCalled();
    },
  );

  it('returns leaves the decision to a person by default', async () => {
    const p = ports();

    await requestReturn(p);

    expect(p.returns.decide).not.toHaveBeenCalled();
  });

  it('returns auto-approves only up to the configured limit', async () => {
    const within = ports();
    const above = ports();

    expect(await requestReturn(within, order.totalCents)).toMatchObject({ status: 'approved' });
    expect(await requestReturn(above, order.totalCents - 1)).toMatchObject({ status: 'pending' });
    expect(within.returns.decide).toHaveBeenCalledWith('return-1', 'approved');
    expect(above.returns.decide).not.toHaveBeenCalled();
  });

  it('returns refuses an order the email does not own', async () => {
    const p = ports();
    p.orders.findForCustomer.mockResolvedValue(null);

    expect(await requestReturn(p)).toMatchObject({ registered: false });
    expect(p.returns.create).not.toHaveBeenCalled();
  });

  it('returns does not register the same order twice', async () => {
    const p = ports(order, { status: 'pending' } as ReturnRequest);

    expect(await requestReturn(p)).toMatchObject({ registered: false });
    expect(p.returns.create).not.toHaveBeenCalled();
  });
});

describe('whole graph', () => {
  it('sends two messages of one conversation to different specialists', async () => {
    const { llm, invokeWithTools } = scripted(
      call('route', { domain: 'orders' }),
      new AIMessage('It was delivered'),
      call('route', { domain: 'catalog' }),
      new AIMessage('Yes, we sell it'),
    );
    const graph = buildChatGraph({ llm, ...ports() }, new MemorySaver());
    const config = { configurable: { thread_id: 'unit' } };

    const first = await graph.invoke({ messages: [new HumanMessage('status of ORD-000123?')] }, config);
    const second = await graph.invoke({ messages: [new HumanMessage('do you sell keyboards?')] }, config);

    expect([first.domain, second.domain]).toEqual(['orders', 'catalog']);
    expect(offered(invokeWithTools, 1)).toEqual(['get_order_status']);
    expect(offered(invokeWithTools, 3)).toEqual(['search_products']);
    // The supervisor's own routing calls never enter the conversation.
    expect(second.messages.map((message) => message.text)).toEqual([
      'status of ORD-000123?',
      'It was delivered',
      'do you sell keyboards?',
      'Yes, we sell it',
    ]);
  });
});
