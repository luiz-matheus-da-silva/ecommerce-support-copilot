import type { FastifyInstance } from 'fastify';
import { z } from 'zod';

const HealthResponseSchema = z.object({ status: z.literal('ok') });

export function registerHealthRoute(app: FastifyInstance) {
  app.get('/health', async () => HealthResponseSchema.parse({ status: 'ok' }));
}
