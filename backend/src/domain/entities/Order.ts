import type { OrderStatus } from '../value-objects/OrderStatus.ts';

export type OrderItem = {
  productId: string;
  productName: string;
  quantity: number;
  unitPriceCents: number;
};

// Entidade raiz de agregado (Aggregate Root, no sentido de DDD): um Order "carrega"
// seus itens. Quem quiser alterar itens de um pedido, passa pelo Order — não existe
// um "OrderItemRepository" solto, porque item de pedido não faz sentido sem o pedido.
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
