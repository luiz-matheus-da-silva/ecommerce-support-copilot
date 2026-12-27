import { ChatOpenAI } from '@langchain/openai';
import { z } from 'zod/v3';
import { HumanMessage, SystemMessage } from 'langchain';
import type { AIMessage, BaseMessage } from '@langchain/core/messages';
import type { StructuredToolInterface } from '@langchain/core/tools';
import type { ToolCallingPort } from '../../application/features/chat/ports/ToolCallingPort.ts';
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
export class OpenRouterLLMAdapter implements LLMPort, ToolCallingPort {
  private readonly config: OpenRouterConfig;
  private readonly llmClient: ChatOpenAI;
  private readonly toolClient: ChatOpenAI;

  constructor(config: OpenRouterConfig) {
    this.config = config;
    this.llmClient = this.createClient(config.provider);
    // OpenRouter treats `tools` as a soft preference by default and silently
    // drops it on a provider that can't honor it. This makes it mandatory.
    this.toolClient = this.createClient({ ...config.provider, require_parameters: true });
  }

  private createClient(provider: Record<string, unknown>): ChatOpenAI {
    return new ChatOpenAI({
      apiKey: this.config.apiKey,
      modelName: this.config.models.at(0),
      temperature: this.config.temperature,
      // The client's default (6 retries with backoff) would keep a customer
      // waiting before the local fallback gets a chance.
      maxRetries: 1,
      maxTokens: 1_000,
      timeout: 30_000,
      configuration: {
        baseURL: 'https://openrouter.ai/api/v1',
        defaultHeaders: {
          'HTTP-Referer': this.config.httpReferer,
          'X-Title': this.config.xTitle,
        },
      },
      modelKwargs: {
        models: this.config.models,
        provider,
      },
    });
  }

  async invokeWithTools(
    systemPrompt: string,
    messages: BaseMessage[],
    tools: StructuredToolInterface[],
  ): Promise<AIMessage> {
    // With no tools there is nothing to require from the provider.
    const model = tools.length ? this.toolClient.bindTools(tools) : this.llmClient;
    return model.invoke([new SystemMessage(systemPrompt), ...messages]);
  }

  async generateStructured<T>(
    systemPrompt: string,
    userPrompt: string,
    schema: z.ZodSchema<T>,
  ): Promise<LLMResult<T>> {
    try {
      // A forced tool call rather than `response_format`: it is what the free
      // models support, and `toolClient` requires a provider that honors it.
      const model = this.toolClient.withStructuredOutput(schema, { method: 'functionCalling' });
      const data = await model.invoke([new SystemMessage(systemPrompt), new HumanMessage(userPrompt)]);

      return { success: true, data: schema.parse(data) };
    } catch (error) {
      console.error('Error OpenRouterLLMAdapter', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }
}
