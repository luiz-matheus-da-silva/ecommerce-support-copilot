import { describe, it, expect, beforeEach } from 'vitest';
import { getOrCreateSessionId } from '../../src/utils/session.ts';

describe('getOrCreateSessionId', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('generates a new id and persists it in localStorage', () => {
    const id = getOrCreateSessionId();
    expect(id).toMatch(/^[0-9a-f-]{36}$/i);
    expect(localStorage.getItem('chat_session_id')).toBe(id);
  });

  it('reuses the same id on a later call — this is what the backend keys memory on', () => {
    const first = getOrCreateSessionId();
    const second = getOrCreateSessionId();
    expect(second).toBe(first);
  });
});
