import type { Customer } from '../../../../domain/entities/Customer.ts';
import type { Page, PaginationParams } from '../../../shared/Page.ts';

export interface CustomerRepositoryPort {
  listPaginated(params: PaginationParams): Promise<Page<Customer>>;
}
