import type { DeliveryStatus, PaymentMethod, PaymentStatus } from '../../../../domain/entities/Fulfilment.ts';
import type { ReturnRequest } from '../../../../domain/entities/ReturnRequest.ts';
import type { OrderStatus } from '../../../../domain/value-objects/OrderStatus.ts';

// The model is given only these descriptions, never the internal codes: what
// it doesn't receive it can't show to the customer ("waiting for payment
// (pending)") or mistranslate ("refunded" read as "returned").
export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  pending: 'waiting for payment',
  paid: 'payment confirmed, not shipped yet',
  shipped: 'on its way',
  delivered: 'delivered to the customer',
  cancelled: 'cancelled',
  refunded: 'the money was paid back to the customer',
};

export const PAYMENT_STATUS_LABEL: Record<PaymentStatus, string> = {
  pending: 'waiting for payment',
  paid: 'confirmed',
  failed: 'not completed',
  refunded: 'money paid back to the customer',
};

export const PAYMENT_METHOD_LABEL: Record<PaymentMethod, string> = {
  pix: 'Pix',
  credit_card: 'credit card',
  boleto: 'boleto (bank slip)',
};

export const DELIVERY_STATUS_LABEL: Record<DeliveryStatus, string> = {
  preparing: 'being prepared for shipping',
  in_transit: 'in transit',
  out_for_delivery: 'out for delivery',
  delivered: 'delivered',
};

export const RETURN_STATUS_LABEL: Record<ReturnRequest['status'], string> = {
  pending: 'waiting for a person to review it',
  approved: 'approved',
  rejected: 'rejected',
};
