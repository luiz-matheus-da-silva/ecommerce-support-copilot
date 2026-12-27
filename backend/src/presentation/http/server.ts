import Fastify from 'fastify';
import cors from '@fastify/cors';
import rateLimit from '@fastify/rate-limit';
import type { ReturnReviewService } from '../../application/features/returns/ReturnReviewService.ts';
import type { ComplaintReviewService } from '../../application/features/complaints/ComplaintReviewService.ts';
import { registerStaffComplaintsRoute } from './routes/staffComplaints.route.ts';
import { registerStaffReturnsRoute } from './routes/staffReturns.route.ts';
import type { SendChatMessageUseCase } from '../../application/features/chat/use-cases/SendChatMessageUseCase.ts';
import type { ListProductsUseCase } from '../../application/features/products/use-cases/ListProductsUseCase.ts';
import type { ListCustomersUseCase } from '../../application/features/customers/use-cases/ListCustomersUseCase.ts';
import type { ListOrdersUseCase } from '../../application/features/orders/use-cases/ListOrdersUseCase.ts';
import { registerChatRoute } from './routes/chat.route.ts';
import { registerHealthRoute } from './routes/health.route.ts';
import { registerProductsRoute } from './routes/products.route.ts';
import { registerCustomersRoute } from './routes/customers.route.ts';
import { registerReviewListingRoutes } from './routes/reviews.route.ts';
import type { ListReturnsUseCase } from '../../application/features/returns/use-cases/ListReturnsUseCase.ts';
import type { ListComplaintsUseCase } from '../../application/features/complaints/use-cases/ListComplaintsUseCase.ts';
import { registerOrdersRoute } from './routes/orders.route.ts';

export type ServerUseCases = {
  sendChatMessage: SendChatMessageUseCase;
  listProducts: ListProductsUseCase;
  listCustomers: ListCustomersUseCase;
  listOrders: ListOrdersUseCase;
  listReturns: ListReturnsUseCase;
  listComplaints: ListComplaintsUseCase;
  returnReviews: ReturnReviewService;
  complaintReviews: ComplaintReviewService;
};

export type ServerOptions = {
  corsOrigins: string[];
  rateLimitPerMinute: number;
  staffApiKey: string;
};

// HTTP server factory: receives the use cases already built (injected by the
// composition root in main/container.ts) and just wires routes on top of
// them. Makes integration testing easier: the server can be created with
// mocked use cases.
export function createServer(useCases: ServerUseCases, options: ServerOptions) {
  const app = Fastify({ logger: true });

  app.register(cors, { origin: options.corsOrigins });
  app.register(rateLimit, { global: false });

  // Registered as a plugin so it loads AFTER the rate limiter, which only
  // sees routes declared once it is ready.
  app.register(async (routes) => {
    registerHealthRoute(routes);
    registerChatRoute(routes, useCases.sendChatMessage, options.rateLimitPerMinute);
    registerProductsRoute(routes, useCases.listProducts);
    registerCustomersRoute(routes, useCases.listCustomers);
    registerOrdersRoute(routes, useCases.listOrders);
    registerReviewListingRoutes(routes, useCases.listReturns, useCases.listComplaints);
    registerStaffReturnsRoute(routes, useCases.returnReviews, options.staffApiKey);
    registerStaffComplaintsRoute(routes, useCases.complaintReviews, options.staffApiKey);
  });

  return app;
}
