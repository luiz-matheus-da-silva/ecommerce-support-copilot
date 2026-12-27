import { describe, it, expect } from 'vitest';
import { maskEmail, maskEmailsInText } from '../../src/domain/value-objects/maskEmail.ts';
import { ListCustomersUseCase } from '../../src/application/features/customers/use-cases/ListCustomersUseCase.ts';
import { SendChatMessageUseCase } from '../../src/application/features/chat/use-cases/SendChatMessageUseCase.ts';

describe('email masking', () => {
  it.each([
    ['ana.souza@example.com', 'an***@example.com'],
    ['jo@example.com', 'j***@example.com'],
    ['a@example.com', '***@example.com'],
    ['not-an-email', '***'],
  ])('masks %s as %s', (email, masked) => {
    expect(maskEmail(email)).toBe(masked);
  });

  it('masks every email inside a sentence, keeping the punctuation', () => {
    expect(maskEmailsInText('Use joão_1@loja.com.br or ana@example.com.')).toBe(
      'Use jo***@loja.com.br or an***@example.com.',
    );
  });

  it('never lists a real email', async () => {
    const useCase = new ListCustomersUseCase({
      listPaginated: async () => ({
        items: [{ id: '1', name: 'Ana', email: 'ana.souza@example.com', createdAt: new Date(), orderCount: 0 }],
        nextCursor: null,
      }),
    });

    const page = await useCase.execute({});

    expect(page.items[0]!.email).toBe('an***@example.com');
  });

  it('never replies with a full email, whatever the model wrote', async () => {
    const useCase = new SendChatMessageUseCase({
      invoke: async () => ({
        messages: [{ text: 'Your email is ana.souza@example.com', getType: () => 'ai' }],
      }),
    });

    const { reply } = await useCase.execute('what is my email?', 'session');

    expect(reply).toBe('Your email is an***@example.com');
  });
});
