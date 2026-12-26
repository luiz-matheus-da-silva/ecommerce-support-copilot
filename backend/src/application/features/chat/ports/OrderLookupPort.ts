import type { Order } from '../../../../domain/entities/Order.ts';

// Split out of what used to be a single OrderRepositoryPort, when the
// backend was reorganized into feature folders: the chat feature only ever
// needs to look up ONE order by number — it has no business asking for a
// paginated listing. That capability belongs to the orders feature's own
// OrderListingPort instead. Interface Segregation Principle, taken to its
// natural conclusion: one port per actual consumer, not one per table.
export interface OrderLookupPort {
  findByNumber(orderNumber: string): Promise<Order | null>;
}
