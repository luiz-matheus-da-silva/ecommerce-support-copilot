import { AIMessage, ToolMessage } from '@langchain/core/messages';
import type { StructuredToolInterface } from '@langchain/core/tools';

import type { ChatState } from '../state.ts';

// Executes what the agent asked for. Every tool call gets exactly one
// ToolMessage back, errors included — the model can then correct its
// arguments or tell the customer, and the history stays valid.
export function createToolsNode(tools: StructuredToolInterface[]) {
  return async (state: ChatState): Promise<Partial<ChatState>> => {
    const request = state.messages.at(-1) as AIMessage;

    const results = await Promise.all(
      (request.tool_calls ?? []).map(async (call) => {
        const reply = (content: string, status: 'success' | 'error') =>
          new ToolMessage({ content, status, name: call.name, tool_call_id: call.id! });

        const selected = tools.find((candidate) => candidate.name === call.name);
        if (!selected) return reply(`Unknown tool: ${call.name}`, 'error');

        console.log(`🔧 Running tool ${call.name}`);
        try {
          // `invoke` validates the arguments against the tool's Zod schema
          // BEFORE the function (and therefore the port) runs.
          return reply(String(await selected.invoke(call.args)), 'success');
        } catch (error) {
          console.error(`❌ Tool ${call.name} failed:`, error);
          // The raw error stays in the log: it may carry database details.
          return reply('The tool failed. Check the arguments, or tell the customer it is unavailable.', 'error');
        }
      }),
    );

    return { messages: results };
  };
}
