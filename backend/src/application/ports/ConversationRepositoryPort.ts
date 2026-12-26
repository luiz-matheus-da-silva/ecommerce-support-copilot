// Port originally reserved for Phase 2 of the roadmap (persistent
// conversation memory). After the Spec 02 design decision, Phase 2 is
// implemented via a LangGraph checkpointer (thread_id-scoped state) instead
// of this hand-rolled port — the checkpointer already handles saving and
// restoring message history, so this interface is NOT wired into any use
// case. Kept as a placeholder in case a business-level conversation log
// (separate from the checkpointer's internal state) is needed later.
export interface ConversationRepositoryPort {
  getOrCreateThread(threadId: string, customerId?: string): Promise<{ threadId: string }>;
  appendMessage(threadId: string, role: 'user' | 'assistant', content: string): Promise<void>;
}
