import type { ReturnListingPort } from '../ports/ReturnListingPort.ts';
import type { Page, PaginationParams } from '../../../shared/Page.ts';
import type { ReturnRequest } from '../../../../domain/entities/ReturnRequest.ts';
import { maskEmailsInText } from '../../../../domain/value-objects/maskEmail.ts';

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;

export class ListReturnsUseCase {
  private readonly repository: ReturnListingPort;

  constructor(repository: ReturnListingPort) {
    this.repository = repository;
  }

  async execute(params: Partial<PaginationParams>): Promise<Page<ReturnRequest>> {
    const limit = Math.min(Math.max(params.limit ?? DEFAULT_LIMIT, 1), MAX_LIMIT);
    const page = await this.repository.listPaginated({ cursor: params.cursor, limit });

    // Free text typed by a customer: full emails never leave the backend.
    return { ...page, items: page.items.map((item) => ({ ...item, reason: maskEmailsInText(item.reason) })) };
  }
}
