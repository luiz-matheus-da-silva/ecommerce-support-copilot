import { randomUUID } from 'node:crypto';
import { AIMessage, type BaseMessage } from '@langchain/core/messages';

import type { ChatState } from '../state.ts';

const ORDER_NUMBER = /\bORD-\d{3,}\b/gi;
const MAX_LOOKUPS = 3;

export function orderNumbersIn(text: string): string[] {
  return [...new Set((text.match(ORDER_NUMBER) ?? []).map((number) => number.toUpperCase()))].slice(0, MAX_LOOKUPS);
}

// An order number with at most a couple of other words (typically a name).
export function isBareOrderNumber(text: string): boolean {
  return orderNumbersIn(text).length > 0 && text.replace(ORDER_NUMBER, ' ').split(/\s+/).filter(Boolean).length <= 2;
}

// The orders the customer is talking about: the ones in their latest message
// that names any.
function currentOrders(messages: BaseMessage[]): string[] {
  for (let i = messages.length - 1; i >= 0; i--) {
    if (messages[i]!.getType() !== 'human') continue;
    const numbers = orderNumbersIn(messages[i]!.text);
    if (numbers.length) return numbers;
  }
  return [];
}

// Runs before the model, which only writes AFTER it has fresh data in front of
// it. Left to choose, models answer about a new order number with the details
// of an earlier one from the history.
export async function orderLookupNode(state: ChatState): Promise<Partial<ChatState>> {
  const numbers = currentOrders(state.messages);
  if (!numbers.length) return {};

  const toolCalls = numbers.map((orderNumber) => ({
    id: `lookup-${randomUUID()}`,
    name: 'get_order_status',
    args: { orderNumber },
  }));
  return { messages: [new AIMessage({ content: '', tool_calls: toolCalls })] };
}
