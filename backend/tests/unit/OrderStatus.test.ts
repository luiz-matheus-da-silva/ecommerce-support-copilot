import { describe, it, expect } from 'vitest';
import { ORDER_STATUSES, isOrderStatus } from '../../src/domain/value-objects/OrderStatus.ts';

describe('isOrderStatus', () => {
  it('accepts every value in ORDER_STATUSES', () => {
    for (const status of ORDER_STATUSES) {
      expect(isOrderStatus(status)).toBe(true);
    }
  });

  it('rejects a value coming from an untrusted source (e.g. a corrupted DB row)', () => {
    expect(isOrderStatus('')).toBe(false);
    expect(isOrderStatus('PENDING')).toBe(false); // case-sensitive on purpose
    expect(isOrderStatus('on_hold')).toBe(false);
  });
});
