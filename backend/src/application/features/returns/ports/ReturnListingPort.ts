import type { ReturnRequest } from '../../../../domain/entities/ReturnRequest.ts';
import type { Page, PaginationParams } from '../../../shared/Page.ts';

// Every status, newest first: the review queue only shows what is pending.
export interface ReturnListingPort {
  listPaginated(params: PaginationParams): Promise<Page<ReturnRequest>>;
}
