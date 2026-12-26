import { describe, it, expect, vi } from 'vitest';
import { AIMessage, ToolMessage } from '@langchain/core/messages';

import { createToolsNode } from '../../src/application/features/chat/nodes/toolsNode.ts';
import { createGetOrderStatusTool } from '../../src/application/features/chat/tools/getOrderStatusTool.ts';
import { createSearchProductsTool } from '../../src/application/features/chat/tools/searchProductsTool.ts';
import type { Order } from '../../src/domain/entities/Order.ts';

const order: Order = {
  id: 'order-1',
  number: 'ORD-000123',
  status: 'shipped',
  customerId: 'customer-1',
  customerName: 'Ana Souza',
  items: [],
  totalCents: 10000,
  createdAt: new Date('2026-01-10'),
};

const ACCESS = { orderNumber: 'ORD-000123', email: 'ana@example.com' };

function setup(found: Order | null = order) {
  const findForCustomer = vi.fn().mockResolvedValue(found);
  const search = vi.fn().mockResolvedValue([]);
  const node = createToolsNode([
    createGetOrderStatusTool({ findForCustomer }, { findByOrderNumber: vi.fn().mockResolvedValue(null) } as never),
    createSearchProductsTool({ search }),
  ]);

  async function run(name: string, args: Record<string, unknown>) {
    const request = new AIMessage({ content: '', tool_calls: [{ id: 'call-1', name, args }] });
    const result = await node({ messages: [request] });
    return result.messages![0] as ToolMessage;
  }

  return { run, findForCustomer, search };
}

describe('toolsNode', () => {
  it('runs get_order_status against the order port, without exposing customer data', async () => {
    const { run, findForCustomer, search } = setup();

    const reply = await run('get_order_status', ACCESS);

    expect(findForCustomer).toHaveBeenCalledWith('ORD-000123', 'ana@example.com');
    expect(search).not.toHaveBeenCalled();
    expect(reply.tool_call_id).toBe('call-1');
    expect(reply.text).toContain('shipped');
    expect(reply.text).not.toContain('Ana Souza');
    expect(reply.text).not.toContain('customer-1');
  });

  it('runs search_products against the product port', async () => {
    const { run, findForCustomer, search } = setup();

    await run('search_products', { query: 'fone' });

    expect(search).toHaveBeenCalledWith('fone', 5);
    expect(findForCustomer).not.toHaveBeenCalled();
  });

  it('reports an order that does not exist', async () => {
    const { run } = setup(null);

    const reply = await run('get_order_status', ACCESS);

    expect(JSON.parse(reply.text)).toEqual({ found: false, problem: 'no order with this number and email' });
  });

  it.each([
    ['get_order_status', {}],
    ['get_order_status', { orderNumber: '' }],
    ['get_order_status', { orderNumber: 'ORD-000123' }],
    ['get_order_status', { orderNumber: 'ORD-000123', email: 'not-an-email' }],
    ['search_products', { query: 42 }],
    ['search_products', { query: ' ' }],
  ])('rejects malformed arguments for %s before reaching a port: %o', async (name, args) => {
    const { run, findForCustomer, search } = setup();

    const reply = await run(name, args);

    expect(reply.status).toBe('error');
    expect(findForCustomer).not.toHaveBeenCalled();
    expect(search).not.toHaveBeenCalled();
  });

  it('answers an unknown tool name with an error message', async () => {
    const { run } = setup();

    const reply = await run('delete_order', {});

    expect(reply.status).toBe('error');
  });

  it('does not leak repository error details to the model', async () => {
    const { run, findForCustomer } = setup();
    findForCustomer.mockRejectedValue(new Error('connection refused at db:5432'));

    const reply = await run('get_order_status', ACCESS);

    expect(reply.status).toBe('error');
    expect(reply.text).not.toContain('5432');
  });
});
