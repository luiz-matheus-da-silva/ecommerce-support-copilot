import type { PrismaClient } from '@prisma/client';
import type { ReturnRequestPort } from '../../../application/features/chat/ports/ReturnRequestPort.ts';
import type { ReturnRequest } from '../../../domain/entities/ReturnRequest.ts';

type Row = { id: string; reason: string; createdAt: Date; order: { number: string } };

function toDomain(row: Row): ReturnRequest {
  return { id: row.id, orderNumber: row.order.number, reason: row.reason, status: 'pending', createdAt: row.createdAt };
}

export class PrismaReturnRequestRepository implements ReturnRequestPort {
  private readonly prisma: PrismaClient;

  constructor(prisma: PrismaClient) {
    this.prisma = prisma;
  }

  async findByOrderNumber(orderNumber: string): Promise<ReturnRequest | null> {
    const row = await this.prisma.returnRequest.findFirst({
      where: { order: { number: orderNumber } },
      include: { order: true },
    });

    return row ? toDomain(row) : null;
  }

  async create(orderNumber: string, reason: string): Promise<ReturnRequest> {
    const order = await this.prisma.order.findUniqueOrThrow({ where: { number: orderNumber } });

    // `upsert` with an empty update: asking twice never creates a second row.
    const row = await this.prisma.returnRequest.upsert({
      where: { orderId: order.id },
      create: { orderId: order.id, reason },
      update: {},
      include: { order: true },
    });

    return toDomain(row);
  }
}
