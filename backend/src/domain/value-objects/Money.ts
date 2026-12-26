// Value object: always represents money as integer cents, never a float.
// Avoids the classic floating-point bug (0.1 + 0.2 !== 0.3) when adding money.
export class Money {
  private readonly cents: number;

  // No "parameter properties" (`constructor(private readonly x)`): that
  // TypeScript syntax sugar generates code at compile time, and Node runs
  // `.ts` natively by only stripping types (strip-only), without supporting
  // that kind of transformation.
  private constructor(cents: number) {
    this.cents = cents;
  }

  static fromCents(cents: number): Money {
    return new Money(Math.round(cents));
  }

  static fromDecimal(value: number | string): Money {
    const asNumber = typeof value === 'string' ? Number(value) : value;
    return new Money(Math.round(asNumber * 100));
  }

  add(other: Money): Money {
    return new Money(this.cents + other.cents);
  }

  toCents(): number {
    return this.cents;
  }

  toDecimal(): number {
    return this.cents / 100;
  }

  // Defaults to pt-BR/BRL: the store's catalog and prices are Brazilian
  // data, independent of whichever UI language the frontend's switcher has
  // selected (pt-BR/en-US/es) — same way a real store's prices don't change
  // currency just because a visitor reads the site in English.
  format(locale = 'pt-BR', currency = 'BRL'): string {
    return new Intl.NumberFormat(locale, { style: 'currency', currency }).format(this.toDecimal());
  }
}
