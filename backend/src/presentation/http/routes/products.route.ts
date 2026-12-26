import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { ListProductsUseCase } from '../../../application/features/products/use-cases/ListProductsUseCase.ts';
import { parseOrReject } from '../validate.ts';

// `z.coerce.number()`: querystring values always arrive as strings — this
// does the "limit ? Number(limit) : undefined" dance that used to be
// hand-written in the handler, AND rejects a non-numeric limit (e.g.
// `?limit=abc`) as a 400 instead of silently becoming NaN.
const ListQuerySchema = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
});

const ProductSchema = z.object({
  id: z.string(),
  sku: z.string(),
  name: z.string(),
  description: z.string(),
  category: z.string(),
  priceCents: z.number().int(),
  stock: z.number().int(),
});

const ProductPageSchema = z.object({
  items: z.array(ProductSchema),
  nextCursor: z.string().nullable(),
});

export function registerProductsRoute(app: FastifyInstance, useCase: ListProductsUseCase) {
  app.get('/products', async (request, reply) => {
    const query = parseOrReject(ListQuerySchema, request.query, reply);
    if (!query) return;

    const page = await useCase.execute(query);
    return ProductPageSchema.parse(page);
  });
}
