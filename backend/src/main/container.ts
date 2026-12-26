import { config } from './config.ts';
import { prisma } from '../infrastructure/persistence/prisma/client.ts';
import { PrismaOrderRepository } from '../infrastructure/persistence/prisma/PrismaOrderRepository.ts';
import { OpenRouterLLMAdapter } from '../infrastructure/ai/OpenRouterLLMAdapter.ts';
import { createChatGraph } from '../application/chat/factory.ts';
import { SendChatMessageUseCase } from '../application/use-cases/SendChatMessageUseCase.ts';
import { createServer } from '../presentation/http/server.ts';

// Composition Root: o ÚNICO lugar do sistema que conhece TODAS as peças
// concretas (Prisma, OpenRouter, Fastify) e as conecta. Toda a Dependency
// Injection do projeto acontece aqui, manualmente — sem framework de DI,
// porque para o tamanho deste projeto um container automático seria
// over-engineering (ver README, seção "Decisões de Arquitetura").
export function buildApp() {
  const llm = new OpenRouterLLMAdapter(config.llm);
  const orderRepository = new PrismaOrderRepository(prisma);

  const graph = createChatGraph(llm, orderRepository);
  const sendChatMessageUseCase = new SendChatMessageUseCase(graph);

  const app = createServer(sendChatMessageUseCase);

  return app;
}
