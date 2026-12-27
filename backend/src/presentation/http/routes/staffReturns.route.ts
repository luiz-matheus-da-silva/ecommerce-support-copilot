import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { ReturnReviewService } from '../../../application/features/returns/ReturnReviewService.ts';
import { createRequireStaff } from '../staffAuth.ts';
import { parseOrReject } from '../validate.ts';

const ParamsSchema = z.object({ id: z.string().uuid() });
const DecisionSchema = z.object({ decision: z.enum(['approved', 'rejected']) });

// The human side of the approval.
export function registerStaffReturnsRoute(app: FastifyInstance, reviews: ReturnReviewService, staffApiKey: string) {
  const requireStaff = createRequireStaff(staffApiKey);

  app.get('/staff/returns', { onRequest: requireStaff }, async () => ({ items: await reviews.listPending() }));

  app.post('/staff/returns/:id/decision', { onRequest: requireStaff }, async (request, reply) => {
    const params = parseOrReject(ParamsSchema, request.params, reply);
    if (!params) return;
    const body = parseOrReject(DecisionSchema, request.body, reply);
    if (!body) return;

    const outcome = await reviews.decide(params.id, body.decision);
    if (outcome === 'not_found') return reply.status(404).send({ error: 'Return request not found' });
    if (outcome === 'already_decided') return reply.status(409).send({ error: 'Already decided' });
    return { id: params.id, status: body.decision };
  });
}
