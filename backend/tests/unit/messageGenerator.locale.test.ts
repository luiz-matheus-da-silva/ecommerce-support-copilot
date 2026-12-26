import { describe, it, expect } from 'vitest';
import { getUserPromptTemplate } from '../../src/application/features/chat/prompts/v1/messageGenerator.ts';

function instructions(locale?: string): string {
  const prompt = JSON.parse(
    getUserPromptTemplate({ scenario: 'order_status_success', details: {}, locale }),
  );
  return prompt.instructions.join(' ');
}

describe('messageGenerator locale instruction', () => {
  it('asks for Brazilian Portuguese when locale is pt-BR', () => {
    expect(instructions('pt-BR')).toContain('Brazilian Portuguese');
  });

  it('asks for Spanish when locale is es', () => {
    expect(instructions('es')).toContain('Spanish');
  });

  it('asks for English when locale is en-US', () => {
    expect(instructions('en-US')).toContain('English');
  });

  it('defaults to English when no locale is given (e.g. an older frontend build)', () => {
    expect(instructions(undefined)).toContain('English');
  });

  it('defaults to English for an unrecognized locale instead of crashing', () => {
    expect(instructions('fr-FR')).toContain('English');
  });
});
