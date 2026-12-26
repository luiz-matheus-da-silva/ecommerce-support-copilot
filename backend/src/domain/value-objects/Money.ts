// Value Object: representa dinheiro sempre em centavos (inteiro), nunca em float.
// Evita o clássico bug de ponto flutuante (0.1 + 0.2 !== 0.3) ao somar valores monetários.
export class Money {
  private readonly cents: number;

  // Sem "parameter properties" (`constructor(private readonly x)`): esse açúcar
  // sintático do TypeScript gera código na compilação, e o Node roda `.ts`
  // nativamente só removendo tipos (strip-only), sem suportar transformações.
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

  format(locale = 'pt-BR', currency = 'BRL'): string {
    return new Intl.NumberFormat(locale, { style: 'currency', currency }).format(this.toDecimal());
  }
}
