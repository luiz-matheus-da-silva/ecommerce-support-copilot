import type { OrderStatus } from '../value-objects/OrderStatus.ts';

// A customer's REQUEST. Approving it (and any refund) is a human decision,
// see Spec 05 and Sprint 06.
export type ReturnRequest = {
  id: string;
  orderNumber: string;
  reason: string;
  status: 'pending';
  createdAt: Date;
};

// Business rule: something that never arrived can't be returned.
export function canRequestReturn(status: OrderStatus): boolean {
  return status === 'delivered';
}
