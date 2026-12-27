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
  orderCount: number;
};

export type OrderStatus = 'pending' | 'paid' | 'shipped' | 'delivered' | 'cancelled' | 'refunded';

export type OrderItem = {
  productId: string;
  productName: string;
  quantity: number;
  unitPriceCents: number;
};

export type ReviewStatus = 'pending' | 'approved' | 'rejected';

export type Payment = {
  method: 'pix' | 'credit_card' | 'boleto';
  status: 'pending' | 'paid' | 'failed' | 'refunded';
  amountCents: number;
  installments: number;
  paidAt: string | null;
};

export type Delivery = {
  carrier: string;
  trackingCode: string;
  status: 'preparing' | 'in_transit' | 'out_for_delivery' | 'delivered';
  shippedAt: string | null;
  estimatedAt: string;
  deliveredAt: string | null;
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
  payment: Payment | null;
  delivery: Delivery | null;
  returnStatus: ReviewStatus | null;
};

export type ReturnRequest = {
  id: string;
  orderNumber: string;
  orderTotalCents: number;
  reason: string;
  status: ReviewStatus;
  createdAt: string;
};

export type Complaint = {
  id: string;
  category: 'safety' | 'legal' | 'fraud';
  message: string;
  orderNumber: string | null;
  status: 'pending' | 'accepted' | 'dismissed';
  createdAt: string;
};

export type DataEntity = 'products' | 'customers' | 'orders' | 'returns' | 'complaints';

export type DataRow = Product | Customer | Order | ReturnRequest | Complaint;
