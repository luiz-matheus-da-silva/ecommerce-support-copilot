import type { Order } from '../../../../domain/entities/Order.ts';
import type { Page, PaginationParams } from '../../../shared/Page.ts';

// See OrderLookupPort (features/chat/ports/) for why this used to be one
// port and now isn't: the orders feature only ever needs the paginated
// listing, never a single-order lookup by number.
export interface OrderListingPort {
  listPaginated(params: PaginationParams): Promise<Page<Order>>;
}
