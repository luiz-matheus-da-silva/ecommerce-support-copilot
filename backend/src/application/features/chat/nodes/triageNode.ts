import { AIMessage } from '@langchain/core/messages';
import type { RunnableConfig } from '@langchain/core/runnables';
import { z } from 'zod/v3';

import { isBareOrderNumber, orderNumbersIn } from './orderLookupNode.ts';
import { getEscalationReply, getTriagePrompt } from '../prompts/v1/triage.ts';
import { findSeriousCategory, SERIOUS_CATEGORIES } from '../../../../domain/entities/Complaint.ts';
import { maskEmailsInText } from '../../../../domain/value-objects/maskEmail.ts';
import type { ComplaintPort } from '../../complaints/ports/ComplaintPort.ts';
import type { LLMPort } from '../ports/LLMPort.ts';
import type { ChatState } from '../state.ts';

// The structured output asked from the triage model.
export const TriageSchema = z.object({
  category: z.enum([...SERIOUS_CATEGORIES, 'none']),
  language: z.enum(['pt-BR', 'en-US', 'es']),
});

// First node: a serious complaint is registered for a person before any
// specialist sees it. The code rules alone are enough to escalate, so the
// model can add cases but never dismiss one.
export function createTriageNode(llm: LLMPort, complaints: ComplaintPort) {
  return async (state: ChatState, config?: RunnableConfig): Promise<Partial<ChatState>> => {
    const text = state.messages.findLast((message) => message.getType() === 'human')?.text ?? '';
    if (isBareOrderNumber(text)) return { escalated: false };

    const result = await llm.generateStructured(getTriagePrompt(), JSON.stringify({ message: text }), TriageSchema);
    const triage = TriageSchema.safeParse(result.data);
    const modelSays = triage.success && triage.data.category !== 'none' ? triage.data.category : null;
    const category = findSeriousCategory(text) ?? modelSays;
    if (!category) return { escalated: false };

    try {
      const sessionId = String(config?.configurable?.thread_id ?? 'unknown');
      // Already waiting for a person: let the conversation go on, or the
      // customer could never ask for anything else about it.
      if (await complaints.findPending(sessionId, category)) return { escalated: false };

      await complaints.create({
        sessionId,
        category,
        message: maskEmailsInText(text),
        orderNumber: orderNumbersIn(text)[0] ?? null,
      });
    } catch (error) {
      // Never tell the customer something was registered when it wasn't.
      console.error('❌ Could not register the complaint:', error);
      return { escalated: false };
    }

    console.log(`🚨 Serious complaint: ${category}`);
    const language = triage.success ? triage.data.language : state.locale;
    return { escalated: true, messages: [new AIMessage(getEscalationReply(category, language))] };
  };
}
