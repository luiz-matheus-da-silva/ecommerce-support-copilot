import { describe, it, expect } from 'vitest';
import { MemorySaver } from '@langchain/langgraph';

import { ReturnReviewService } from '../../src/application/features/returns/ReturnReviewService.ts';
import type { ReturnRequestPort } from '../../src/application/features/returns/ports/ReturnRequestPort.ts';
import { requiresHumanApproval, type ReturnRequest } from '../../src/domain/entities/ReturnRequest.ts';

function setup() {
  const request: ReturnRequest = {
    id: 'r1',
    orderNumber: 'ORD-000123',
    orderTotalCents: 10_000,
    reason: 'broken',
    status: 'pending',
    createdAt: new Date(),
  };
  const returns: ReturnRequestPort = {
    findByOrderNumber: async () => request,
    findById: async (id) => (id === request.id ? { ...request } : null),
    listPending: async () => (request.status === 'pending' ? [request] : []),
    create: async () => request,
    decide: async (_id, decision) => {
      if (request.status !== 'pending') return false;
      request.status = decision;
      return true;
    },
  };
  const checkpointer = new MemorySaver();
  return { request, checkpointer, service: new ReturnReviewService(returns, checkpointer) };
}

describe('requiresHumanApproval', () => {
  it('asks for a person above the limit, and for everything when the limit is 0', () => {
    expect(requiresHumanApproval(1, 0)).toBe(true);
    expect(requiresHumanApproval(5000, 5000)).toBe(false);
    expect(requiresHumanApproval(5001, 5000)).toBe(true);
  });
});

describe('ReturnReviewService (interrupt / resume)', () => {
  it('pauses a pending request and changes nothing until a person decides', async () => {
    const { request, checkpointer, service } = setup();

    await service.openPendingReviews();
    await service.openPendingReviews();

    const saved = await checkpointer.getTuple({ configurable: { thread_id: 'return-review-r1' } });
    expect(saved?.pendingWrites?.some(([, channel]) => channel === '__interrupt__')).toBe(true);
    expect(request.status).toBe('pending');
  });

  it.each(['approved', 'rejected'] as const)('resumes and records "%s"', async (decision) => {
    const { request, service } = setup();
    await service.openPendingReviews();

    await expect(service.decide('r1', decision)).resolves.toBe('decided');
    expect(request.status).toBe(decision);
  });

  it('decides a request whose review was never opened', async () => {
    const { request, service } = setup();

    await expect(service.decide('r1', 'rejected')).resolves.toBe('decided');
    expect(request.status).toBe('rejected');
  });

  it('refuses a second decision and an unknown request', async () => {
    const { request, service } = setup();
    await service.decide('r1', 'approved');

    await expect(service.decide('r1', 'rejected')).resolves.toBe('already_decided');
    await expect(service.decide('nope', 'approved')).resolves.toBe('not_found');
    expect(request.status).toBe('approved');
  });
});
