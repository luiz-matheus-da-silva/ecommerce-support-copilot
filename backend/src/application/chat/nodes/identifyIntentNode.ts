import { getSystemPrompt, getUserPromptTemplate, IntentSchema } from '../prompts/v1/identifyIntent.ts';
import type { LLMPort } from '../../ports/LLMPort.ts';
import type { ChatState } from '../graph.ts';

// Entry node: turns the customer's free-form message into structured data
// (intent + orderNumber). Depends only on LLMPort — it doesn't know whether
// OpenRouter, Anthropic, or a test mock is behind it.
export function createIdentifyIntentNode(llm: LLMPort) {
  return async (state: ChatState): Promise<Partial<ChatState>> => {
    console.log('🔍 Identifying intent...');
    const input = state.messages.at(-1)!.text;

    try {
      const result = await llm.generateStructured(
        getSystemPrompt(),
        getUserPromptTemplate(input),
        IntentSchema,
      );

      if (!result.success || !result.data) {
        console.log(`⚠️  Failed to identify intent: ${result.error}`);
        return { intent: 'unknown', error: result.error };
      }

      console.log(`✅ Intent identified: ${result.data.intent}`);
      return { ...result.data };
    } catch (error) {
      console.error('❌ Error in the identifyIntent node:', error);
      return {
        intent: 'unknown',
        error: error instanceof Error ? error.message : 'Failed to identify intent',
      };
    }
  };
}
