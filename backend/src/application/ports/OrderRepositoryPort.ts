import type { Order } from '../../domain/entities/Order.ts';
import type { Page, PaginationParams } from './Page.ts';

// Interface Segregation Principle: this port only has the methods the use
// cases actually need (check status + paginated listing). There is no
// giant, generic "RepositoryPort" with full CRUD.
export interface OrderRepositoryPort {
  findByNumber(orderNumber: string): Promise<Order | null>;
  listPaginated(params: PaginationParams): Promise<Page<Order>>;
}
