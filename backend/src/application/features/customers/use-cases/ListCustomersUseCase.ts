import type { CustomerRepositoryPort } from '../ports/CustomerRepositoryPort.ts';
import type { Page, PaginationParams } from '../../../shared/Page.ts';
import type { Customer } from '../../../../domain/entities/Customer.ts';

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;

export class ListCustomersUseCase {
  private readonly repository: CustomerRepositoryPort;

  constructor(repository: CustomerRepositoryPort) {
    this.repository = repository;
  }

  async execute(params: Partial<PaginationParams>): Promise<Page<Customer>> {
    const limit = Math.min(Math.max(params.limit ?? DEFAULT_LIMIT, 1), MAX_LIMIT);
    return this.repository.listPaginated({ cursor: params.cursor, limit });
  }
}
