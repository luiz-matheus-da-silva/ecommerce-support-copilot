import type { FastifyInstance } from 'fastify';
import type { SendChatMessageUseCase } from '../../../application/use-cases/SendChatMessageUseCase.ts';

// A rota (adapter de entrada HTTP) só traduz request/response. Toda a regra de
// negócio fica no caso de uso — esta função poderia virar um handler de CLI ou
// de fila de mensagens sem duplicar nada além deste "tradutor".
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
          },
        },
      },
    },
    async (request, reply) => {
      try {
        const { question } = request.body as { question: string };
        const result = await useCase.execute(question);
        return result;
      } catch (error) {
        request.log.error(error, 'Erro ao processar mensagem de chat');
        return reply.status(500).send({ error: 'Ocorreu um erro ao processar sua mensagem.' });
      }
    },
  );
}
