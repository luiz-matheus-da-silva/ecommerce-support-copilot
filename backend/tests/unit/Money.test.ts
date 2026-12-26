import { describe, it, expect } from 'vitest';
import { Money } from '../../src/domain/value-objects/Money.ts';

describe('Money', () => {
  it('stores whole cents from fromCents, rounding away any fraction', () => {
    expect(Money.fromCents(1999.6).toCents()).toBe(2000);
  });

  it('converts a decimal value to cents', () => {
    expect(Money.fromDecimal(19.9).toCents()).toBe(1990);
    expect(Money.fromDecimal('19.90').toCents()).toBe(1990);
  });

  it('adds two Money instances without floating-point drift', () => {
    const total = Money.fromDecimal(0.1).add(Money.fromDecimal(0.2));
    expect(total.toCents()).toBe(30);
    expect(total.toDecimal()).toBe(0.3);
  });

  it('formats as pt-BR/BRL by default — the catalog is Brazilian data', () => {
    expect(Money.fromCents(1990).format()).toBe('R$\u00A019,90');
  });

  it('formats in another locale/currency when explicitly asked', () => {
    expect(Money.fromCents(1990).format('en-US', 'USD')).toBe('$19.90');
  });
});
