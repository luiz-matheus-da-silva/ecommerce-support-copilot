import type { Customer } from '../../../../domain/entities/Customer.ts';
import type { Page, PaginationParams } from '../../../shared/Page.ts';

export type CustomerListing = Customer & { orderCount: number };

export interface CustomerRepositoryPort {
  listPaginated(params: PaginationParams): Promise<Page<CustomerListing>>;
}
