import { defineStore } from 'pinia';
import type { ChatMessage } from '../types/chat.ts';
import { HttpChatApiService, type ChatApiPort } from '../services/chatApiService.ts';

const chatApi: ChatApiPort = new HttpChatApiService();

function createMessage(role: ChatMessage['role'], content: string): ChatMessage {
  return { id: crypto.randomUUID(), role, content, createdAt: new Date().toISOString() };
}

export const useChatStore = defineStore('chat', {
  state: () => ({
    messages: [] as ChatMessage[],
    isLoading: false,
    errorMessage: null as string | null,
  }),

  actions: {
    async send(content: string) {
      this.errorMessage = null;
      this.messages.push(createMessage('user', content));

      this.isLoading = true;
      try {
        const { reply } = await chatApi.sendMessage(content);
        this.messages.push(createMessage('assistant', reply));
      } catch (error) {
        this.errorMessage = error instanceof Error ? error.message : 'Erro inesperado';
      } finally {
        this.isLoading = false;
      }
    },
  },
});
