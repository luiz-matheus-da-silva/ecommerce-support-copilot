// Base domain error: used to distinguish "a business rule was violated"
// (expected, should become a friendly message) from a bug/unexpected
// exception (should be logged and treated as a real failure).
export class DomainError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DomainError';
  }
}

export class OrderNotFoundError extends DomainError {
  constructor(orderNumber: string) {
    super(`Order "${orderNumber}" was not found.`);
    this.name = 'OrderNotFoundError';
  }
}
