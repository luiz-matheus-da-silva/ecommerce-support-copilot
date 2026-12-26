import type { OrderStatus } from '../value-objects/OrderStatus.ts';

export type OrderItem = {
  productId: string;
  productName: string;
  quantity: number;
  unitPriceCents: number;
};

// Aggregate root (in the DDD sense): an Order "carries" its items. Anyone who
// wants to change an order's items goes through the Order — there is no
// standalone "OrderItemRepository", because an order item makes no sense
// without its order.
export type Order = {
  id: string;
  number: string;
  status: OrderStatus;
  customerId: string;
  customerName: string;
  items: OrderItem[];
  totalCents: number;
  createdAt: Date;
};
