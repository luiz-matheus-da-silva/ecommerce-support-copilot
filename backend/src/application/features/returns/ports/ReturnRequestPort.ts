import type { ReturnDecision, ReturnRequest } from '../../../../domain/entities/ReturnRequest.ts';

export interface ReturnRequestPort {
  findByOrderNumber(orderNumber: string): Promise<ReturnRequest | null>;
  findById(id: string): Promise<ReturnRequest | null>;
  listPending(): Promise<ReturnRequest[]>;
  // One request per order: if it already exists, that one is returned.
  create(orderNumber: string, reason: string): Promise<ReturnRequest>;
  // Only a pending request can be decided. False if it no longer was.
  decide(id: string, decision: ReturnDecision): Promise<boolean>;
}
