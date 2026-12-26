import { getSystemPrompt, getUserPromptTemplate, IntentSchema } from '../prompts/v1/identifyIntent.ts';
import type { LLMPort } from '../../ports/LLMPort.ts';
import type { ChatState } from '../graph.ts';

// Nó de entrada: transforma a mensagem livre do cliente em dados estruturados
// (intent + orderNumber). Depende só de LLMPort — não sabe se por trás tem
// OpenRouter, Anthropic ou um mock de teste.
export function createIdentifyIntentNode(llm: LLMPort) {
  return async (state: ChatState): Promise<Partial<ChatState>> => {
    console.log('🔍 Identificando intenção...');
    const input = state.messages.at(-1)!.text;

    try {
      const result = await llm.generateStructured(
        getSystemPrompt(),
        getUserPromptTemplate(input),
        IntentSchema,
      );

      if (!result.success || !result.data) {
        console.log(`⚠️  Falha ao identificar intenção: ${result.error}`);
        return { intent: 'unknown', error: result.error };
      }

      console.log(`✅ Intenção identificada: ${result.data.intent}`);
      return { ...result.data };
    } catch (error) {
      console.error('❌ Erro no nó identifyIntent:', error);
      return {
        intent: 'unknown',
        error: error instanceof Error ? error.message : 'Falha ao identificar intenção',
      };
    }
  };
}
