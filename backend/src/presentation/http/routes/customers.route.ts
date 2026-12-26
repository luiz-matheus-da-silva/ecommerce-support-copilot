import type { FastifyInstance } from 'fastify';
import type { ListCustomersUseCase } from '../../../application/use-cases/ListCustomersUseCase.ts';

export function registerCustomersRoute(app: FastifyInstance, useCase: ListCustomersUseCase) {
  app.get(
    '/customers',
    {
      schema: {
        querystring: {
          type: 'object',
          properties: {
            cursor: { type: 'string' },
            limit: { type: 'string' },
          },
        },
      },
    },
    async (request) => {
      const { cursor, limit } = request.query as { cursor?: string; limit?: string };
      return useCase.execute({ cursor, limit: limit ? Number(limit) : undefined });
    },
  );
}
