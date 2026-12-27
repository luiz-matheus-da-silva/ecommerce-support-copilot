import { describe, it, expect, vi } from 'vitest';
import { AIMessage, HumanMessage } from '@langchain/core/messages';
import { z } from 'zod/v3';
import { FallbackToolCallingAdapter } from '../../src/infrastructure/ai/FallbackToolCallingAdapter.ts';

const messages = [new HumanMessage('hi')];
const answering = (text: string) => ({
  invokeWithTools: vi.fn().mockResolvedValue(new AIMessage(text)),
  generateStructured: vi.fn().mockResolvedValue({ success: true, data: text }),
});

describe('FallbackToolCallingAdapter', () => {
  it('does not touch the local model while the primary works', async () => {
    const primary = answering('remote');
    const secondary = answering('local');

    const reply = await new FallbackToolCallingAdapter(primary, secondary).invokeWithTools('s', messages, []);

    expect(reply.text).toBe('remote');
    expect(secondary.invokeWithTools).not.toHaveBeenCalled();
  });

  it('sends the same request to the local model when the primary fails', async () => {
    const primary = answering('remote');
    primary.invokeWithTools.mockRejectedValue(new Error('429 free-models-per-day'));
    const secondary = answering('local');

    const reply = await new FallbackToolCallingAdapter(primary, secondary).invokeWithTools('s', messages, []);

    expect(reply.text).toBe('local');
    expect(secondary.invokeWithTools).toHaveBeenCalledWith('s', messages, []);
  });

  it('asks the local model for structured output when the primary cannot give it', async () => {
    const primary = answering('remote');
    primary.generateStructured.mockResolvedValue({ success: false, error: 'quota' });

    const result = await new FallbackToolCallingAdapter(primary, answering('local')).generateStructured('s', 'u', z.string());

    expect(result).toEqual({ success: true, data: 'local' });
  });
});
