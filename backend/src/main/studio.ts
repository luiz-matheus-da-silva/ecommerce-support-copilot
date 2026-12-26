import { config } from './config.ts';
import { prisma } from '../infrastructure/persistence/prisma/client.ts';
import { PrismaOrderRepository } from '../infrastructure/persistence/prisma/PrismaOrderRepository.ts';
import { PgVectorProductSearch } from '../infrastructure/persistence/prisma/PgVectorProductSearch.ts';
import { LocalEmbeddingAdapter } from '../infrastructure/ai/LocalEmbeddingAdapter.ts';
import { OpenRouterLLMAdapter } from '../infrastructure/ai/OpenRouterLLMAdapter.ts';
import { createChatGraph } from '../application/features/chat/factory.ts';

// Entry point for LangGraph Studio (`npm run studio`, see langgraph.json):
// the same graph as the API, but without our checkpointer, because the Studio
// server provides its own.
export const graph = createChatGraph(
  new OpenRouterLLMAdapter(config.llm),
  new PrismaOrderRepository(prisma),
  new PgVectorProductSearch(prisma, new LocalEmbeddingAdapter()),
);
