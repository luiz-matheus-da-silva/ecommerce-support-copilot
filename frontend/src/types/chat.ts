export type ChatRole = 'user' | 'assistant';

export type ChatMessage = {
  id: string;
  role: ChatRole;
  content: string;
  createdAt: string; // ISO — usado para o timestamp sob cada balão
};

export type SendMessageResponse = {
  reply: string;
};
