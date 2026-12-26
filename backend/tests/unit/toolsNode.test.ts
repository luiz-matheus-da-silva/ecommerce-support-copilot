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

function setup(found: Order | null = order) {
  const findByNumber = vi.fn().mockResolvedValue(found);
  const searchByTerm = vi.fn().mockResolvedValue([]);
  const node = createToolsNode([
    createGetOrderStatusTool({ findByNumber }),
    createSearchProductsTool({ searchByTerm }),
  ]);

  async function run(name: string, args: Record<string, unknown>) {
    const request = new AIMessage({ content: '', tool_calls: [{ id: 'call-1', name, args }] });
    const result = await node({ messages: [request] });
    return result.messages![0] as ToolMessage;
  }

  return { run, findByNumber, searchByTerm };
}

describe('toolsNode', () => {
  it('runs get_order_status against the order port, without exposing customer data', async () => {
    const { run, findByNumber, searchByTerm } = setup();

    const reply = await run('get_order_status', { orderNumber: 'ORD-000123' });

    expect(findByNumber).toHaveBeenCalledWith('ORD-000123');
    expect(searchByTerm).not.toHaveBeenCalled();
    expect(reply.tool_call_id).toBe('call-1');
    expect(reply.text).toContain('shipped');
    expect(reply.text).not.toContain('Ana Souza');
    expect(reply.text).not.toContain('customer-1');
  });

  it('runs search_products against the product port', async () => {
    const { run, findByNumber, searchByTerm } = setup();

    await run('search_products', { query: 'fone' });

    expect(searchByTerm).toHaveBeenCalledWith('fone', 5);
    expect(findByNumber).not.toHaveBeenCalled();
  });

  it('reports an order that does not exist', async () => {
    const { run } = setup(null);

    const reply = await run('get_order_status', { orderNumber: 'ORD-999999' });

    expect(JSON.parse(reply.text)).toEqual({ found: false, orderNumber: 'ORD-999999' });
  });

  it.each([
    ['get_order_status', {}],
    ['get_order_status', { orderNumber: '' }],
    ['search_products', { query: 42 }],
    ['search_products', { query: ' ' }],
  ])('rejects malformed arguments for %s before reaching a port: %o', async (name, args) => {
    const { run, findByNumber, searchByTerm } = setup();

    const reply = await run(name, args);

    expect(reply.status).toBe('error');
    expect(findByNumber).not.toHaveBeenCalled();
    expect(searchByTerm).not.toHaveBeenCalled();
  });

  it('answers an unknown tool name with an error message', async () => {
    const { run } = setup();

    const reply = await run('delete_order', {});

    expect(reply.status).toBe('error');
  });

  it('does not leak repository error details to the model', async () => {
    const { run, findByNumber } = setup();
    findByNumber.mockRejectedValue(new Error('connection refused at db:5432'));

    const reply = await run('get_order_status', { orderNumber: 'ORD-000123' });

    expect(reply.status).toBe('error');
    expect(reply.text).not.toContain('5432');
  });
});
