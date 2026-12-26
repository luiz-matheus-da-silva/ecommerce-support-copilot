import { createHash, timingSafeEqual } from 'node:crypto';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import type { ReturnReviewService } from '../../../application/features/returns/ReturnReviewService.ts';
import { parseOrReject } from '../validate.ts';

const ParamsSchema = z.object({ id: z.string().uuid() });
const DecisionSchema = z.object({ decision: z.enum(['approved', 'rejected']) });

// Hashing first gives equal lengths, which the constant-time compare needs.
const digest = (value: string) => createHash('sha256').update(value).digest();

// The human side of the approval. Closed unless a staff key is configured.
export function registerStaffReturnsRoute(app: FastifyInstance, reviews: ReturnReviewService, staffApiKey: string) {
  async function requireStaff(request: FastifyRequest, reply: FastifyReply) {
    if (!staffApiKey) return reply.status(503).send({ error: 'Staff access is not configured' });

    const given = request.headers.authorization ?? '';
    if (!timingSafeEqual(digest(given), digest(`Bearer ${staffApiKey}`))) {
      return reply.status(401).send({ error: 'Unauthorized' });
    }
  }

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
