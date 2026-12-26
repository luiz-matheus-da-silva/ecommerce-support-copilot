import { tool } from 'langchain';
import { z } from 'zod/v3';

import { Money } from '../../../../domain/value-objects/Money.ts';
import type { OrderLookupPort } from '../ports/OrderLookupPort.ts';

export function createGetOrderStatusTool(orderLookup: OrderLookupPort) {
  return tool(
    async ({ orderNumber }) => {
      const order = await orderLookup.findByNumber(orderNumber);
      if (!order) return JSON.stringify({ found: false, orderNumber });

      // Whatever is returned here is sent to the LLM provider and saved in
      // the conversation checkpoint, so it is an explicit allow-list: no
      // customer name or internal ids.
      return JSON.stringify({
        found: true,
        orderNumber: order.number,
        status: order.status,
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
      description: 'Look up one order by its number. Returns status, date, total and items.',
      schema: z.object({
        orderNumber: z.string().trim().min(1).describe('Order number, e.g. ORD-000123'),
      }),
    },
  );
}
