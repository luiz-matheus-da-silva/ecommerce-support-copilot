import type { PrismaClient } from '@prisma/client';
import type { CustomerListing, CustomerRepositoryPort } from '../../../application/features/customers/ports/CustomerRepositoryPort.ts';
import type { Page, PaginationParams } from '../../../application/shared/Page.ts';

export class PrismaCustomerRepository implements CustomerRepositoryPort {
  private readonly prisma: PrismaClient;

  constructor(prisma: PrismaClient) {
    this.prisma = prisma;
  }

  async listPaginated({ cursor, limit }: PaginationParams): Promise<Page<CustomerListing>> {
    const rows = await this.prisma.customer.findMany({
      take: limit + 1,
      ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      include: { _count: { select: { orders: true } } },
    });

    const hasMore = rows.length > limit;
    const items = hasMore ? rows.slice(0, limit) : rows;

    return {
      items: items.map(
        (row): CustomerListing => ({
          id: row.id,
          name: row.name,
          email: row.email,
          phone: row.phone ?? undefined,
          createdAt: row.createdAt,
          orderCount: row._count.orders,
        }),
      ),
      nextCursor: hasMore ? items[items.length - 1]!.id : null,
    };
  }
}
