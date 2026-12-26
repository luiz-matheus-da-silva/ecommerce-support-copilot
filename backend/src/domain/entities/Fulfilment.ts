// How an order was paid and how it travels. No card data is ever stored.
export type PaymentMethod = 'pix' | 'credit_card' | 'boleto';
export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded';
export type DeliveryStatus = 'preparing' | 'in_transit' | 'out_for_delivery' | 'delivered';

export type Payment = {
  method: PaymentMethod;
  status: PaymentStatus;
  amountCents: number;
  installments: number;
  paidAt: Date | null;
};

export type Delivery = {
  carrier: string;
  trackingCode: string;
  status: DeliveryStatus;
  shippedAt: Date | null;
  estimatedAt: Date;
  deliveredAt: Date | null;
};

// Either can be missing: an unpaid order has nothing to deliver.
export type Fulfilment = { payment: Payment | null; delivery: Delivery | null };
