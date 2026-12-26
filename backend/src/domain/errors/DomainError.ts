// Erro base do domínio: usado para distinguir "regra de negócio violada"
// (previsível, deve virar mensagem amigável) de bug/exceção inesperada
// (deve ser logado e tratado como falha real).
export class DomainError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DomainError';
  }
}

export class OrderNotFoundError extends DomainError {
  constructor(orderNumber: string) {
    super(`Pedido "${orderNumber}" não foi encontrado.`);
    this.name = 'OrderNotFoundError';
  }
}
