import type { OrderListingPort } from '../ports/OrderListingPort.ts';
import type { Page, PaginationParams } from '../../../shared/Page.ts';
import type { Order } from '../../../../domain/entities/Order.ts';

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;

export class ListOrdersUseCase {
  private readonly repository: OrderListingPort;

  constructor(repository: OrderListingPort) {
    this.repository = repository;
  }

  async execute(params: Partial<PaginationParams>): Promise<Page<Order>> {
    const limit = Math.min(Math.max(params.limit ?? DEFAULT_LIMIT, 1), MAX_LIMIT);
    return this.repository.listPaginated({ cursor: params.cursor, limit });
  }
}
