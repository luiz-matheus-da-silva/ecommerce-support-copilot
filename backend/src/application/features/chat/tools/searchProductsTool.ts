import { tool } from 'langchain';
import { z } from 'zod/v3';

import { Money } from '../../../../domain/value-objects/Money.ts';
import type { ProductSearchPort } from '../ports/ProductSearchPort.ts';

const MAX_RESULTS = 5;

export function createSearchProductsTool(productSearch: ProductSearchPort) {
  return tool(
    async ({ query }) => {
      const products = await productSearch.search(query, MAX_RESULTS);

      return JSON.stringify({
        // A similarity search always returns something (Spec 04, decision 3).
        note: 'Closest matches by meaning. Some may be unrelated: mention only what fits the request.',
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
      description:
        'Search the store catalog by meaning, in any language. Pass a short description of the product itself ' +
        '(for a vague need like "listen to music while running", name the kind of product, e.g. "bluetooth headphones"). ' +
        `Returns the ${MAX_RESULTS} closest products with current price and stock.`,
      schema: z.object({
        query: z.string().trim().min(2).describe('Short description of the product wanted'),
      }),
    },
  );
}
