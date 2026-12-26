import { describe, it, expect, vi } from 'vitest';
import { createOrderStatusNode } from '../../src/application/features/chat/nodes/orderStatusNode.ts';
import type { OrderLookupPort } from '../../src/application/features/chat/ports/OrderLookupPort.ts';
import type { ChatState } from '../../src/application/features/chat/graph.ts';
import type { Order } from '../../src/domain/entities/Order.ts';

// Liskov Substitution in practice (see README): this mock is a drop-in
// OrderLookupPort, same as PrismaOrderRepository — the node has no idea
// which one it got.
function mockRepository(overrides: Partial<OrderLookupPort> = {}): OrderLookupPort {
  return {
    findByNumber: vi.fn().mockResolvedValue(null),
    ...overrides,
  };
}

const sampleOrder: Order = {
  id: 'order-1',
  number: 'ORD-000123',
  status: 'shipped',
  customerId: 'customer-1',
  customerName: 'Ana Souza',
  items: [],
  totalCents: 10000,
  createdAt: new Date(),
};

function baseState(overrides: Partial<ChatState>): ChatState {
  return { messages: [], ...overrides } as ChatState;
}

describe('orderStatusNode', () => {
  it('fails without calling the repository when no order number was extracted', async () => {
    const repository = mockRepository();
    const node = createOrderStatusNode(repository);

    const result = await node(baseState({}));

    expect(result.actionSuccess).toBe(false);
    expect(repository.findByNumber).not.toHaveBeenCalled();
  });

  it('returns the order data on success', async () => {
    const repository = mockRepository({ findByNumber: vi.fn().mockResolvedValue(sampleOrder) });
    const node = createOrderStatusNode(repository);

    const result = await node(baseState({ orderNumber: 'ORD-000123' }));

    expect(result.actionSuccess).toBe(true);
    expect(result.orderData).toEqual(sampleOrder);
  });

  it('reports failure (not an exception) when the order does not exist', async () => {
    const repository = mockRepository({ findByNumber: vi.fn().mockResolvedValue(null) });
    const node = createOrderStatusNode(repository);

    const result = await node(baseState({ orderNumber: 'ORD-999999' }));

    expect(result.actionSuccess).toBe(false);
    expect(result.actionError).toContain('ORD-999999');
  });

  it('turns a repository exception (e.g. DB down) into a controlled failure', async () => {
    const repository = mockRepository({ findByNumber: vi.fn().mockRejectedValue(new Error('connection refused')) });
    const node = createOrderStatusNode(repository);

    const result = await node(baseState({ orderNumber: 'ORD-000123' }));

    expect(result.actionSuccess).toBe(false);
    expect(result.actionError).toBe('connection refused');
  });
});
