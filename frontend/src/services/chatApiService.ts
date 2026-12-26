import type { SendMessageResponse } from '../types/chat.ts';
import { i18n } from '../i18n/index.ts';

// Interface (port) + concrete implementation, same DIP principle as the
// backend: the store/composable depends on ChatApiPort, not on `fetch`
// scattered across the code. Swapping for WebSocket/SSE later just means
// creating another class that implements this interface, without touching
// whoever consumes it.
export interface ChatApiPort {
  sendMessage(question: string, sessionId: string, locale: string): Promise<SendMessageResponse>;
}

export class HttpChatApiService implements ChatApiPort {
  async sendMessage(question: string, sessionId: string, locale: string): Promise<SendMessageResponse> {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question, sessionId, locale }),
    });

    if (!response.ok) {
      throw new Error(i18n.global.t('errors.sendMessage'));
    }

    return response.json();
  }
}
