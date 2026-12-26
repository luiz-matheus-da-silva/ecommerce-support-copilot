import type { FastifyInstance } from 'fastify';
import type { ListProductsUseCase } from '../../../application/use-cases/ListProductsUseCase.ts';

export function registerProductsRoute(app: FastifyInstance, useCase: ListProductsUseCase) {
  app.get(
    '/products',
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
