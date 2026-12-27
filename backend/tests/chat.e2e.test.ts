import { randomUUID } from 'node:crypto';
import { describe, it, before } from 'node:test';
import assert from 'node:assert/strict';
import type { BaseMessage, ToolMessage } from '@langchain/core/messages';
import { Money } from '../src/domain/value-objects/Money.ts';
import { buildApp } from '../src/main/container.ts';
import { prisma } from '../src/infrastructure/persistence/prisma/client.ts';
import { checkpointer, setupCheckpointer } from '../src/infrastructure/persistence/langgraph/checkpointer.ts';

// A real end-to-end test: starts the real Fastify server, uses the real
// Postgres database (populated by the seed), and makes a real call to the
// LLM via OpenRouter. Requires DATABASE_URL and OPENROUTER_API_KEY to be set
// and `npm run db:seed` to have run already. No mocks on purpose — see
// README, "Tests" section.
describe('Chat - tool calling and memory (E2E)', async () => {
  const app = buildApp();
  let existingOrderNumber = '';
  const statusQuestion = () => `What is the status of order ${existingOrderNumber}?`;

  before(async () => {
    await setupCheckpointer();
    const anyOrder = await prisma.order.findFirst();
    assert.ok(anyOrder, 'Run `npm run db:seed` before running the E2E tests');
    existingOrderNumber = anyOrder!.number;
  });

  it('returns the status of an existing order', async () => {
    const sessionId = randomUUID();
    const response = await app.inject({
      method: 'POST',
      url: '/chat',
      payload: { question: statusQuestion(), sessionId },
    });

    assert.equal(response.statusCode, 200);
    assert.deepEqual([...new Set(await toolsUsed(sessionId))], ['get_order_status']);
  });

  it('replies politely when the order does not exist', async () => {
    const sessionId = randomUUID();
    const response = await app.inject({
      method: 'POST',
      url: '/chat',
      payload: { question: `What is the status of order ORD-999999?`, sessionId },
    });

    assert.equal(response.statusCode, 200);
    assert.deepEqual([...new Set(await toolsUsed(sessionId))], ['get_order_status']);
  });

  // Spec 02 (persistent conversation memory) test plan.
  it('remembers the order number from an earlier message in the same session', async () => {
    const sessionId = randomUUID();

    const first = await app.inject({
      method: 'POST',
      url: '/chat',
      payload: { question: statusQuestion(), sessionId },
    });
    assert.equal(first.statusCode, 200);

    // Follow-up that does NOT say the number — only works if the graph
    // actually restored the first message from the checkpointer.
    const second = await app.inject({
      method: 'POST',
      url: '/chat',
      payload: { question: 'Can you repeat the order number we are talking about?', sessionId },
    });

    assert.equal(second.statusCode, 200);
    const body = JSON.parse(second.body);
    assert.ok(body.reply.length > 0);
    // Without the earlier turn there is no number it could give.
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
      payload: { question: statusQuestion(), sessionId: sessionA },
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

  // Spec 03 (tool calling). A non-empty reply proves nothing here (the model
  // could invent one), so these read the saved conversation to see which
  // tools actually ran and succeeded.
  async function toolsUsed(sessionId: string): Promise<string[]> {
    const saved = await checkpointer.getTuple({ configurable: { thread_id: sessionId } });
    const messages = (saved?.checkpoint.channel_values.messages ?? []) as BaseMessage[];
    return messages
      .filter((message): message is ToolMessage => message.getType() === 'tool')
      .filter((message) => message.status !== 'error')
      .map((message) => message.name!);
  }

  async function ask(question: string, sessionId: string) {
    const response = await app.inject({ method: 'POST', url: '/chat', payload: { question, sessionId } });
    assert.equal(response.statusCode, 200);
  }

  // Spec 04 (catalog RAG).
  it('answers a natural-language catalog question with the right product', async () => {
    const sessionId = randomUUID();

    const response = await app.inject({
      method: 'POST',
      url: '/chat',
      payload: { question: 'I need a keyboard with mechanical switches, do you sell one?', sessionId },
    });

    assert.deepEqual([...new Set(await toolsUsed(sessionId))], ['search_products']);
    assert.match(JSON.parse(response.body).reply, /Teclado Mec[aâ]nico|mechanical keyboard/i);
  });

  // Spec 05 (multi-agent).
  async function domainOf(sessionId: string): Promise<unknown> {
    const saved = await checkpointer.getTuple({ configurable: { thread_id: sessionId } });
    return saved?.checkpoint.channel_values.domain;
  }

  it('routes two questions of one session to different subgraphs', async () => {
    const sessionId = randomUUID();

    await ask(statusQuestion(), sessionId);
    assert.equal(await domainOf(sessionId), 'orders');

    await ask('Do you sell mechanical keyboards?', sessionId);
    assert.equal(await domainOf(sessionId), 'catalog');
  });

  it('records a return request for a delivered order', async () => {
    const order = await prisma.order.findFirst({
      where: { status: 'delivered', returnRequest: null },
    });
    assert.ok(order, 'No delivered order without a return request: run `npm run db:seed`');
    const sessionId = randomUUID();

    try {
      await ask(`I want to return order ${order.number}, it arrived broken.`, sessionId);

      assert.equal(await domainOf(sessionId), 'returns');
      const request = await prisma.returnRequest.findUniqueOrThrow({ where: { orderId: order.id } });
      assert.equal(request.status, 'pending');
      // The human review was opened after the turn, and is waiting.
      const review = await checkpointer.getTuple({ configurable: { thread_id: `return-review-${request.id}` } });
      assert.ok(review?.pendingWrites?.some(([, channel]) => channel === '__interrupt__'));
    } finally {
      const request = await prisma.returnRequest.findUnique({ where: { orderId: order.id } });
      if (request) await checkpointer.deleteThread(`return-review-${request.id}`);
      await prisma.returnRequest.deleteMany({ where: { orderId: order.id } });
    }
  });

  // Spec 08 (payments and deliveries).
  it('answers about delivery and payment from the stored data', async () => {
    const delivery = await prisma.delivery.findFirstOrThrow({
      where: { status: 'in_transit' },
      include: { order: { include: { payment: true } } },
    });
    const sessionId = randomUUID();
    const replyTo = async (question: string) => {
      const response = await app.inject({ method: 'POST', url: '/chat', payload: { question, sessionId } });
      return (response.json() as { reply: string }).reply;
    };

    const whereIsIt = await replyTo(`Where is the package of order ${delivery.order.number}? Give me the tracking code.`);
    assert.ok(whereIsIt.includes(delivery.trackingCode), `no tracking code in: ${whereIsIt}`);

    // Regression: "carrier" was once translated as a phone charger.
    const inPortuguese = await replyTo('Quem está fazendo a entrega do meu pedido?');
    assert.doesNotMatch(inPortuguese, /carregador/i);

    const howPaid = await replyTo('How did I pay for it?');
    const method = { pix: /pix/i, credit_card: /credit|card/i, boleto: /boleto|bank slip/i }[
      delivery.order.payment!.method as 'pix' | 'credit_card' | 'boleto'
    ];
    assert.match(howPaid, method);
  });

  // Regression: asked about a second order, the model once repeated the first
  // one's items and total without looking anything up.
  it('never answers about one order with the data of another', async () => {
    const [first, second] = await prisma.order.findMany({ orderBy: { number: 'desc' }, take: 2 });
    const sessionId = randomUUID();

    for (const order of [first!, second!]) {
      const response = await app.inject({ method: 'POST', url: '/chat', payload: { question: order.number, sessionId } });
      const { reply } = response.json() as { reply: string };
      const total = Money.fromCents(order.totalCents).format().replace(/^R\$\s*/, '');
      assert.ok(reply.includes(total), `${order.number} costs ${total}, got: ${reply}`);
    }
  });

  it('calls a different tool per question in one conversation', async () => {
    const sessionId = randomUUID();

    await ask(statusQuestion(), sessionId);
    assert.deepEqual([...new Set(await toolsUsed(sessionId))], ['get_order_status']);

    await ask('Do you have bluetooth headphones?', sessionId);
    assert.ok(
      (await toolsUsed(sessionId)).includes('search_products'),
      `expected search_products, got: ${await toolsUsed(sessionId)}`,
    );
  });
});
