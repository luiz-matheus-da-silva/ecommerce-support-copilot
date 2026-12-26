import { tool } from 'langchain';
import { z } from 'zod/v3';

import { canRequestReturn } from '../../../../domain/entities/ReturnRequest.ts';
import type { OrderLookupPort } from '../ports/OrderLookupPort.ts';
import type { ReturnRequestPort } from '../ports/ReturnRequestPort.ts';

export function createRequestReturnTool(orderLookup: OrderLookupPort, returns: ReturnRequestPort) {
  return tool(
    async ({ orderNumber, reason }) => {
      const order = await orderLookup.findByNumber(orderNumber);
      if (!order) return JSON.stringify({ registered: false, problem: 'order not found' });

      const existing = await returns.findByOrderNumber(order.number);
      if (existing) {
        return JSON.stringify({ registered: false, problem: 'a return was already requested', status: existing.status });
      }

      // The rule is checked here, not left to the model (RNF02).
      if (!canRequestReturn(order.status)) {
        return JSON.stringify({
          registered: false,
          problem: 'only delivered orders can have a return requested',
          orderStatus: order.status,
        });
      }

      const request = await returns.create(order.number, reason);
      return JSON.stringify({ registered: true, status: request.status, nextStep: 'a person will review the request' });
    },
    {
      name: 'request_return',
      description:
        'Register a return request for one order, to be reviewed by a person. It approves and refunds nothing. ' +
        'Call it only when the customer asked to return the order and said why.',
      schema: z.object({
        orderNumber: z.string().trim().min(1).describe('Order number, e.g. ORD-000123'),
        reason: z.string().trim().min(3).max(500).describe("Why the customer wants to return it, in the customer's words"),
      }),
    },
  );
}
