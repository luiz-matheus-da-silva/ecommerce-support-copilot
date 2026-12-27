import type { AIMessage, BaseMessage } from '@langchain/core/messages';
import type { StructuredToolInterface } from '@langchain/core/tools';
import type { z } from 'zod/v3';
import type { LLMPort, LLMResult } from '../../application/features/chat/ports/LLMPort.ts';
import type { ToolCallingPort } from '../../application/features/chat/ports/ToolCallingPort.ts';

// Uses `secondary` whenever `primary` fails, for any reason (quota used up,
// provider down, bad key). The primary is tried again on the next call, so it
// takes over by itself once it is back.
export class FallbackToolCallingAdapter implements ToolCallingPort, LLMPort {
  private readonly primary: ToolCallingPort & LLMPort;
  private readonly secondary: ToolCallingPort & LLMPort;

  constructor(primary: ToolCallingPort & LLMPort, secondary: ToolCallingPort & LLMPort) {
    this.primary = primary;
    this.secondary = secondary;
  }

  async invokeWithTools(
    systemPrompt: string,
    messages: BaseMessage[],
    tools: StructuredToolInterface[],
  ): Promise<AIMessage> {
    try {
      return await this.primary.invokeWithTools(systemPrompt, messages, tools);
    } catch (error) {
      const reason = error instanceof Error ? error.message.split('\n')[0] : String(error);
      console.warn(`⚠️  Primary model failed, using the local one: ${reason}`);
      return this.secondary.invokeWithTools(systemPrompt, messages, tools);
    }
  }

  async generateStructured<T>(systemPrompt: string, userPrompt: string, schema: z.ZodSchema<T>): Promise<LLMResult<T>> {
    const result = await this.primary.generateStructured(systemPrompt, userPrompt, schema);
    if (result.success) return result;

    console.warn('⚠️  Primary model failed, using the local one for structured output');
    return this.secondary.generateStructured(systemPrompt, userPrompt, schema);
  }
}
