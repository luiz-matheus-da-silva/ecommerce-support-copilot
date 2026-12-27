import type { Delivery, Payment } from '../../../../domain/entities/Fulfilment.ts';
import type { ReturnRequest } from '../../../../domain/entities/ReturnRequest.ts';
import type { Order } from '../../../../domain/entities/Order.ts';
import type { Page, PaginationParams } from '../../../shared/Page.ts';

// See OrderLookupPort (features/chat/ports/) for why this used to be one
// port and now isn't: the orders feature only ever needs the paginated
// listing, never a single-order lookup by number.
export type OrderListing = Order & {
  payment: Payment | null;
  delivery: Delivery | null;
  returnStatus: ReturnRequest['status'] | null;
};

export interface OrderListingPort {
  listPaginated(params: PaginationParams): Promise<Page<OrderListing>>;
}
