import { describe, it, expect, vi } from 'vitest';
import { randomUUID } from 'node:crypto';
import { createServer } from '../../src/presentation/http/server.ts';

const KEY = 'a-staff-key-for-tests';

function server(options: { staffApiKey?: string; rateLimitPerMinute?: number } = {}) {
  const execute = vi.fn().mockResolvedValue({ reply: 'ok' });
  const decide = vi.fn().mockResolvedValue('decided');
  const app = createServer(
    {
      sendChatMessage: { execute } as never,
      returnReviews: { decide, listPending: vi.fn().mockResolvedValue([]) } as never,
      complaintReviews: { decide, listPending: vi.fn().mockResolvedValue([]) } as never,
      listProducts: {} as never,
      listCustomers: {} as never,
      listOrders: {} as never,
      listReturns: {} as never,
      listComplaints: {} as never,
    },
    { corsOrigins: ['http://localhost:5173'], rateLimitPerMinute: 30, staffApiKey: KEY, ...options },
  );
  const chat = (payload: object) =>
    app.inject({ method: 'POST', url: '/chat', payload: { sessionId: randomUUID(), question: 'hello', ...payload } });
  const decision = (authorization?: string) =>
    app.inject({
      method: 'POST',
      url: `/staff/returns/${randomUUID()}/decision`,
      headers: authorization ? { authorization } : {},
      payload: { decision: 'approved' },
    });
  return { app, execute, decide, chat, decision };
}

describe('staff endpoints', () => {
  it('keeps the complaint queue closed without the key', async () => {
    const response = await server().app.inject({ method: 'GET', url: '/staff/complaints' });

    expect(response.statusCode).toBe(401);
  });

  it.each([undefined, 'Bearer wrong', KEY])('refuses authorization %o', async (authorization) => {
    const { decision, decide } = server();

    expect((await decision(authorization)).statusCode).toBe(401);
    expect(decide).not.toHaveBeenCalled();
  });

  it('are closed when no key is configured', async () => {
    const { decision } = server({ staffApiKey: '' });

    expect((await decision('Bearer ')).statusCode).toBe(503);
  });

  it('accept the right key', async () => {
    const { decision } = server();

    expect((await decision(`Bearer ${KEY}`)).statusCode).toBe(200);
  });
});

describe('chat input limits', () => {
  it.each([
    ['a question over 1000 characters', { question: 'a'.repeat(1001) }],
    ['a question that is only invisible characters', { question: '\u200B\u200B\u200B\u200B' }],
    ['a session id that is not a UUID', { sessionId: 'return-review-123' }],
  ])('rejects %s', async (_label, payload) => {
    const { chat, execute } = server();

    expect((await chat(payload)).statusCode).toBe(400);
    expect(execute).not.toHaveBeenCalled();
  });

  it('strips hidden characters before the model sees the text', async () => {
    const { chat, execute } = server();

    await chat({ question: 'hel\u200Blo\u{E0041}' });

    expect(execute.mock.calls[0]![0]).toBe('hello');
  });

  it('limits how often one client can call the model', async () => {
    const { chat } = server({ rateLimitPerMinute: 2 });

    const codes = [];
    for (let i = 0; i < 3; i++) codes.push((await chat({})).statusCode);

    expect(codes).toEqual([200, 200, 429]);
  });

  it('only allows the configured origin', async () => {
    const { app } = server();

    const response = await app.inject({ method: 'GET', url: '/health', headers: { origin: 'https://evil.example' } });

    expect(response.headers['access-control-allow-origin']).toBeUndefined();
  });
});
