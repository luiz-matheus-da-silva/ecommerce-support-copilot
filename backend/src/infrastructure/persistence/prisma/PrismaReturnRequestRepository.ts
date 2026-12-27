import type { PrismaClient } from '@prisma/client';
import type { ReturnListingPort } from '../../../application/features/returns/ports/ReturnListingPort.ts';
import type { Page, PaginationParams } from '../../../application/shared/Page.ts';
import type { ReturnRequestPort } from '../../../application/features/returns/ports/ReturnRequestPort.ts';
import type { ReturnDecision, ReturnRequest } from '../../../domain/entities/ReturnRequest.ts';

type Row = {
  id: string;
  reason: string;
  status: string;
  createdAt: Date;
  order: { number: string; totalCents: number };
};

function toDomain(row: Row): ReturnRequest {
  return {
    id: row.id,
    orderNumber: row.order.number,
    orderTotalCents: row.order.totalCents,
    reason: row.reason,
    // Anything unexpected in the column counts as still undecided.
    status: row.status === 'approved' || row.status === 'rejected' ? row.status : 'pending',
    createdAt: row.createdAt,
  };
}

export class PrismaReturnRequestRepository implements ReturnRequestPort, ReturnListingPort {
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

  async findById(id: string): Promise<ReturnRequest | null> {
    const row = await this.prisma.returnRequest.findUnique({ where: { id }, include: { order: true } });
    return row ? toDomain(row) : null;
  }

  async listPending(): Promise<ReturnRequest[]> {
    const rows = await this.prisma.returnRequest.findMany({
      where: { status: 'pending' },
      include: { order: true },
      orderBy: { createdAt: 'asc' },
      take: 100,
    });

    return rows.map(toDomain);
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

  async decide(id: string, decision: ReturnDecision): Promise<boolean> {
    // The status filter makes two simultaneous decisions impossible.
    const { count } = await this.prisma.returnRequest.updateMany({
      where: { id, status: 'pending' },
      data: { status: decision },
    });

    return count === 1;
  }

  async listPaginated({ cursor, limit }: PaginationParams): Promise<Page<ReturnRequest>> {
    const rows = await this.prisma.returnRequest.findMany({
      take: limit + 1,
      ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      include: { order: true },
    });

    const items = rows.slice(0, limit);

    return { items: items.map(toDomain), nextCursor: rows.length > limit ? items.at(-1)!.id : null };
  }
}
