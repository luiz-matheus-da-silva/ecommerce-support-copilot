// Porta reservada para a FASE 2 do roadmap (memória persistente de conversa).
// Hoje (Fase 1) o chat é stateless — cada chamada ao grafo é isolada, igual ao
// projeto de agendamento médico original. Esta interface já existe para deixar
// claro ONDE a memória vai entrar, sem precisar redesenhar a arquitetura depois:
// um checkpointer do LangGraph (ex.: baseado em Postgres) viraria o adapter
// concreto desta porta em infrastructure/persistence/.
export interface ConversationRepositoryPort {
  getOrCreateThread(threadId: string, customerId?: string): Promise<{ threadId: string }>;
  appendMessage(threadId: string, role: 'user' | 'assistant', content: string): Promise<void>;
}
