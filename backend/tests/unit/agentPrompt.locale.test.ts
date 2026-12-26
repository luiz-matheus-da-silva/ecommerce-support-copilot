import { describe, it, expect } from 'vitest';
import { getFallbackReply, getSystemPrompt } from '../../src/application/features/chat/prompts/v1/agent.ts';

describe('agent prompt language instruction', () => {
  it("puts the customer's own language ahead of the UI locale", () => {
    expect(getSystemPrompt('orders', 'en-US')).toContain("language of the customer's LAST message");
  });

  it('translates the fallback reply by locale, defaulting to English', () => {
    expect(getFallbackReply('pt-BR')).toContain('Desculpe');
    expect(getFallbackReply('es')).toContain('Lo siento');
    expect(getFallbackReply('fr-FR')).toContain('Sorry');
  });

  it.each([
    ['pt-BR', 'Brazilian Portuguese'],
    ['es', 'Spanish'],
    ['en-US', 'English'],
    [undefined, 'English'],
    ['fr-FR', 'English'],
  ])('locale %s falls back to %s', (locale, language) => {
    expect(getSystemPrompt('orders', locale)).toContain(`if there is none, use ${language}`);
  });
});
