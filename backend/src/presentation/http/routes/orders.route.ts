import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { ListOrdersUseCase } from '../../../application/features/orders/use-cases/ListOrdersUseCase.ts';
import { ORDER_STATUSES } from '../../../domain/value-objects/OrderStatus.ts';
import { parseOrReject } from '../validate.ts';

const ListQuerySchema = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
});

const OrderItemSchema = z.object({
  productId: z.string(),
  productName: z.string(),
  quantity: z.number().int(),
  unitPriceCents: z.number().int(),
});

const OrderSchema = z.object({
  id: z.string(),
  number: z.string(),
  status: z.enum(ORDER_STATUSES),
  customerId: z.string(),
  customerName: z.string(),
  items: z.array(OrderItemSchema),
  totalCents: z.number().int(),
  createdAt: z.date(),
});

const OrderPageSchema = z.object({
  items: z.array(OrderSchema),
  nextCursor: z.string().nullable(),
});

export function registerOrdersRoute(app: FastifyInstance, useCase: ListOrdersUseCase) {
  app.get('/orders', async (request, reply) => {
    const query = parseOrReject(ListQuerySchema, request.query, reply);
    if (!query) return;

    const page = await useCase.execute(query);
    return OrderPageSchema.parse(page);
  });
}
