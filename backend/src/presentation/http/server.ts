import Fastify from 'fastify';
import cors from '@fastify/cors';
import type { SendChatMessageUseCase } from '../../application/use-cases/SendChatMessageUseCase.ts';
import { registerChatRoute } from './routes/chat.route.ts';
import { registerHealthRoute } from './routes/health.route.ts';

// Fábrica do servidor HTTP: recebe os casos de uso já prontos (injetados pelo
// composition root em main/container.ts) e só monta rotas em cima deles.
// Facilita testes de integração: dá para criar o server com um use case mockado.
export function createServer(useCase: SendChatMessageUseCase) {
  const app = Fastify({ logger: true });

  app.register(cors, { origin: true });

  registerHealthRoute(app);
  registerChatRoute(app, useCase);

  return app;
}
