import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { ListReturnsUseCase } from '../../../application/features/returns/use-cases/ListReturnsUseCase.ts';
import type { ListComplaintsUseCase } from '../../../application/features/complaints/use-cases/ListComplaintsUseCase.ts';
import { parseOrReject } from '../validate.ts';

const ListQuerySchema = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
});

const pageOf = <Item extends z.ZodTypeAny>(item: Item) =>
  z.object({ items: z.array(item), nextCursor: z.string().nullable() });

const ReturnPageSchema = pageOf(
  z.object({
    id: z.string(),
    orderNumber: z.string(),
    orderTotalCents: z.number().int(),
    reason: z.string(),
    status: z.string(),
    createdAt: z.date(),
  }),
);

// No `sessionId`: it is the key to the customer's conversation. Zod drops
// every field not listed here.
const ComplaintPageSchema = pageOf(
  z.object({
    id: z.string(),
    category: z.string(),
    message: z.string(),
    orderNumber: z.string().nullable(),
    status: z.string(),
    createdAt: z.date(),
  }),
);

// Read-only, for the data explorer. Deciding stays behind the staff key.
export function registerReviewListingRoutes(
  app: FastifyInstance,
  listReturns: ListReturnsUseCase,
  listComplaints: ListComplaintsUseCase,
) {
  app.get('/returns', async (request, reply) => {
    const query = parseOrReject(ListQuerySchema, request.query, reply);
    if (query) return ReturnPageSchema.parse(await listReturns.execute(query));
  });

  app.get('/complaints', async (request, reply) => {
    const query = parseOrReject(ListQuerySchema, request.query, reply);
    if (query) return ComplaintPageSchema.parse(await listComplaints.execute(query));
  });
}
