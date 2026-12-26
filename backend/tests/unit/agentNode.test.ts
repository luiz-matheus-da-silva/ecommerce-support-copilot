import { describe, it, expect, vi } from 'vitest';
import { AIMessage, HumanMessage, ToolMessage, type BaseMessage } from '@langchain/core/messages';
import { END } from '@langchain/langgraph';

import { createAgentNode, MAX_TOOL_ROUNDS } from '../../src/application/features/chat/nodes/agentNode.ts';
import { routeAfterAgent } from '../../src/application/features/chat/agents/createDomainAgent.ts';

const toolRequest = new AIMessage({
  content: '',
  tool_calls: [{ id: 'call-1', name: 'search_products', args: { query: 'fone' } }],
});

function toolRounds(count: number): BaseMessage[] {
  return Array.from({ length: count }, () => new ToolMessage({ content: '{}', tool_call_id: 'call-1' }));
}

async function runAgent(history: BaseMessage[], invokeWithTools = vi.fn().mockResolvedValue(toolRequest)) {
  const node = createAgentNode({ invokeWithTools }, [], () => 'prompt');
  const result = await node({ messages: history });
  return result.messages![0] as AIMessage;
}

describe('routeAfterAgent', () => {
  it('goes to the tools when the model asked for one', () => {
    expect(routeAfterAgent({ messages: [toolRequest] })).toBe('tools');
  });

  it('ends when the model wrote a final reply', () => {
    expect(routeAfterAgent({ messages: [new AIMessage('Done')] })).toBe(END);
  });
});

describe('agentNode', () => {
  it('stops requesting tools after the round limit', async () => {
    const reply = await runAgent([new HumanMessage('hi'), ...toolRounds(MAX_TOOL_ROUNDS)]);

    expect(reply.tool_calls).toEqual([]);
  });

  it('counts the limit per customer message, not per conversation', async () => {
    const reply = await runAgent([
      new HumanMessage('first'),
      ...toolRounds(MAX_TOOL_ROUNDS),
      new HumanMessage('second'),
    ]);

    expect(reply.tool_calls).toHaveLength(1);
  });

  it('replies with a fallback when the model call fails', async () => {
    const failing = vi.fn().mockRejectedValue(new Error('401 User not found'));

    const reply = await runAgent([new HumanMessage('hi')], failing);

    expect(reply.text).toContain('try again');
  });
});
