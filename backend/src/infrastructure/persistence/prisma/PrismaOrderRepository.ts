import type { PrismaClient } from '@prisma/client';
import type { OrderRepositoryPort } from '../../../application/ports/OrderRepositoryPort.ts';
import type { Order } from '../../../domain/entities/Order.ts';
import { isOrderStatus } from '../../../domain/value-objects/OrderStatus.ts';

// Adapter concreto da porta OrderRepositoryPort. É A ÚNICA classe do projeto que
// sabe que existe Prisma por trás da consulta de pedidos — tudo que depende de
// OrderRepositoryPort (o nó orderStatusNode) nem imaniga que isso é Postgres.
export class PrismaOrderRepository implements OrderRepositoryPort {
  private readonly prisma: PrismaClient;

  constructor(prisma: PrismaClient) {
    this.prisma = prisma;
  }

  async findByNumber(orderNumber: string): Promise<Order | null> {
    const order = await this.prisma.order.findUnique({
      where: { number: orderNumber },
      include: { customer: true, items: true },
    });

    if (!order) return null;

    const status = isOrderStatus(order.status) ? order.status : 'pending';

    // Mapeamento explícito: modelo do Prisma -> entidade de domínio.
    // É um pouco repetitivo, mas é o preço de manter o domínio desacoplado do ORM.
    return {
      id: order.id,
      number: order.number,
      status,
      customerId: order.customerId,
      customerName: order.customer.name,
      totalCents: order.totalCents,
      createdAt: order.createdAt,
      items: order.items.map((item) => ({
        productId: item.productId,
        productName: item.productName,
        quantity: item.quantity,
        unitPriceCents: item.unitPriceCents,
      })),
    };
  }
}
