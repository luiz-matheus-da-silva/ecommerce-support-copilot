import type { FastifyInstance } from 'fastify';
import type { SendChatMessageUseCase } from '../../../application/use-cases/SendChatMessageUseCase.ts';

// The route (HTTP entry adapter) only translates request/response. All
// business logic lives in the use case — this function could become a CLI
// or message-queue handler without duplicating anything beyond this
// "translator".
export function registerChatRoute(app: FastifyInstance, useCase: SendChatMessageUseCase) {
  app.post(
    '/chat',
    {
      schema: {
        body: {
          type: 'object',
          required: ['question'],
          properties: {
            question: { type: 'string', minLength: 3 },
            locale: { type: 'string' },
          },
        },
      },
    },
    async (request, reply) => {
      try {
        const { question, locale } = request.body as { question: string; locale?: string };
        const result = await useCase.execute(question, locale);
        return result;
      } catch (error) {
        request.log.error(error, 'Error processing chat message');
        return reply.status(500).send({ error: 'There was an error processing your message.' });
      }
    },
  );
}
