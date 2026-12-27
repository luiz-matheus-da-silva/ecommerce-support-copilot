import { PrismaFulfilmentRepository } from '../infrastructure/persistence/prisma/PrismaFulfilmentRepository.ts';
import { prisma } from '../infrastructure/persistence/prisma/client.ts';
import { PrismaOrderRepository } from '../infrastructure/persistence/prisma/PrismaOrderRepository.ts';
import { PgVectorProductSearch } from '../infrastructure/persistence/prisma/PgVectorProductSearch.ts';
import { LocalEmbeddingAdapter } from '../infrastructure/ai/LocalEmbeddingAdapter.ts';
import { PrismaComplaintRepository } from '../infrastructure/persistence/prisma/PrismaComplaintRepository.ts';
import { createLLM } from './llm.ts';
import { config } from './config.ts';
import { buildChatGraph } from '../application/features/chat/graph.ts';
import { PrismaReturnRequestRepository } from '../infrastructure/persistence/prisma/PrismaReturnRequestRepository.ts';

// Entry point for LangGraph Studio (`npm run studio`, see langgraph.json):
// the same graph as the API, but without our checkpointer, because the Studio
// server provides its own.
export const graph = buildChatGraph({
  llm: createLLM(),
  orders: new PrismaOrderRepository(prisma),
  products: new PgVectorProductSearch(prisma, new LocalEmbeddingAdapter()),
  returns: new PrismaReturnRequestRepository(prisma),
  complaints: new PrismaComplaintRepository(prisma),
  fulfilment: new PrismaFulfilmentRepository(prisma),
  autoApproveLimitCents: config.returns.autoApproveLimitCents,
});
