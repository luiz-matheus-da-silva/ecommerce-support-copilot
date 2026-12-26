import type { ReturnRequest } from '../../../../domain/entities/ReturnRequest.ts';

export interface ReturnRequestPort {
  findByOrderNumber(orderNumber: string): Promise<ReturnRequest | null>;
  // One request per order: if it already exists, that one is returned.
  create(orderNumber: string, reason: string): Promise<ReturnRequest>;
}
