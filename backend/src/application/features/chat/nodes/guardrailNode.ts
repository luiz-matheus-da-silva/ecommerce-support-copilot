import { AIMessage } from '@langchain/core/messages';

import { findViolations, VerdictSchema, type Violation } from '../guardrail/checks.ts';
import { getBlockedReply, getGuardrailPrompt } from '../prompts/v1/guardrail.ts';
import { getFallbackReply } from '../prompts/v1/agent.ts';
import { maskEmailsInText } from '../../../../domain/value-objects/maskEmail.ts';
import type { LLMPort } from '../ports/LLMPort.ts';
import type { ChatState } from '../state.ts';

// The last node: nothing a specialist writes reaches the customer, or stays in
// the conversation history, without passing here.
export function createGuardrailNode(judge: LLMPort) {
  return async (state: ChatState): Promise<Partial<ChatState>> => {
    const last = state.messages.at(-1);
    // Our own fixed text needs no review.
    if (!last || last.getType() !== 'ai' || last.text === getFallbackReply(state.locale)) return {};

    // Same id: the messages reducer replaces the draft instead of appending.
    const replaceWith = (content: string) => ({ messages: [new AIMessage({ id: last.id, content })] });
    const block = (violations: Violation[] | 'unreviewed') => {
      console.warn(`🛡️  Reply blocked: ${String(violations)}`);
      return replaceWith(getBlockedReply(state.locale));
    };

    const reply = maskEmailsInText(last.text);
    const found = findViolations(reply, state.messages.slice(0, -1));
    if (found.length || !reply.trim()) return block(found);

    const question = state.messages.findLastIndex((message) => message.getType() === 'human');
    const input = JSON.stringify({
      customerMessage: state.messages[question]?.text ?? '',
      toolResults: state.messages
        .slice(question + 1)
        .filter((message) => message.getType() === 'tool')
        .map((message) => message.text),
      reply,
    });

    // Fails closed: a reply nobody could review is not sent.
    const verdict = await judge.generateStructured(getGuardrailPrompt(), input, VerdictSchema);
    if (!verdict.success || !verdict.data) return block('unreviewed');
    if (verdict.data.violations.length) return block(verdict.data.violations);

    return reply === last.text ? {} : replaceWith(reply);
  };
}
