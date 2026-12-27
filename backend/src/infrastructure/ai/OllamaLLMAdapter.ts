import { ChatOllama } from '@langchain/ollama';
import { HumanMessage, SystemMessage, type AIMessage, type BaseMessage } from '@langchain/core/messages';
import type { StructuredToolInterface } from '@langchain/core/tools';
import type { z } from 'zod/v3';
import type { LLMPort, LLMResult } from '../../application/features/chat/ports/LLMPort.ts';
import type { ToolCallingPort } from '../../application/features/chat/ports/ToolCallingPort.ts';

export type OllamaConfig = {
  baseUrl: string;
  model: string;
  temperature: number;
  numCtx: number;
};

// A model running on this machine: no quota, and nothing leaves it.
export class OllamaLLMAdapter implements ToolCallingPort, LLMPort {
  private readonly client: ChatOllama;

  constructor(config: OllamaConfig) {
    this.client = new ChatOllama({
      baseUrl: config.baseUrl,
      model: config.model,
      temperature: config.temperature,
      // Ollama's default is 4k on GPUs under 24 GB: too small for a
      // conversation that carries tool results.
      numCtx: config.numCtx,
      // Reasoning would multiply the response time on a laptop GPU.
      think: false,
      numPredict: 1_000,
    });
  }

  async invokeWithTools(
    systemPrompt: string,
    messages: BaseMessage[],
    tools: StructuredToolInterface[],
  ): Promise<AIMessage> {
    const model = tools.length ? this.client.bindTools(tools) : this.client;
    return model.invoke([new SystemMessage(systemPrompt), ...messages]);
  }

  async generateStructured<T>(systemPrompt: string, userPrompt: string, schema: z.ZodSchema<T>): Promise<LLMResult<T>> {
    try {
      // Ollama constrains the output to the schema while generating it.
      const model = this.client.withStructuredOutput(schema, { method: 'jsonSchema' });
      const data = await model.invoke([new SystemMessage(systemPrompt), new HumanMessage(userPrompt)]);

      return { success: true, data: schema.parse(data) };
    } catch (error) {
      console.error('Error OllamaLLMAdapter', error);
      return { success: false, error: error instanceof Error ? error.message : String(error) };
    }
  }
}
