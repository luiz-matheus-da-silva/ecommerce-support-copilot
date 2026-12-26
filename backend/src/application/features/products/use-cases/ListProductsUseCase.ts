import type { ProductRepositoryPort } from '../ports/ProductRepositoryPort.ts';
import type { Page, PaginationParams } from '../../../shared/Page.ts';
import type { Product } from '../../../../domain/entities/Product.ts';

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;

// A thin use case: the only business rule here is "a sensible page limit"
// (never 0, never big enough to strain the database). Everything else is
// delegated to the port — the HTTP route has no idea Prisma exists behind it.
export class ListProductsUseCase {
  private readonly repository: ProductRepositoryPort;

  constructor(repository: ProductRepositoryPort) {
    this.repository = repository;
  }

  async execute(params: Partial<PaginationParams>): Promise<Page<Product>> {
    const limit = Math.min(Math.max(params.limit ?? DEFAULT_LIMIT, 1), MAX_LIMIT);
    return this.repository.listPaginated({ cursor: params.cursor, limit });
  }
}
