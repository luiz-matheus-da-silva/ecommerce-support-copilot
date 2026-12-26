// We deliberately avoid TypeScript's `enum`: the native Node runtime
// (--experimental-strip-types, used in this project) only strips types, it
// doesn't transform code — and `enum` generates JS at compile time, which
// would break when running .ts directly with no build step. A union type +
// array of values is the "runtime-safe" equivalent for this scenario.
export const ORDER_STATUSES = [
  'pending',
  'paid',
  'shipped',
  'delivered',
  'cancelled',
  'refunded',
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export function isOrderStatus(value: string): value is OrderStatus {
  return (ORDER_STATUSES as readonly string[]).includes(value);
}
