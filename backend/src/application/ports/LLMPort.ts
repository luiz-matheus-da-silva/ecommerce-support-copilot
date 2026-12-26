import type { z } from 'zod/v3';

export type LLMResult<T> = {
  success: boolean;
  data?: T;
  error?: string;
};

// Port (interface) that the application layer defines and infrastructure
// implements (Dependency Inversion Principle). The graph's nodes depend ONLY
// on this interface — swapping OpenRouter for another provider (Anthropic
// directly, Bedrock, local Ollama) means creating a new adapter in
// infrastructure/ai/, without touching application/.
export interface LLMPort {
  generateStructured<T>(
    systemPrompt: string,
    userPrompt: string,
    schema: z.ZodSchema<T>,
  ): Promise<LLMResult<T>>;
}
