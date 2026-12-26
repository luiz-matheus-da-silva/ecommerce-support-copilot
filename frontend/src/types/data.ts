// Mirrors the backend's Page<T> (application/ports/Page.ts) — the same
// response shape for any cursor-paginated listing.
export type Page<T> = {
  items: T[];
  nextCursor: string | null;
};

export type Product = {
  id: string;
  sku: string;
  name: string;
  description: string;
  category: string;
  priceCents: number;
  stock: number;
};

export type Customer = {
  id: string;
  name: string;
  email: string;
  phone?: string;
  createdAt: string;
};

export type OrderStatus = 'pending' | 'paid' | 'shipped' | 'delivered' | 'cancelled' | 'refunded';

export type OrderItem = {
  productId: string;
  productName: string;
  quantity: number;
  unitPriceCents: number;
};

export type Order = {
  id: string;
  number: string;
  status: OrderStatus;
  customerId: string;
  customerName: string;
  items: OrderItem[];
  totalCents: number;
  createdAt: string;
};

export type DataEntity = 'products' | 'customers' | 'orders';
