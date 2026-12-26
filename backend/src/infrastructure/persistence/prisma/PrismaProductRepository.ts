import type { PrismaClient } from '@prisma/client';
import type { ProductRepositoryPort } from '../../../application/features/products/ports/ProductRepositoryPort.ts';
import type { ProductSearchPort } from '../../../application/features/chat/ports/ProductSearchPort.ts';
import type { Page, PaginationParams } from '../../../application/shared/Page.ts';
import type { Product } from '../../../domain/entities/Product.ts';

// Same Prisma -> domain mapping for listing and searching.
function toDomainProduct(row: Product): Product {
  return {
    id: row.id,
    sku: row.sku,
    name: row.name,
    description: row.description,
    category: row.category,
    priceCents: row.priceCents,
    stock: row.stock,
  };
}

export class PrismaProductRepository implements ProductRepositoryPort, ProductSearchPort {
  private readonly prisma: PrismaClient;

  constructor(prisma: PrismaClient) {
    this.prisma = prisma;
  }

  async searchByTerm(term: string, limit: number): Promise<Product[]> {
    const match = { contains: term, mode: 'insensitive' as const };
    const rows = await this.prisma.product.findMany({
      where: { OR: [{ name: match }, { category: match }] },
      take: limit,
      // In-stock products first, so a short result list is a useful one.
      orderBy: [{ stock: 'desc' }, { id: 'asc' }],
    });

    return rows.map(toDomainProduct);
  }

  async listPaginated({ cursor, limit }: PaginationParams): Promise<Page<Product>> {
    // Cursor pagination technique: we ask for ONE MORE record than the
    // limit ("limit + 1"). If that extra record comes back, we know there's
    // a next page without needing a separate COUNT(*).
    const rows = await this.prisma.product.findMany({
      take: limit + 1,
      ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    });

    const hasMore = rows.length > limit;
    const items = hasMore ? rows.slice(0, limit) : rows;

    return {
      items: items.map(toDomainProduct),
      nextCursor: hasMore ? items[items.length - 1]!.id : null,
    };
  }
}
