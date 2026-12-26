import { describe, it, expect } from 'vitest';
import { detectStatusTone } from '../../src/utils/statusTone.ts';

describe('detectStatusTone', () => {
  it('recognizes English status words', () => {
    expect(detectStatusTone('shipped')).toBe('shipped');
    expect(detectStatusTone('Cancelled')).toBe('cancelled');
    expect(detectStatusTone('canceled')).toBe('cancelled'); // American spelling
  });

  it('recognizes pt-BR status words, including gender variants', () => {
    expect(detectStatusTone('pago')).toBe('paid');
    expect(detectStatusTone('paga')).toBe('paid');
    expect(detectStatusTone('ENTREGUE')).toBe('delivered');
  });

  it('recognizes es-only words not shared with pt-BR', () => {
    expect(detectStatusTone('pendiente')).toBe('pending');
    expect(detectStatusTone('pagado')).toBe('paid');
    expect(detectStatusTone('entregado')).toBe('delivered');
  });

  it('returns null for a word that is not a status (most of the sentence)', () => {
    expect(detectStatusTone('order')).toBeNull();
    expect(detectStatusTone('')).toBeNull();
  });
});
