import Fastify from 'fastify';
import cors from '@fastify/cors';
import type { SendChatMessageUseCase } from '../../application/features/chat/use-cases/SendChatMessageUseCase.ts';
import type { ListProductsUseCase } from '../../application/features/products/use-cases/ListProductsUseCase.ts';
import type { ListCustomersUseCase } from '../../application/features/customers/use-cases/ListCustomersUseCase.ts';
import type { ListOrdersUseCase } from '../../application/features/orders/use-cases/ListOrdersUseCase.ts';
import { registerChatRoute } from './routes/chat.route.ts';
import { registerHealthRoute } from './routes/health.route.ts';
import { registerProductsRoute } from './routes/products.route.ts';
import { registerCustomersRoute } from './routes/customers.route.ts';
import { registerOrdersRoute } from './routes/orders.route.ts';

export type ServerUseCases = {
  sendChatMessage: SendChatMessageUseCase;
  listProducts: ListProductsUseCase;
  listCustomers: ListCustomersUseCase;
  listOrders: ListOrdersUseCase;
};

// HTTP server factory: receives the use cases already built (injected by the
// composition root in main/container.ts) and just wires routes on top of
// them. Makes integration testing easier: the server can be created with
// mocked use cases.
export function createServer(useCases: ServerUseCases) {
  const app = Fastify({ logger: true });

  app.register(cors, { origin: true });

  registerHealthRoute(app);
  registerChatRoute(app, useCases.sendChatMessage);
  registerProductsRoute(app, useCases.listProducts);
  registerCustomersRoute(app, useCases.listCustomers);
  registerOrdersRoute(app, useCases.listOrders);

  return app;
}
