import { randomUUID } from 'node:crypto';
import { AIMessage } from '@langchain/core/messages';

import type { ChatState } from '../state.ts';

// Retrieval before generation: the catalog is searched with the customer's own
// words (the search works by meaning, in any language), so the model never
// answers about products from its imagination. It can still search again with
// better words.
export async function productSearchNode(state: ChatState): Promise<Partial<ChatState>> {
  const query = state.messages.findLast((message) => message.getType() === 'human')?.text.trim() ?? '';
  if (query.length < 2) return {};

  const call = { id: `search-${randomUUID()}`, name: 'search_products', args: { query } };
  return { messages: [new AIMessage({ content: '', tool_calls: [call] })] };
}
