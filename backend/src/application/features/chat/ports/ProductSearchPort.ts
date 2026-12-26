import type { Product } from '../../../../domain/entities/Product.ts';

export interface ProductSearchPort {
  search(query: string, limit: number): Promise<Product[]>;
}
