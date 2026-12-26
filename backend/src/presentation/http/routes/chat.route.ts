import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { SendChatMessageUseCase } from '../../../application/features/chat/use-cases/SendChatMessageUseCase.ts';
import { parseOrReject } from '../validate.ts';

// Zero-width, direction-override and "tag" characters can hide instructions
// that a person reading the message would not see.
const INVISIBLE = /[\u200B\u2060\uFEFF\u202A-\u202E\u2066-\u2069\u{E0000}-\u{E007F}]/gu;

const ChatBodySchema = z.object({
  question: z
    .string()
    .max(1000)
    .transform((text) => text.replace(INVISIBLE, ''))
    .pipe(z.string().trim().min(3)),
  // Checkpointer's thread_id (Spec 02) — one id per browser, sent on every
  // message so the backend can restore/continue the same conversation.
  // A UUID: unguessable, and unable to name another internal thread.
  sessionId: z.string().uuid(),
  locale: z.string().max(10).optional(),
});

const ChatResponseSchema = z.object({
  reply: z.string(),
});

// The route (HTTP entry adapter) only translates request/response. All
// business logic lives in the use case — this function could become a CLI
// or message-queue handler without duplicating anything beyond this
// "translator".
export function registerChatRoute(app: FastifyInstance, useCase: SendChatMessageUseCase, perMinute: number) {
  const rateLimit = { max: perMinute, timeWindow: '1 minute' };

  app.post('/chat', { config: { rateLimit } }, async (request, reply) => {
    const body = parseOrReject(ChatBodySchema, request.body, reply);
    if (!body) return;

    try {
      const result = await useCase.execute(body.question, body.sessionId, body.locale);
      // Validates the OUTPUT too, not just the input — if a use case ever
      // returns a malformed shape, this fails loudly here instead of
      // silently shipping bad data to the frontend.
      return ChatResponseSchema.parse(result);
    } catch (error) {
      request.log.error(error, 'Error processing chat message');
      return reply.status(500).send({ error: 'There was an error processing your message.' });
    }
  });
}
