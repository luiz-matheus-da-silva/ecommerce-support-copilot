import type { SendMessageResponse } from '../types/chat.ts';

// Interface (porta) + implementação concreta, mesmo princípio DIP do backend:
// a store/composable depende de ChatApiPort, não de "fetch" espalhado pelo código.
// Trocar por WebSocket/SSE no futuro = criar outra classe que implementa esta
// interface, sem mexer em quem a consome.
export interface ChatApiPort {
  sendMessage(question: string): Promise<SendMessageResponse>;
}

export class HttpChatApiService implements ChatApiPort {
  async sendMessage(question: string): Promise<SendMessageResponse> {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question }),
    });

    if (!response.ok) {
      throw new Error('Não foi possível enviar a mensagem. Tente novamente.');
    }

    return response.json();
  }
}
