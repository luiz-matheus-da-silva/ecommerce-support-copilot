import type { OrderRepositoryPort } from '../ports/OrderRepositoryPort.ts';
import type { Page, PaginationParams } from '../ports/Page.ts';
import type { Order } from '../../domain/entities/Order.ts';

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;

export class ListOrdersUseCase {
  private readonly repository: OrderRepositoryPort;

  constructor(repository: OrderRepositoryPort) {
    this.repository = repository;
  }

  async execute(params: Partial<PaginationParams>): Promise<Page<Order>> {
    const limit = Math.min(Math.max(params.limit ?? DEFAULT_LIMIT, 1), MAX_LIMIT);
    return this.repository.listPaginated({ cursor: params.cursor, limit });
  }
}
