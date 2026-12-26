import { z } from 'zod/v3';

// What a customer must give before any order data is shown.
export const orderAccessShape = {
  orderNumber: z.string().trim().min(1).max(20).describe('Order number, e.g. ORD-000123'),
  email: z.string().trim().email().max(254).describe('Email used in the purchase, as the customer gave it. Never guess it'),
};

export const ORDER_NOT_FOUND = 'no order with this number and email';
