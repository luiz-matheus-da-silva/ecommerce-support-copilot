import { ChatOpenAI } from '@langchain/openai';
import { z } from 'zod/v3';
import { createAgent, HumanMessage, providerStrategy, SystemMessage } from 'langchain';
import type { LLMPort, LLMResult } from '../../application/features/chat/ports/LLMPort.ts';

export type OpenRouterConfig = {
  apiKey: string;
  httpReferer: string;
  xTitle: string;
  models: string[];
  temperature: number;
  provider: { sort: { by: string; partition: string } };
};

// Concrete implementation of LLMPort using OpenRouter (an OpenAI-compatible
// API, giving access to many models behind a single integration). Based on
// the pattern from the original medical appointment project, with one fix:
// there, the `catch` block returned `success: true` by mistake — here
// `success` reflects what actually happened, so callers don't have to guess
// by inspecting `error`.
export class OpenRouterLLMAdapter implements LLMPort {
  private readonly config: OpenRouterConfig;
  private readonly llmClient: ChatOpenAI;

  constructor(config: OpenRouterConfig) {
    this.config = config;
    this.llmClient = new ChatOpenAI({
      apiKey: this.config.apiKey,
      modelName: this.config.models.at(0),
      temperature: this.config.temperature,
      configuration: {
        baseURL: 'https://openrouter.ai/api/v1',
        defaultHeaders: {
          'HTTP-Referer': this.config.httpReferer,
          'X-Title': this.config.xTitle,
        },
      },
      modelKwargs: {
        models: this.config.models,
        provider: this.config.provider,
      },
    });
  }

  async generateStructured<T>(
    systemPrompt: string,
    userPrompt: string,
    schema: z.ZodSchema<T>,
  ): Promise<LLMResult<T>> {
    try {
      const agent = createAgent({
        model: this.llmClient,
        tools: [],
        responseFormat: providerStrategy(schema),
      });

      const messages = [new SystemMessage(systemPrompt), new HumanMessage(userPrompt)];
      const data = await agent.invoke({ messages });

      return { success: true, data: data.structuredResponse as T };
    } catch (error) {
      console.error('Error OpenRouterLLMAdapter', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }
}
