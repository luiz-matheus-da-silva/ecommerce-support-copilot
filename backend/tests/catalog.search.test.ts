import { describe, it, after } from 'node:test';
import assert from 'node:assert/strict';
import { LocalEmbeddingAdapter } from '../src/infrastructure/ai/LocalEmbeddingAdapter.ts';
import { prisma } from '../src/infrastructure/persistence/prisma/client.ts';
import { PgVectorProductSearch } from '../src/infrastructure/persistence/prisma/PgVectorProductSearch.ts';

// Spec 04: real database and real embedding model, no LLM. Requires
// `npm run db:seed` (which also builds the index).
describe('Catalog semantic search', () => {
  const search = new PgVectorProductSearch(prisma, new LocalEmbeddingAdapter());

  after(() => prisma.$disconnect());

  const cases: [query: string, expected: RegExp][] = [
    ['bluetooth headphones', /Fone de Ouvido Bluetooth/],
    ['mechanical keyboard', /Teclado Mecânico/],
    ['teclado mecanico', /Teclado Mecânico/],
    ['how much is the 15" i5 notebook?', /Notebook 15" i5/],
    ['presente para meu gato', /Gatos/],
  ];

  for (const [query, expected] of cases) {
    it(`finds the right product first for "${query}"`, async () => {
      const [first] = await search.search(query, 5);
      assert.match(first!.name, expected);
    });
  }
});
