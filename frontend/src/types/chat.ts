export type ChatRole = 'user' | 'assistant';

export type ChatMessage = {
  id: string;
  role: ChatRole;
  content: string;
  createdAt: string; // ISO — used for the timestamp under each bubble
};

export type SendMessageResponse = {
  reply: string;
};
