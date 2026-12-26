import type { Order } from '../../../../domain/entities/Order.ts';

export interface OrderLookupPort {
  // Authorization is part of the query (Spec 06): an order is only returned
  // together with its owner's email. Unknown and not-yours look the same.
  findForCustomer(orderNumber: string, email: string): Promise<Order | null>;
}
