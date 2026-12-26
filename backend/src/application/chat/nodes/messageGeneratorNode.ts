import { AIMessage } from 'langchain';
import { getSystemPrompt, getUserPromptTemplate, MessageSchema } from '../prompts/v1/messageGenerator.ts';
import type { LLMPort } from '../../ports/LLMPort.ts';
import type { ChatState } from '../graph.ts';

// Output node: turns the technical result (success/error + order data) into
// human language. Same separation as the original project — deciding what
// happened (previous nodes) is different from communicating it (here).
export function createMessageGeneratorNode(llm: LLMPort) {
  return async (state: ChatState): Promise<Partial<ChatState>> => {
    console.log('💬 Generating reply message...');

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
        getUserPromptTemplate({ scenario, details, locale: state.locale }),
        MessageSchema,
      );

      const text = result.success && result.data
        ? result.data.message
        : "Sorry, I had trouble replying right now. Could you try again?";

      return { messages: [...state.messages, new AIMessage(text)] };
    } catch (error) {
      console.error('❌ Error in the messageGenerator node:', error);
      return {
        messages: [...state.messages, new AIMessage('There was an error processing your message.')],
      };
    }
  };
}
