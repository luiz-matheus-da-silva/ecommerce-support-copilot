import { describe, it, expect } from 'vitest';
import { fulfilmentFor } from '../../prisma/fulfilment.ts';

const order = (status: string) => ({ number: 'ORD-000123', status, totalCents: 5000, createdAt: new Date('2026-01-10') });

describe('generated payment and delivery', () => {
  it.each([
    ['pending', 'pending', null],
    ['paid', 'paid', 'preparing'],
    ['delivered', 'paid', 'delivered'],
    ['cancelled', 'failed', null],
    ['refunded', 'refunded', 'delivered'],
  ])('%s order: payment %s, delivery %s', (status, payment, delivery) => {
    const result = fulfilmentFor(order(status));

    expect(result.payment).toMatchObject({ status: payment, amountCents: 5000 });
    expect(result.delivery?.status ?? null).toBe(delivery);
  });

  it('a shipped order is on the way, with a future estimate and no delivery date', () => {
    const now = new Date('2026-06-01');
    const { delivery } = fulfilmentFor(order('shipped'), now);

    expect(['in_transit', 'out_for_delivery']).toContain(delivery!.status);
    expect(delivery!.estimatedAt.getTime()).toBeGreaterThan(now.getTime());
    expect(delivery!.deliveredAt).toBeNull();
  });

  it('never ships or delivers a brand-new order in the future', () => {
    const now = new Date('2026-01-10T12:00:00Z');
    const { delivery } = fulfilmentFor(order('delivered'), now);

    expect(delivery!.shippedAt!.getTime()).toBeLessThanOrEqual(now.getTime());
    expect(delivery!.deliveredAt!.getTime()).toBeLessThanOrEqual(now.getTime());
  });

  it('is the same every time for the same order', () => {
    const now = new Date('2026-06-01');
    expect(fulfilmentFor(order('shipped'), now)).toEqual(fulfilmentFor(order('shipped'), now));
  });
});
