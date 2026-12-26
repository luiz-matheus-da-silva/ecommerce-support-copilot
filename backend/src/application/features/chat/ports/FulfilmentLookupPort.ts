import type { Fulfilment } from '../../../../domain/entities/Fulfilment.ts';

export interface FulfilmentLookupPort {
  findByOrderNumber(orderNumber: string): Promise<Fulfilment>;
}
