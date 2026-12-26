const STORAGE_KEY = 'chat_session_id';

// Identifies one conversation for the backend's checkpointer (thread_id —
// see Spec 02). Generated once per browser, persisted in localStorage, and
// reused on every message so the chat remembers earlier turns — a brand-new
// tab/profile gets a new id, which is a fresh, memory-less conversation.
export function getOrCreateSessionId(): string {
  const existing = localStorage.getItem(STORAGE_KEY);
  if (existing) return existing;

  const sessionId = crypto.randomUUID();
  localStorage.setItem(STORAGE_KEY, sessionId);
  return sessionId;
}
