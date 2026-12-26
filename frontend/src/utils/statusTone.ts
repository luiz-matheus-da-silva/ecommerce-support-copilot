import type { OrderStatus } from '../types/data.ts';

// CSS classes per status — locale-independent, kept separate from the
// *label* (which now lives in i18n, see i18n/locales/*.ts "status" keys,
// since the displayed label must follow the UI language, not whatever
// language the AI happened to reply in).
export const STATUS_TONE_CLASSES: Record<OrderStatus, string> = {
  pending: 'bg-status-pending-bg text-status-pending',
  paid: 'bg-status-paid-bg text-status-paid',
  shipped: 'bg-status-shipped-bg text-status-shipped',
  delivered: 'bg-status-delivered-bg text-status-delivered',
  cancelled: 'bg-status-cancelled-bg text-status-cancelled',
  refunded: 'bg-status-refunded-bg text-status-refunded',
};

// Word -> tone map covering every language the chat can reply in (pt-BR,
// en-US, es), gender variants included for pt/es. The AI's reply is
// free-form text in whichever language the user picked, so we scan for the
// status word regardless of which of the three it used — pt-BR and es share
// several identical words (cancelado, enviado, reembolsado), which is fine:
// they map to the same tone either way.
const STATUS_WORD_TONES: Record<string, OrderStatus> = {
  // en-US
  pending: 'pending',
  paid: 'paid',
  shipped: 'shipped',
  delivered: 'delivered',
  cancelled: 'cancelled',
  canceled: 'cancelled',
  refunded: 'refunded',
  // pt-BR (+ shared with es: enviado, cancelado/cancelada, reembolsado/reembolsada)
  pendente: 'pending',
  pago: 'paid',
  paga: 'paid',
  enviado: 'shipped',
  enviada: 'shipped',
  entregue: 'delivered',
  cancelado: 'cancelled',
  cancelada: 'cancelled',
  reembolsado: 'refunded',
  reembolsada: 'refunded',
  // es-only additions (not already covered above)
  pendiente: 'pending',
  pagado: 'paid',
  pagada: 'paid',
  entregado: 'delivered',
  entregada: 'delivered',
};

export function detectStatusTone(word: string): OrderStatus | null {
  return STATUS_WORD_TONES[word.toLowerCase()] ?? null;
}
