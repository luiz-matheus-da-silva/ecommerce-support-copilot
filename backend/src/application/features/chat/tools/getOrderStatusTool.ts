import { tool } from 'langchain';
import { z } from 'zod/v3';

import { Money } from '../../../../domain/value-objects/Money.ts';
import type { OrderStatus } from '../../../../domain/value-objects/OrderStatus.ts';
import type { OrderLookupPort } from '../ports/OrderLookupPort.ts';
import type { ReturnRequestPort } from '../../returns/ports/ReturnRequestPort.ts';

// Spelled out because small models mistranslate the bare word (e.g. "refunded"
// as "returned").
const STATUS_MEANING: Record<OrderStatus, string> = {
  pending: 'waiting for payment',
  paid: 'payment confirmed, not shipped yet',
  shipped: 'on its way',
  delivered: 'delivered to the customer',
  cancelled: 'cancelled',
  refunded: 'the money was paid back to the customer',
};

export function createGetOrderStatusTool(orders: OrderLookupPort, returns: ReturnRequestPort) {
  return tool(
    async ({ orderNumber }) => {
      const order = await orders.findByNumber(orderNumber);
      if (!order) return JSON.stringify({ found: false, orderNumber });

      const returnRequest = await returns.findByOrderNumber(order.number);

      // Whatever is returned here is sent to the LLM provider and saved in
      // the conversation checkpoint, so it is an explicit allow-list: no
      // customer name or internal ids.
      return JSON.stringify({
        found: true,
        orderNumber: order.number,
        status: order.status,
        statusMeaning: STATUS_MEANING[order.status],
        returnRequest: returnRequest?.status ?? 'none',
        createdAt: order.createdAt.toISOString().slice(0, 10),
        total: Money.fromCents(order.totalCents).format(),
        items: order.items.map((item) => ({
          name: item.productName,
          quantity: item.quantity,
          unitPrice: Money.fromCents(item.unitPriceCents).format(),
        })),
      });
    },
    {
      name: 'get_order_status',
      description: 'Look up one order. Needs only the order number. Also says if a return was requested.',
      schema: z.object({
        orderNumber: z.string().trim().min(1).max(20).describe('Order number, e.g. ORD-000123'),
      }),
    },
  );
}
