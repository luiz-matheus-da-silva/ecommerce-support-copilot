import { AIMessage } from 'langchain';
import { getSystemPrompt, getUserPromptTemplate, MessageSchema } from '../prompts/v1/messageGenerator.ts';
import type { LLMPort } from '../../ports/LLMPort.ts';
import type { ChatState } from '../graph.ts';

// Nó de saída: converte o resultado técnico (sucesso/erro + dados do pedido) em
// linguagem humana. Mesma separação do projeto original — decidir o que aconteceu
// (nós anteriores) é diferente de comunicar isso (aqui).
export function createMessageGeneratorNode(llm: LLMPort) {
  return async (state: ChatState): Promise<Partial<ChatState>> => {
    console.log('💬 Gerando mensagem de resposta...');

    const scenario = state.intent === 'order_status'
      ? `order_status_${state.actionSuccess ? 'success' : 'error'}`
      : 'unknown';

    const details = {
      orderNumber: state.orderNumber,
      order: state.orderData,
      error: state.actionError ?? state.error,
    };

    try {
      const result = await llm.generateStructured(
        getSystemPrompt(),
        getUserPromptTemplate({ scenario, details }),
        MessageSchema,
      );

      const text = result.success && result.data
        ? result.data.message
        : 'Desculpe, tive um problema para responder agora. Pode tentar de novo?';

      return { messages: [...state.messages, new AIMessage(text)] };
    } catch (error) {
      console.error('❌ Erro no nó messageGenerator:', error);
      return {
        messages: [...state.messages, new AIMessage('Ocorreu um erro ao processar sua mensagem.')],
      };
    }
  };
}
