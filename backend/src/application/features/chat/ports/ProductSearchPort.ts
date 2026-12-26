import type { Product } from '../../../../domain/entities/Product.ts';

export interface ProductSearchPort {
  searchByTerm(term: string, limit: number): Promise<Product[]>;
}
