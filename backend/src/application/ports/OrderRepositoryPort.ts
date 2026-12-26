import type { Order } from '../../domain/entities/Order.ts';

// Interface Segregation Principle: esta porta só tem os métodos que o fluxo de
// "consultar status de pedido" realmente precisa. Não existe um "RepositoryPort"
// genérico e gigante com CRUD completo — cada caso de uso enxerga só o que usa.
export interface OrderRepositoryPort {
  findByNumber(orderNumber: string): Promise<Order | null>;
}
