import type { PrismaClient } from '@prisma/client';
import type { ProductSearchPort } from '../../../application/features/chat/ports/ProductSearchPort.ts';
import type { EmbeddingPort } from '../../../application/shared/EmbeddingPort.ts';
import type { Product } from '../../../domain/entities/Product.ts';

const BATCH_SIZE = 32;

// Semantic product search with pgvector. Prisma has no vector type, hence raw
// SQL — always through tagged templates, so every value is a bound parameter.
export class PgVectorProductSearch implements ProductSearchPort {
  private readonly prisma: PrismaClient;
  private readonly embeddings: EmbeddingPort;

  constructor(prisma: PrismaClient, embeddings: EmbeddingPort) {
    this.prisma = prisma;
    this.embeddings = embeddings;
  }

  async search(query: string, limit: number): Promise<Product[]> {
    const vector = JSON.stringify(await this.embeddings.embedQuery(query));

    // `<=>` is cosine distance. Vectors from another model are not
    // comparable, so they are filtered out. Price and stock come straight
    // from `products`, never from the index.
    const products = await this.prisma.$queryRaw<Product[]>`
      SELECT p."id", p."sku", p."name", p."description", p."category", p."priceCents", p."stock"
      FROM "product_embeddings" e
      JOIN "products" p ON p."id" = e."productId"
      WHERE e."model" = ${this.embeddings.model}
      ORDER BY e."embedding" <=> ${vector}::vector, p."stock" DESC
      LIMIT ${limit}`;

    // An empty result here means nothing was indexed, not "no such product".
    if (products.length === 0) throw new Error('Product index is empty: run `npm run db:embed`');

    return products;
  }

  async reindex(): Promise<number> {
    const products = await this.prisma.product.findMany({ select: { id: true, name: true, category: true } });

    for (let start = 0; start < products.length; start += BATCH_SIZE) {
      const batch = products.slice(start, start + BATCH_SIZE);
      const vectors = await this.embeddings.embedDocuments(
        batch.map((product) => `${product.name}. Categoria: ${product.category}`),
      );

      await this.prisma.$transaction(
        batch.map((product, index) => {
          const vector = JSON.stringify(vectors[index]);
          return this.prisma.$executeRaw`
            INSERT INTO "product_embeddings" ("productId", "model", "embedding")
            VALUES (${product.id}, ${this.embeddings.model}, ${vector}::vector)
            ON CONFLICT ("productId") DO UPDATE SET "model" = EXCLUDED."model", "embedding" = EXCLUDED."embedding"`;
        }),
      );
    }

    return products.length;
  }
}
