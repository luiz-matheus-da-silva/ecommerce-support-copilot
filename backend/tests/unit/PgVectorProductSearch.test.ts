import { describe, it, expect, vi } from 'vitest';
import type { PrismaClient } from '@prisma/client';
import { PgVectorProductSearch } from '../../src/infrastructure/persistence/prisma/PgVectorProductSearch.ts';

const embeddings = {
  model: 'test-model',
  embedQuery: vi.fn().mockResolvedValue([1, 0]),
  embedDocuments: vi.fn(),
};

function searchReturning(rows: unknown[]) {
  const $queryRaw = vi.fn().mockResolvedValue(rows);
  return new PgVectorProductSearch({ $queryRaw } as unknown as PrismaClient, embeddings);
}

describe('PgVectorProductSearch', () => {
  it('returns the rows the database ranked', async () => {
    const rows = [{ name: 'Teclado Mecânico' }];

    await expect(searchReturning(rows).search('keyboard', 5)).resolves.toEqual(rows);
    expect(embeddings.embedQuery).toHaveBeenCalledWith('keyboard');
  });

  it('fails loudly instead of reporting an empty store when nothing is indexed', async () => {
    await expect(searchReturning([]).search('keyboard', 5)).rejects.toThrow('db:embed');
  });
});
