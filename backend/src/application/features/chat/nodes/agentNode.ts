import { AIMessage, type BaseMessage } from '@langchain/core/messages';
import type { StructuredToolInterface } from '@langchain/core/tools';

import { recentMessages } from './recentMessages.ts';
import { getFallbackReply } from '../prompts/v1/agent.ts';
import type { ToolCallingPort } from '../ports/ToolCallingPort.ts';
import type { ChatState } from '../state.ts';

// Upper bound of agent -> tools round trips for ONE customer message, so a
// model that keeps asking for tools can't loop forever.
export const MAX_TOOL_ROUNDS = 4;

function toolRoundsSinceLastQuestion(messages: BaseMessage[]): number {
  const lastQuestion = messages.findLastIndex((message) => message.getType() === 'human');
  return messages.slice(lastQuestion + 1).filter((message) => message.getType() === 'tool').length;
}

// The decision node: the LLM either asks for tools or writes the final reply.
export function createAgentNode(
  llm: ToolCallingPort,
  tools: StructuredToolInterface[],
  getPrompt: (locale?: string) => string,
) {
  return async (state: ChatState): Promise<Partial<ChatState>> => {
    console.log('🤖 Agent thinking...');

    try {
      const response = await llm.invokeWithTools(getPrompt(state.locale), recentMessages(state.messages), tools);

      // Replace the whole message, never just stop the graph: a saved
      // tool_calls message with no tool result would break every later turn
      // of this conversation.
      if (response.tool_calls?.length && toolRoundsSinceLastQuestion(state.messages) >= MAX_TOOL_ROUNDS) {
        console.log('⚠️  Tool round limit reached');
        return { messages: [new AIMessage(getFallbackReply(state.locale))] };
      }

      return { messages: [response] };
    } catch (error) {
      console.error('❌ Error in the agent node:', error);
      return { messages: [new AIMessage(getFallbackReply(state.locale))] };
    }
  };
}
