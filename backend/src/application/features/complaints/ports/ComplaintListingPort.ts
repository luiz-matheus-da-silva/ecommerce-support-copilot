import type { Complaint } from '../../../../domain/entities/Complaint.ts';
import type { Page, PaginationParams } from '../../../shared/Page.ts';

// Every status, newest first: the review queue only shows what is pending.
export interface ComplaintListingPort {
  listPaginated(params: PaginationParams): Promise<Page<Complaint>>;
}
