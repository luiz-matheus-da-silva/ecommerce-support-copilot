import type { FastifyInstance } from 'fastify';
import type { ListOrdersUseCase } from '../../../application/use-cases/ListOrdersUseCase.ts';

export function registerOrdersRoute(app: FastifyInstance, useCase: ListOrdersUseCase) {
  app.get(
    '/orders',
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
