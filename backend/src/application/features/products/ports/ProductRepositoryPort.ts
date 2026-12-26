import type { Product } from '../../../../domain/entities/Product.ts';
import type { Page, PaginationParams } from '../../../shared/Page.ts';

// Interface Segregation: only what listing products actually needs. If a
// "find product by SKU" use case shows up later, it gets its own signature
// here (or its own port) — not a generic CRUD interface upfront.
export interface ProductRepositoryPort {
  listPaginated(params: PaginationParams): Promise<Page<Product>>;
}
