import { tool } from 'langchain';
import { z } from 'zod/v3';

import { ORDER_STATUS_LABEL, RETURN_STATUS_LABEL } from './labels.ts';
import { canRequestReturn, requiresHumanApproval } from '../../../../domain/entities/ReturnRequest.ts';
import { findSeriousCategory } from '../../../../domain/entities/Complaint.ts';
import type { OrderLookupPort } from '../ports/OrderLookupPort.ts';
import type { ReturnRequestPort } from '../../returns/ports/ReturnRequestPort.ts';

export function createRequestReturnTool(
  orders: OrderLookupPort,
  returns: ReturnRequestPort,
  autoApproveLimitCents: number,
) {
  return tool(
    async ({ orderNumber, reason }) => {
      const order = await orders.findByNumber(orderNumber);
      if (!order) return JSON.stringify({ registered: false, problem: 'order not found' });

      const existing = await returns.findByOrderNumber(order.number);
      if (existing) {
        return JSON.stringify({ registered: false, problem: 'a return was already requested', status: RETURN_STATUS_LABEL[existing.status] });
      }

      // The rules are checked here, not left to the model (RNF02).
      if (!canRequestReturn(order.status)) {
        return JSON.stringify({
          registered: false,
          problem: 'only delivered orders can have a return requested',
          orderStatus: ORDER_STATUS_LABEL[order.status],
        });
      }

      const request = await returns.create(order.number, reason);
      // A serious reason is never approved automatically, whatever the total.
      if (findSeriousCategory(reason) || requiresHumanApproval(order.totalCents, autoApproveLimitCents)) {
        return JSON.stringify({ registered: true, status: RETURN_STATUS_LABEL.pending });
      }

      await returns.decide(request.id, 'approved');
      return JSON.stringify({ registered: true, status: RETURN_STATUS_LABEL.approved });
    },
    {
      name: 'request_return',
      description:
        'Register a return request for one order. It refunds nothing. Needs the order number ' +
        'and the reason. Call it only when the customer asked to return the order and said why.',
      schema: z.object({
        orderNumber: z.string().trim().min(1).max(20).describe('Order number, e.g. ORD-000123'),
        reason: z.string().trim().min(3).max(500).describe("Why the customer wants to return it, in the customer's words"),
      }),
    },
  );
}
