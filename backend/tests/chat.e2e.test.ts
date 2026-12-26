import { describe, it, before } from 'node:test';
import assert from 'node:assert/strict';
import { buildApp } from '../src/main/container.ts';
import { prisma } from '../src/infrastructure/persistence/prisma/client.ts';

// A real end-to-end test: starts the real Fastify server, uses the real
// Postgres database (populated by the seed), and makes a real call to the
// LLM via OpenRouter. Requires DATABASE_URL and OPENROUTER_API_KEY to be set
// and `npm run db:seed` to have run already. No mocks on purpose — see
// README, "Tests" section.
describe('Chat - Order status lookup (E2E)', async () => {
  const app = buildApp();
  let existingOrderNumber = '';

  before(async () => {
    const anyOrder = await prisma.order.findFirst();
    assert.ok(anyOrder, 'Run `npm run db:seed` before running the E2E tests');
    existingOrderNumber = anyOrder!.number;
  });

  it('returns the status of an existing order', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/chat',
      payload: { question: `What is the status of order ${existingOrderNumber}?` },
    });

    assert.equal(response.statusCode, 200);
    const body = JSON.parse(response.body);
    assert.ok(body.reply.length > 0);
  });

  it('replies politely when the order does not exist', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/chat',
      payload: { question: 'What is the status of order ORD-999999?' },
    });

    assert.equal(response.statusCode, 200);
    const body = JSON.parse(response.body);
    assert.ok(body.reply.length > 0);
  });
});
