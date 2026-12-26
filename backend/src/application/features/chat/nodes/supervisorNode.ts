import { HumanMessage, type AIMessage, type BaseMessage } from '@langchain/core/messages';
import { tool } from 'langchain';
import { z } from 'zod/v3';

import { orderNumbersIn } from './orderLookupNode.ts';
import { getSupervisorPrompt } from '../prompts/v1/supervisor.ts';
import { DOMAINS, type ChatState, type Domain } from '../state.ts';
import type { ToolCallingPort } from '../ports/ToolCallingPort.ts';

const HISTORY_SIZE = 10;

const RouteSchema = z.object({ domain: z.enum(DOMAINS) });

// Never executed: it only gives the model a typed way to state its choice.
const routeTool = tool(async () => '', {
  name: 'route',
  description: "Choose which specialist handles the customer's last message",
  schema: RouteSchema,
});

// Only what was actually said: tool traffic is noise for routing.
function transcript(messages: BaseMessage[]): string {
  return messages
    .filter((message) => message.getType() !== 'tool' && message.text)
    .slice(-HISTORY_SIZE)
    .map((message) => `${message.getType() === 'human' ? 'Customer' : 'Assistant'}: ${message.text}`)
    .join('\n');
}

export function createSupervisorNode(llm: ToolCallingPort) {
  return async (state: ChatState): Promise<Partial<ChatState>> => {
    let domain: Domain = 'general';

    try {
      const response: AIMessage = await llm.invokeWithTools(
        getSupervisorPrompt(state.domain),
        [new HumanMessage(transcript(state.messages))],
        [routeTool],
      );
      const choice = RouteSchema.safeParse(response.tool_calls?.[0]?.args);
      if (choice.success) domain = choice.data.domain;
    } catch (error) {
      console.error('❌ Error in the supervisor node:', error);
    }

    // A message with an order number never goes to a specialist that can't
    // look orders up: it would have to make the answer up.
    const asked = state.messages.findLast((message) => message.getType() === 'human');
    if ((domain === 'general' || domain === 'catalog') && orderNumbersIn(asked?.text ?? '').length) domain = 'orders';

    console.log(`🧭 Routing to ${domain}`);
    return { domain };
  };
}
