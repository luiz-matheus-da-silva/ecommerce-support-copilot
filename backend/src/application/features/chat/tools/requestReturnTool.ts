import { tool } from 'langchain';
import { z } from 'zod/v3';

import { canRequestReturn, requiresHumanApproval } from '../../../../domain/entities/ReturnRequest.ts';
import type { OrderLookupPort } from '../ports/OrderLookupPort.ts';
import type { ReturnRequestPort } from '../../returns/ports/ReturnRequestPort.ts';
import { ORDER_NOT_FOUND, orderAccessShape } from './orderAccess.ts';

export function createRequestReturnTool(
  orders: OrderLookupPort,
  returns: ReturnRequestPort,
  autoApproveLimitCents: number,
) {
  return tool(
    async ({ orderNumber, email, reason }) => {
      const order = await orders.findForCustomer(orderNumber, email);
      if (!order) return JSON.stringify({ registered: false, problem: ORDER_NOT_FOUND });

      const existing = await returns.findByOrderNumber(order.number);
      if (existing) {
        return JSON.stringify({ registered: false, problem: 'a return was already requested', status: existing.status });
      }

      // The rules are checked here, not left to the model (RNF02).
      if (!canRequestReturn(order.status)) {
        return JSON.stringify({
          registered: false,
          problem: 'only delivered orders can have a return requested',
          orderStatus: order.status,
        });
      }

      const request = await returns.create(order.number, reason);
      if (requiresHumanApproval(order.totalCents, autoApproveLimitCents)) {
        return JSON.stringify({ registered: true, status: 'pending', nextStep: 'a person will review the request' });
      }

      await returns.decide(request.id, 'approved');
      return JSON.stringify({ registered: true, status: 'approved' });
    },
    {
      name: 'request_return',
      description:
        'Register a return request for one order. It refunds nothing. Needs the order number, the purchase email ' +
        'and the reason. Call it only when the customer asked to return the order and said why.',
      schema: z.object({
        ...orderAccessShape,
        reason: z.string().trim().min(3).max(500).describe("Why the customer wants to return it, in the customer's words"),
      }),
    },
  );
}
