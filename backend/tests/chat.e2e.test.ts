import { randomUUID } from 'node:crypto';
import { describe, it, before } from 'node:test';
import assert from 'node:assert/strict';
import { buildApp } from '../src/main/container.ts';
import { prisma } from '../src/infrastructure/persistence/prisma/client.ts';
import { setupCheckpointer } from '../src/infrastructure/persistence/langgraph/checkpointer.ts';

// A real end-to-end test: starts the real Fastify server, uses the real
// Postgres database (populated by the seed), and makes a real call to the
// LLM via OpenRouter. Requires DATABASE_URL and OPENROUTER_API_KEY to be set
// and `npm run db:seed` to have run already. No mocks on purpose — see
// README, "Tests" section.
describe('Chat - Order status lookup (E2E)', async () => {
  const app = buildApp();
  let existingOrderNumber = '';

  before(async () => {
    await setupCheckpointer();
    const anyOrder = await prisma.order.findFirst();
    assert.ok(anyOrder, 'Run `npm run db:seed` before running the E2E tests');
    existingOrderNumber = anyOrder!.number;
  });

  it('returns the status of an existing order', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/chat',
      payload: { question: `What is the status of order ${existingOrderNumber}?`, sessionId: randomUUID() },
    });

    assert.equal(response.statusCode, 200);
    const body = JSON.parse(response.body);
    assert.ok(body.reply.length > 0);
  });

  it('replies politely when the order does not exist', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/chat',
      payload: { question: 'What is the status of order ORD-999999?', sessionId: randomUUID() },
    });

    assert.equal(response.statusCode, 200);
    const body = JSON.parse(response.body);
    assert.ok(body.reply.length > 0);
  });

  // Spec 02 (persistent conversation memory) test plan.
  it('remembers the order number from an earlier message in the same session', async () => {
    const sessionId = randomUUID();

    const first = await app.inject({
      method: 'POST',
      url: '/chat',
      payload: { question: `What is the status of order ${existingOrderNumber}?`, sessionId },
    });
    assert.equal(first.statusCode, 200);

    // Follow-up with NO order number of its own — only works if the graph
    // actually restored the first message from the checkpointer.
    const second = await app.inject({
      method: 'POST',
      url: '/chat',
      payload: { question: 'and when will it arrive?', sessionId },
    });

    assert.equal(second.statusCode, 200);
    const body = JSON.parse(second.body);
    assert.ok(body.reply.length > 0);
    // The reply should still be about the SAME order, not a generic
    // "give me your order number" (which is what happens when context was lost).
    assert.ok(
      body.reply.toLowerCase().includes(existingOrderNumber.toLowerCase()),
      `expected the follow-up reply to mention ${existingOrderNumber}, got: "${body.reply}"`,
    );
  });

  it('does not leak context between two different sessions', async () => {
    const sessionA = randomUUID();
    const sessionB = randomUUID();

    await app.inject({
      method: 'POST',
      url: '/chat',
      payload: { question: `What is the status of order ${existingOrderNumber}?`, sessionId: sessionA },
    });

    // Brand-new session, same follow-up — there is nothing to recall here.
    const response = await app.inject({
      method: 'POST',
      url: '/chat',
      payload: { question: 'and when will it arrive?', sessionId: sessionB },
    });

    assert.equal(response.statusCode, 200);
    const body = JSON.parse(response.body);
    assert.ok(body.reply.length > 0);
    assert.ok(
      !body.reply.toLowerCase().includes(existingOrderNumber.toLowerCase()),
      `session B should not know about ${existingOrderNumber} from session A, got: "${body.reply}"`,
    );
  });
});
