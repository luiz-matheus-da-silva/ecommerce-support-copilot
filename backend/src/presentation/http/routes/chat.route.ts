import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { SendChatMessageUseCase } from '../../../application/features/chat/use-cases/SendChatMessageUseCase.ts';
import { parseOrReject } from '../validate.ts';

const ChatBodySchema = z.object({
  question: z.string().min(3),
  // Checkpointer's thread_id (Spec 02) — one id per browser, sent on every
  // message so the backend can restore/continue the same conversation.
  sessionId: z.string().min(1),
  locale: z.string().optional(),
});

const ChatResponseSchema = z.object({
  reply: z.string(),
});

// The route (HTTP entry adapter) only translates request/response. All
// business logic lives in the use case — this function could become a CLI
// or message-queue handler without duplicating anything beyond this
// "translator".
export function registerChatRoute(app: FastifyInstance, useCase: SendChatMessageUseCase) {
  app.post('/chat', async (request, reply) => {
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
