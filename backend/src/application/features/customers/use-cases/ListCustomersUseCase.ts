import type { CustomerListing, CustomerRepositoryPort } from '../ports/CustomerRepositoryPort.ts';
import type { Page, PaginationParams } from '../../../shared/Page.ts';
import { maskEmail } from '../../../../domain/value-objects/maskEmail.ts';

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;

export class ListCustomersUseCase {
  private readonly repository: CustomerRepositoryPort;

  constructor(repository: CustomerRepositoryPort) {
    this.repository = repository;
  }

  async execute(params: Partial<PaginationParams>): Promise<Page<CustomerListing>> {
    const limit = Math.min(Math.max(params.limit ?? DEFAULT_LIMIT, 1), MAX_LIMIT);
    const page = await this.repository.listPaginated({ cursor: params.cursor, limit });

    // Full emails never leave the backend.
    return { ...page, items: page.items.map((customer) => ({ ...customer, email: maskEmail(customer.email) })) };
  }
}
