import { describe, it, expect } from 'vitest';
import { routeAfterIdentifyIntent, type ChatState } from '../../src/application/features/chat/graph.ts';

// This is a pure function extracted specifically to be unit-testable
// without compiling a whole graph or calling an LLM — see graph.ts.
function baseState(overrides: Partial<ChatState>): ChatState {
  return { messages: [], ...overrides } as ChatState;
}

describe('routeAfterIdentifyIntent', () => {
  it('routes to orderStatus when the intent was identified and there is no error', () => {
    const state = baseState({ intent: 'order_status', orderNumber: 'ORD-000123' });
    expect(routeAfterIdentifyIntent(state)).toBe('orderStatus');
  });

  it('routes to message when the intent is unknown', () => {
    const state = baseState({ intent: 'unknown' });
    expect(routeAfterIdentifyIntent(state)).toBe('message');
  });

  it('routes to message when identifyIntent failed, even if an intent slipped through', () => {
    const state = baseState({ intent: 'order_status', error: 'LLM timeout' });
    expect(routeAfterIdentifyIntent(state)).toBe('message');
  });
});
