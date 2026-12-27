import { createHash, timingSafeEqual } from 'node:crypto';
import type { FastifyReply, FastifyRequest } from 'fastify';

// Hashing first gives equal lengths, which the constant-time compare needs.
const digest = (value: string) => createHash('sha256').update(value).digest();

// Closed unless a staff key is configured.
export function createRequireStaff(staffApiKey: string) {
  return async function requireStaff(request: FastifyRequest, reply: FastifyReply) {
    if (!staffApiKey) return reply.status(503).send({ error: 'Staff access is not configured' });

    const given = request.headers.authorization ?? '';
    if (!timingSafeEqual(digest(given), digest(`Bearer ${staffApiKey}`))) {
      return reply.status(401).send({ error: 'Unauthorized' });
    }
  };
}
