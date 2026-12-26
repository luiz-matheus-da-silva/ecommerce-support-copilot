import { defineStore } from 'pinia';
import type { ChatMessage } from '../types/chat.ts';
import { HttpChatApiService, type ChatApiPort } from '../services/chatApiService.ts';
import { getAppLocale, i18n } from '../i18n/index.ts';
import { getOrCreateSessionId } from '../utils/session.ts';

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
        // sessionId is the same for every message in this browser (Spec 02 —
        // it's what lets the backend remember earlier turns). The locale
        // travels on every call too, since the user can switch languages
        // mid-conversation.
        const { reply } = await chatApi.sendMessage(content, getOrCreateSessionId(), getAppLocale());
        this.messages.push(createMessage('assistant', reply));
      } catch (error) {
        this.errorMessage = error instanceof Error ? error.message : i18n.global.t('errors.unexpected');
      } finally {
        this.isLoading = false;
      }
    },
  },
});
