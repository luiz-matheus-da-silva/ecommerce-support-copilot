import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { ComplaintReviewService } from '../../../application/features/complaints/ComplaintReviewService.ts';
import { createRequireStaff } from '../staffAuth.ts';
import { parseOrReject } from '../validate.ts';

const ParamsSchema = z.object({ id: z.string().uuid() });
const DecisionSchema = z.object({ decision: z.enum(['accepted', 'dismissed']) });

export function registerStaffComplaintsRoute(app: FastifyInstance, reviews: ComplaintReviewService, staffApiKey: string) {
  const requireStaff = createRequireStaff(staffApiKey);

  app.get('/staff/complaints', { onRequest: requireStaff }, async () => ({ items: await reviews.listPending() }));

  app.post('/staff/complaints/:id/decision', { onRequest: requireStaff }, async (request, reply) => {
    const params = parseOrReject(ParamsSchema, request.params, reply);
    if (!params) return;
    const body = parseOrReject(DecisionSchema, request.body, reply);
    if (!body) return;

    const outcome = await reviews.decide(params.id, body.decision);
    if (outcome === 'not_found') return reply.status(404).send({ error: 'Complaint not found' });
    if (outcome === 'already_decided') return reply.status(409).send({ error: 'Already decided' });
    return { id: params.id, status: body.decision };
  });
}
