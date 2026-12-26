import type { Customer, DataEntity, Order, Page, Product } from '../types/data.ts';
import { i18n } from '../i18n/index.ts';

// Same DIP principle as chatApiService: a port + a concrete implementation
// behind fetch. A single generic method (not one per entity) because the
// three listings share the same shape — only the endpoint changes, not the
// contract.
export interface DataApiPort {
  list<T = Product | Customer | Order>(entity: DataEntity, cursor: string | null, limit: number): Promise<Page<T>>;
}

export class HttpDataApiService implements DataApiPort {
  async list<T>(entity: DataEntity, cursor: string | null, limit: number): Promise<Page<T>> {
    const params = new URLSearchParams({ limit: String(limit) });
    if (cursor) params.set('cursor', cursor);

    const response = await fetch(`/api/${entity}?${params.toString()}`);

    if (!response.ok) {
      throw new Error(i18n.global.t('errors.loadData'));
    }

    return response.json();
  }
}
