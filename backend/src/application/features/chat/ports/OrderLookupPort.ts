import type { Order } from '../../../../domain/entities/Order.ts';

export interface OrderLookupPort {
  findByNumber(orderNumber: string): Promise<Order | null>;
}
