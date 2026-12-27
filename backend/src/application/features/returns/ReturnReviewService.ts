import type { BaseCheckpointSaver } from '@langchain/langgraph';
import { HumanReview } from '../../shared/HumanReview.ts';
import type { ReturnDecision, ReturnRequest } from '../../../domain/entities/ReturnRequest.ts';
import type { ReturnRequestPort } from './ports/ReturnRequestPort.ts';

export type { DecisionOutcome } from '../../shared/HumanReview.ts';

export class ReturnReviewService extends HumanReview<ReturnRequest, ReturnDecision> {
  constructor(returns: ReturnRequestPort, checkpointer: BaseCheckpointSaver) {
    super(returns, 'return-review-', checkpointer);
  }
}
