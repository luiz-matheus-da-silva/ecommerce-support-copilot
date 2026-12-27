import { PrismaFulfilmentRepository } from '../infrastructure/persistence/prisma/PrismaFulfilmentRepository.ts';
import { prisma } from '../infrastructure/persistence/prisma/client.ts';
import { checkpointer } from '../infrastructure/persistence/langgraph/checkpointer.ts';
import { PrismaOrderRepository } from '../infrastructure/persistence/prisma/PrismaOrderRepository.ts';
import { PgVectorProductSearch } from '../infrastructure/persistence/prisma/PgVectorProductSearch.ts';
import { LocalEmbeddingAdapter } from '../infrastructure/ai/LocalEmbeddingAdapter.ts';
import { PrismaProductRepository } from '../infrastructure/persistence/prisma/PrismaProductRepository.ts';
import { PrismaCustomerRepository } from '../infrastructure/persistence/prisma/PrismaCustomerRepository.ts';
import { createLLM } from './llm.ts';
import { config } from './config.ts';
import { PrismaComplaintRepository } from '../infrastructure/persistence/prisma/PrismaComplaintRepository.ts';
import { ComplaintReviewService } from '../application/features/complaints/ComplaintReviewService.ts';
import { ReturnReviewService } from '../application/features/returns/ReturnReviewService.ts';
import { buildChatGraph } from '../application/features/chat/graph.ts';
import { PrismaReturnRequestRepository } from '../infrastructure/persistence/prisma/PrismaReturnRequestRepository.ts';
import { SendChatMessageUseCase } from '../application/features/chat/use-cases/SendChatMessageUseCase.ts';
import { ListProductsUseCase } from '../application/features/products/use-cases/ListProductsUseCase.ts';
import { ListCustomersUseCase } from '../application/features/customers/use-cases/ListCustomersUseCase.ts';
import { ListOrdersUseCase } from '../application/features/orders/use-cases/ListOrdersUseCase.ts';
import { ListReturnsUseCase } from '../application/features/returns/use-cases/ListReturnsUseCase.ts';
import { ListComplaintsUseCase } from '../application/features/complaints/use-cases/ListComplaintsUseCase.ts';
import { createServer } from '../presentation/http/server.ts';

// Composition Root: the ONLY place in the system that knows ALL the concrete
// pieces (Prisma, OpenRouter, Fastify) and wires them together. All of the
// project's Dependency Injection happens here, manually — no DI framework,
// because for this project's size an automatic container would be
// over-engineering (see README, "Architecture Decisions" section).
export function buildApp() {
  const llm = createLLM();
  const orderRepository = new PrismaOrderRepository(prisma);
  const productRepository = new PrismaProductRepository(prisma);
  const customerRepository = new PrismaCustomerRepository(prisma);
  const productSearch = new PgVectorProductSearch(prisma, new LocalEmbeddingAdapter());

  const returnRepository = new PrismaReturnRequestRepository(prisma);
  const returnReviews = new ReturnReviewService(returnRepository, checkpointer);

  const complaintRepository = new PrismaComplaintRepository(prisma);
  const complaintReviews = new ComplaintReviewService(complaintRepository, checkpointer);

  const graph = buildChatGraph(
    {
      llm,
      orders: orderRepository,
      products: productSearch,
      returns: returnRepository,
      complaints: complaintRepository,
      fulfilment: new PrismaFulfilmentRepository(prisma),
      autoApproveLimitCents: config.returns.autoApproveLimitCents,
    },
    checkpointer,
  );

  const app = createServer({
    sendChatMessage: new SendChatMessageUseCase(graph, async () => {
      await returnReviews.openPendingReviews();
      await complaintReviews.openPendingReviews();
    }),
    returnReviews,
    complaintReviews,
    listProducts: new ListProductsUseCase(productRepository),
    listCustomers: new ListCustomersUseCase(customerRepository),
    listOrders: new ListOrdersUseCase(orderRepository),
    listReturns: new ListReturnsUseCase(returnRepository),
    listComplaints: new ListComplaintsUseCase(complaintRepository),
  }, config.http);

  return app;
}
