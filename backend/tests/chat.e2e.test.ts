import { describe, it, before } from 'node:test';
import assert from 'node:assert/strict';
import { buildApp } from '../src/main/container.ts';
import { prisma } from '../src/infrastructure/persistence/prisma/client.ts';

// Teste de ponta a ponta de verdade: sobe o servidor Fastify real, usa o banco
// Postgres real (populado pelo seed) e faz chamada real à LLM via OpenRouter.
// Exige DATABASE_URL e OPENROUTER_API_KEY configuradas e `npm run db:seed`
// já executado. Sem mocks de propósito — ver README, seção "Testes".
describe('Chat - Consulta de status de pedido (E2E)', async () => {
  const app = buildApp();
  let existingOrderNumber = '';

  before(async () => {
    const anyOrder = await prisma.order.findFirst();
    assert.ok(anyOrder, 'Rode `npm run db:seed` antes de rodar os testes E2E');
    existingOrderNumber = anyOrder!.number;
  });

  it('retorna o status de um pedido existente', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/chat',
      payload: { question: `Qual o status do pedido ${existingOrderNumber}?` },
    });

    assert.equal(response.statusCode, 200);
    const body = JSON.parse(response.body);
    assert.ok(body.reply.length > 0);
  });

  it('responde educadamente quando o pedido não existe', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/chat',
      payload: { question: 'Qual o status do pedido ORD-999999?' },
    });

    assert.equal(response.statusCode, 200);
    const body = JSON.parse(response.body);
    assert.ok(body.reply.length > 0);
  });
});
