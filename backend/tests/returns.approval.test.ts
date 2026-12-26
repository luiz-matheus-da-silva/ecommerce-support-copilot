import { randomUUID } from 'node:crypto';
import { describe, it, after } from 'node:test';
import assert from 'node:assert/strict';

// Spec 06: real database, real checkpointer and real HTTP routes, no LLM.
// Set before the app's config is read, hence the dynamic imports.
process.env.STAFF_API_KEY = `test-${randomUUID()}`;
const { buildApp } = await import('../src/main/container.ts');
const { prisma } = await import('../src/infrastructure/persistence/prisma/client.ts');
const { checkpointer, setupCheckpointer } = await import('../src/infrastructure/persistence/langgraph/checkpointer.ts');

describe('Return approval by a person', () => {
  const app = buildApp();
  const created: string[] = [];
  const headers = { authorization: `Bearer ${process.env.STAFF_API_KEY}` };

  after(async () => {
    await prisma.returnRequest.deleteMany({ where: { id: { in: created } } });
    for (const id of created) await checkpointer.deleteThread(`return-review-${id}`);
    await prisma.$disconnect();
  });

  async function pendingRequest() {
    await setupCheckpointer();
    const order = await prisma.order.findFirstOrThrow({ where: { status: 'delivered', returnRequest: null } });
    const request = await prisma.returnRequest.create({ data: { orderId: order.id, reason: 'arrived broken' } });
    created.push(request.id);
    return request.id;
  }

  const decide = (id: string, decision: string) =>
    app.inject({ method: 'POST', url: `/staff/returns/${id}/decision`, headers, payload: { decision } });

  const statusOf = async (id: string) => (await prisma.returnRequest.findUniqueOrThrow({ where: { id } })).status;

  for (const decision of ['approved', 'rejected']) {
    it(`records "${decision}" once, and only once`, async () => {
      const id = await pendingRequest();

      const listed = await app.inject({ method: 'GET', url: '/staff/returns', headers });
      assert.ok(listed.json().items.some((item: { id: string }) => item.id === id));

      assert.equal((await decide(id, decision)).statusCode, 200);
      assert.equal(await statusOf(id), decision);
      assert.equal((await decide(id, 'approved')).statusCode, 409);
      assert.equal(await statusOf(id), decision);
    });
  }

  it('ignores a decision without the staff key', async () => {
    const id = await pendingRequest();

    const response = await app.inject({
      method: 'POST',
      url: `/staff/returns/${id}/decision`,
      payload: { decision: 'approved' },
    });

    assert.equal(response.statusCode, 401);
    assert.equal(await statusOf(id), 'pending');
  });
});
