import { tool } from 'langchain';
import { z } from 'zod/v3';

import { Money } from '../../../../domain/value-objects/Money.ts';
import type { ProductSearchPort } from '../ports/ProductSearchPort.ts';

const MAX_RESULTS = 5;

export function createSearchProductsTool(productSearch: ProductSearchPort) {
  return tool(
    async ({ query }) => {
      const products = await productSearch.searchByTerm(query, MAX_RESULTS);

      return JSON.stringify({
        products: products.map((product) => ({
          name: product.name,
          category: product.category,
          price: Money.fromCents(product.priceCents).format(),
          inStock: product.stock > 0,
        })),
      });
    },
    {
      name: 'search_products',
      // The search is a literal text match (semantic search is Phase 4), so
      // the model has to be told how to phrase the term.
      description:
        'Search the store catalog by product name or category. It is a literal text match and the catalog is ' +
        'written in Brazilian Portuguese: pass one short Portuguese keyword, with accents (e.g. "fone" for ' +
        `headphones, "Informática" for computer items). Returns at most ${MAX_RESULTS} products.`,
      schema: z.object({
        query: z.string().trim().min(2).describe('Short Portuguese keyword to match'),
      }),
    },
  );
}
