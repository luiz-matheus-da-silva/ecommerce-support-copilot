import type { BaseCheckpointSaver } from '@langchain/langgraph';
import { HumanReview } from '../../shared/HumanReview.ts';
import type { Complaint, ComplaintDecision } from '../../../domain/entities/Complaint.ts';
import type { ComplaintPort } from './ports/ComplaintPort.ts';

export class ComplaintReviewService extends HumanReview<Complaint, ComplaintDecision> {
  constructor(complaints: ComplaintPort, checkpointer: BaseCheckpointSaver) {
    super(complaints, 'complaint-review-', checkpointer);
  }
}
