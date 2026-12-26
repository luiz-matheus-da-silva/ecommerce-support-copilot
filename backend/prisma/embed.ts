// (Re)builds the product search index. Run after the seed, or whenever product
// names/categories change: `npm run db:embed`.
import { LocalEmbeddingAdapter } from '../src/infrastructure/ai/LocalEmbeddingAdapter.ts';
import { prisma } from '../src/infrastructure/persistence/prisma/client.ts';
import { PgVectorProductSearch } from '../src/infrastructure/persistence/prisma/PgVectorProductSearch.ts';

try {
  const count = await new PgVectorProductSearch(prisma, new LocalEmbeddingAdapter()).reindex();
  console.log(`🔎 Indexed ${count} products`);
} finally {
  await prisma.$disconnect();
}
