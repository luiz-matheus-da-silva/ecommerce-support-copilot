import type { Complaint, ComplaintDecision, SeriousCategory } from '../../../../domain/entities/Complaint.ts';

export type NewComplaint = Pick<Complaint, 'sessionId' | 'category' | 'message' | 'orderNumber'>;

export interface ComplaintPort {
  findPending(sessionId: string, category: SeriousCategory): Promise<Complaint | null>;
  findById(id: string): Promise<Complaint | null>;
  listPending(): Promise<Complaint[]>;
  create(complaint: NewComplaint): Promise<Complaint>;
  // Only a pending complaint can be decided. False if it no longer was.
  decide(id: string, decision: ComplaintDecision): Promise<boolean>;
}
