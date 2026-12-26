import type { BaseMessage } from '@langchain/core/messages';

export const HISTORY_LIMIT = 20;

// Bounds what each model call costs. The window starts at a customer message,
// so a tool result never loses the call that asked for it.
export function recentMessages(messages: BaseMessage[]): BaseMessage[] {
  const window = messages.slice(-HISTORY_LIMIT);
  const start = window.findIndex((message) => message.getType() === 'human');
  return start >= 0 ? window.slice(start) : messages.slice(messages.findLastIndex((m) => m.getType() === 'human'));
}
