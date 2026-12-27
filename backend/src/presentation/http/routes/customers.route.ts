import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { ListCustomersUseCase } from '../../../application/features/customers/use-cases/ListCustomersUseCase.ts';
import { parseOrReject } from '../validate.ts';

const ListQuerySchema = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
});

const CustomerSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  phone: z.string().optional(),
  createdAt: z.date(),
  orderCount: z.number().int(),
});

const CustomerPageSchema = z.object({
  items: z.array(CustomerSchema),
  nextCursor: z.string().nullable(),
});

export function registerCustomersRoute(app: FastifyInstance, useCase: ListCustomersUseCase) {
  app.get('/customers', async (request, reply) => {
    const query = parseOrReject(ListQuerySchema, request.query, reply);
    if (!query) return;

    const page = await useCase.execute(query);
    return CustomerPageSchema.parse(page);
  });
}
