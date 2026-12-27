import { tool } from 'langchain';
import { z } from 'zod/v3';

import { Money } from '../../../../domain/value-objects/Money.ts';
import {
  DELIVERY_STATUS_LABEL,
  ORDER_STATUS_LABEL,
  PAYMENT_METHOD_LABEL,
  PAYMENT_STATUS_LABEL,
  RETURN_STATUS_LABEL,
} from './labels.ts';
import type { OrderLookupPort } from '../ports/OrderLookupPort.ts';
import type { FulfilmentLookupPort } from '../ports/FulfilmentLookupPort.ts';
import type { ReturnRequestPort } from '../../returns/ports/ReturnRequestPort.ts';

const day = (date: Date | null) => date?.toISOString().slice(0, 10) ?? null;

export function createGetOrderStatusTool(
  orders: OrderLookupPort,
  returns: ReturnRequestPort,
  fulfilment: FulfilmentLookupPort,
) {
  return tool(
    async ({ orderNumber }) => {
      const order = await orders.findByNumber(orderNumber);
      if (!order) return JSON.stringify({ found: false, orderNumber });

      const returnRequest = await returns.findByOrderNumber(order.number);
      const { payment, delivery } = await fulfilment.findByOrderNumber(order.number);

      // Whatever is returned here is sent to the LLM provider and saved in
      // the conversation checkpoint, so it is an explicit allow-list: no
      // customer name or internal ids.
      return JSON.stringify({
        found: true,
        orderNumber: order.number,
        status: ORDER_STATUS_LABEL[order.status],
        returnRequest: returnRequest ? RETURN_STATUS_LABEL[returnRequest.status] : 'none',
        payment: payment && {
          method: PAYMENT_METHOD_LABEL[payment.method],
          status: PAYMENT_STATUS_LABEL[payment.status],
          amount: Money.fromCents(payment.amountCents).format(),
          installments: payment.installments,
          paidAt: day(payment.paidAt),
        },
        delivery: delivery && {
          // Not "carrier": the local model translated that key into "Carregador"
          // (a phone charger) in Portuguese.
          shippingCompany: delivery.carrier,
          trackingCode: delivery.trackingCode,
          status: DELIVERY_STATUS_LABEL[delivery.status],
          shippedAt: day(delivery.shippedAt),
          estimatedAt: day(delivery.estimatedAt),
          deliveredAt: day(delivery.deliveredAt),
        },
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
      description: 'Look up one order by its number: status, items, payment (method, status, installments), delivery (shipping company, ' +
        'tracking code, shipping, expected and delivery dates) and any return request.',
      schema: z.object({
        orderNumber: z.string().trim().min(1).max(20).describe('Order number, e.g. ORD-000123'),
      }),
    },
  );
}
