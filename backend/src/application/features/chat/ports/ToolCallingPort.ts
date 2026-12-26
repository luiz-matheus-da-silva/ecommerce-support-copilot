import type { AIMessage, BaseMessage } from '@langchain/core/messages';
import type { StructuredToolInterface } from '@langchain/core/tools';

// Separate from LLMPort (ISP): here the model returns EITHER a final answer
// OR a list of tool calls to execute (`AIMessage.tool_calls`). The adapter
// only describes the tools to the model — running them is the graph's job, so
// the model never touches the database itself.
export interface ToolCallingPort {
  invokeWithTools(
    systemPrompt: string,
    messages: BaseMessage[],
    tools: StructuredToolInterface[],
  ): Promise<AIMessage>;
}
