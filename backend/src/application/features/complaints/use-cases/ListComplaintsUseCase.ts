import type { ComplaintListingPort } from '../ports/ComplaintListingPort.ts';
import type { Page, PaginationParams } from '../../../shared/Page.ts';
import type { Complaint } from '../../../../domain/entities/Complaint.ts';
import { maskEmailsInText } from '../../../../domain/value-objects/maskEmail.ts';

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;

export class ListComplaintsUseCase {
  private readonly repository: ComplaintListingPort;

  constructor(repository: ComplaintListingPort) {
    this.repository = repository;
  }

  async execute(params: Partial<PaginationParams>): Promise<Page<Complaint>> {
    const limit = Math.min(Math.max(params.limit ?? DEFAULT_LIMIT, 1), MAX_LIMIT);
    const page = await this.repository.listPaginated({ cursor: params.cursor, limit });

    // Free text typed by a customer: full emails never leave the backend.
    return { ...page, items: page.items.map((item) => ({ ...item, message: maskEmailsInText(item.message) })) };
  }
}
