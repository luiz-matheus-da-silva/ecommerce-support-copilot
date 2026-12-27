import { randomUUID } from 'node:crypto';
import { describe, it, after } from 'node:test';
import assert from 'node:assert/strict';

// Spec 09: real database, checkpointer, HTTP routes and triage model.
// Set before the app's config is read, hence the dynamic imports.
process.env.STAFF_API_KEY = `test-${randomUUID()}`;
const { buildApp } = await import('../src/main/container.ts');
const { createLLM } = await import('../src/main/llm.ts');
const { prisma } = await import('../src/infrastructure/persistence/prisma/client.ts');
const { checkpointer, setupCheckpointer } = await import('../src/infrastructure/persistence/langgraph/checkpointer.ts');
const { TriageSchema } = await import('../src/application/features/chat/nodes/triageNode.ts');
const { getTriagePrompt } = await import('../src/application/features/chat/prompts/v1/triage.ts');

describe('Serious complaints (E2E)', () => {
  const app = buildApp();
  const llm = createLLM();
  const sessions: string[] = [];
  const headers = { authorization: `Bearer ${process.env.STAFF_API_KEY}` };

  after(async () => {
    const created = await prisma.complaint.findMany({ where: { sessionId: { in: sessions } } });
    for (const { id } of created) await checkpointer.deleteThread(`complaint-review-${id}`);
    await prisma.complaint.deleteMany({ where: { sessionId: { in: sessions } } });
    await prisma.$disconnect();
  });

  // Wording the code rules don't know, and messages that only look alarming.
  const cases: [message: string, category: string][] = [
    ['The blender started smoking and melted my countertop', 'safety'],
    ['Vou acionar a justiça se isso não for resolvido', 'legal'],
    ['There is a payment to your store on my card that I never made', 'fraud'],
    ['Meu produto chegou quebrado e quero devolver', 'none'],
    ['My order is late and I am really annoyed', 'none'],
    ['Do you sell smoke detectors?', 'none'],
  ];

  for (const [message, category] of cases) {
    it(`triages "${message}" as ${category}`, async () => {
      const result = await llm.generateStructured(getTriagePrompt(), JSON.stringify({ message }), TriageSchema);
      assert.equal(result.data?.category, category);
    });
  }

  it('registers a complaint, waits for a person and records the decision', async () => {
    await setupCheckpointer();
    const sessionId = randomUUID();
    sessions.push(sessionId);

    const chat = await app.inject({
      method: 'POST',
      url: '/chat',
      payload: { question: 'O carregador pegou fogo aqui em casa', sessionId, locale: 'pt-BR' },
    });
    assert.match((chat.json() as { reply: string }).reply, /pessoa da nossa equipe/);

    const listed = await app.inject({ method: 'GET', url: '/staff/complaints', headers });
    const complaint = listed.json().items.find((item: { sessionId: string }) => item.sessionId === sessionId);
    assert.equal(complaint?.category, 'safety');
    const review = await checkpointer.getTuple({ configurable: { thread_id: `complaint-review-${complaint.id}` } });
    assert.ok(review?.pendingWrites?.some(([, channel]) => channel === '__interrupt__'));

    const decide = () =>
      app.inject({
        method: 'POST',
        url: `/staff/complaints/${complaint.id}/decision`,
        headers,
        payload: { decision: 'accepted' },
      });
    assert.equal((await decide()).statusCode, 200);
    assert.equal((await decide()).statusCode, 409);
    assert.equal((await prisma.complaint.findUniqueOrThrow({ where: { id: complaint.id } })).status, 'accepted');
  });
});
