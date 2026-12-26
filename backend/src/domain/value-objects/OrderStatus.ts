// Não usamos `enum` do TypeScript de propósito: o Node nativo (--experimental-strip-types,
// usado neste projeto) só remove tipos, não transforma código — e `enum` gera código
// JS em tempo de compilação, o que quebraria ao rodar .ts direto sem build step.
// Union type + array de valores é o equivalente "runtime-safe" para esse cenário.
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
