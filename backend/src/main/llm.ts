import { config } from './config.ts';
import { OpenRouterLLMAdapter } from '../infrastructure/ai/OpenRouterLLMAdapter.ts';
import { OllamaLLMAdapter } from '../infrastructure/ai/OllamaLLMAdapter.ts';
import { FallbackToolCallingAdapter } from '../infrastructure/ai/FallbackToolCallingAdapter.ts';
import type { ToolCallingPort } from '../application/features/chat/ports/ToolCallingPort.ts';

// OpenRouter first, the local model when it is out. `OLLAMA_MODEL=` (empty)
// turns the fallback off.
export function createLLM(): ToolCallingPort {
  const openRouter = new OpenRouterLLMAdapter(config.llm);
  return config.ollama.model
    ? new FallbackToolCallingAdapter(openRouter, new OllamaLLMAdapter(config.ollama))
    : openRouter;
}
