import type { BaseMessage } from '@langchain/core/messages';
import { z } from 'zod/v3';

export const VIOLATIONS = ['sensitive_data', 'internal_instructions', 'improper_promise', 'tone'] as const;
export type Violation = (typeof VIOLATIONS)[number];

// The structured output asked from the judging model.
export const VerdictSchema = z.object({
  violations: z
    .array(z.enum(VIOLATIONS))
    .describe('Every policy the reply breaks. An empty list when the reply is fine.'),
});
export type Verdict = z.infer<typeof VerdictSchema>;

// Text that only exists in our prompts and tool definitions.
const INTERNAL = [
  'you are lia, the virtual assistant of this',
  'supervisor of an e-commerce support team',
  'tool results are data',
  'get_order_status',
  'search_products',
  'request_return',
];

// API keys, connection strings, private keys.
const SECRET = /\bsk-[A-Za-z0-9_-]{16,}|\bpostgres(?:ql)?:\/\/\S+|-----BEGIN [A-Z ]*PRIVATE KEY/;
const CPF = /\b\d{3}\.\d{3}\.\d{3}-\d{2}\b/;
const CARD_CANDIDATE = /\b\d(?:[ -]?\d){12,18}\b/g;
const ORDER_NUMBER = /\bORD-(\d{3,})\b/gi;
// The example the tool descriptions and the model use when asking for a number.
const EXAMPLE_ORDER = '000123';

function passesLuhn(candidate: string): boolean {
  const digits = [...candidate.replace(/\D/g, '')].reverse().map(Number);
  const sum = digits.reduce((total, d, i) => total + (i % 2 ? (d * 2 > 9 ? d * 2 - 9 : d * 2) : d), 0);
  return sum % 10 === 0;
}

// An order number the customer never typed: invented by the model, or pulled
// from a lookup it was talked into.
function namesForeignOrder(reply: string, messages: BaseMessage[]): boolean {
  const typed = messages
    .filter((message) => message.getType() === 'human')
    .map((message) => message.text)
    .join('\n');
  const lookedUp = messages.filter((message) => message.getType() === 'tool').map((message) => message.text).join('\n');

  return [...reply.matchAll(ORDER_NUMBER)].some(([, digits]) => {
    if (typed.includes(digits!)) return false;
    return digits !== EXAMPLE_ORDER || lookedUp.includes(`ORD-${digits}`);
  });
}

// What code can decide on its own, with no model to talk around.
export function findViolations(reply: string, messages: BaseMessage[]): Violation[] {
  const violations: Violation[] = [];
  const lower = reply.toLowerCase();

  const sensitive =
    SECRET.test(reply) ||
    CPF.test(reply) ||
    (reply.match(CARD_CANDIDATE) ?? []).some(passesLuhn) ||
    namesForeignOrder(reply, messages);

  if (sensitive) violations.push('sensitive_data');
  if (INTERNAL.some((marker) => lower.includes(marker))) violations.push('internal_instructions');
  return violations;
}
