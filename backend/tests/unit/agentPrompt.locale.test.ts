import { describe, it, expect } from 'vitest';
import { isBareOrderNumber } from '../../src/application/features/chat/nodes/orderLookupNode.ts';
import { getFallbackReply, getSystemPrompt } from '../../src/application/features/chat/prompts/v1/agent.ts';

describe('agent prompt language instruction', () => {
  it("puts the customer's own language ahead of the UI locale", () => {
    expect(getSystemPrompt('orders', 'en-US')).toContain("language of the customer's LAST message");
  });

  it('uses the UI locale for a message that is only an order number', () => {
    expect(isBareOrderNumber('ORD-001835')).toBe(true);
    expect(isBareOrderNumber('ORD-002979 esther barros')).toBe(true);
    expect(isBareOrderNumber('where is ORD-001835 please')).toBe(false);
    expect(getSystemPrompt('orders', 'pt-BR', true)).toContain('Reply in Brazilian Portuguese.');
    expect(getSystemPrompt('orders', 'pt-BR', true)).not.toContain('LAST message');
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
