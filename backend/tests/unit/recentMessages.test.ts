import { describe, it, expect } from 'vitest';
import { AIMessage, HumanMessage, ToolMessage } from '@langchain/core/messages';
import { HISTORY_LIMIT, recentMessages } from '../../src/application/features/chat/nodes/recentMessages.ts';

const turn = () => [
  new HumanMessage('q'),
  new AIMessage({ content: '', tool_calls: [{ id: 'c', name: 't', args: {} }] }),
  new ToolMessage({ content: '{}', tool_call_id: 'c' }),
  new AIMessage('a'),
];

describe('recentMessages', () => {
  it('keeps a short conversation whole', () => {
    expect(recentMessages(turn())).toHaveLength(4);
  });

  it('bounds a long one and starts at a customer message', () => {
    const window = recentMessages([...Array.from({ length: 30 }, turn).flat(), new HumanMessage('now')]);

    expect(window.length).toBeLessThanOrEqual(HISTORY_LIMIT);
    expect(window[0]!.getType()).toBe('human');
    expect(window.at(-1)!.text).toBe('now');
  });
});
