import type { z } from 'zod/v3';

export type LLMResult<T> = {
  success: boolean;
  data?: T;
  error?: string;
};

// Porta (interface) que a camada de aplicação define e a infraestrutura implementa
// (Dependency Inversion Principle). Os nós do grafo dependem SÓ desta interface —
// trocar OpenRouter por outro provedor (Anthropic direto, Bedrock, Ollama local)
// significa criar um novo adapter em infrastructure/ai/, sem tocar em application/.
export interface LLMPort {
  generateStructured<T>(
    systemPrompt: string,
    userPrompt: string,
    schema: z.ZodSchema<T>,
  ): Promise<LLMResult<T>>;
}
