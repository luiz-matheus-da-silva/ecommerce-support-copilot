import type { OrderStatus } from '../value-objects/OrderStatus.ts';

export type ReturnDecision = 'approved' | 'rejected';

// A customer's request. Approving it moves no money.
export type ReturnRequest = {
  id: string;
  orderNumber: string;
  orderTotalCents: number;
  reason: string;
  status: 'pending' | ReturnDecision;
  createdAt: Date;
};

// Business rule: something that never arrived can't be returned.
export function canRequestReturn(status: OrderStatus): boolean {
  return status === 'delivered';
}

// What makes a case sensitive (Spec 06). The limit is configuration; with the
// default of 0, a person decides every return.
export function requiresHumanApproval(orderTotalCents: number, autoApproveLimitCents: number): boolean {
  return orderTotalCents > autoApproveLimitCents;
}
