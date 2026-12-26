import { StateGraph, START, END } from '@langchain/langgraph';
import type { AIMessage } from '@langchain/core/messages';
import type { StructuredToolInterface } from '@langchain/core/tools';

import { ChatStateAnnotation, type ChatState, type Domain } from '../state.ts';
import { createAgentNode } from '../nodes/agentNode.ts';
import { createToolsNode } from '../nodes/toolsNode.ts';
import { getSystemPrompt } from '../prompts/v1/agent.ts';
import type { ToolCallingPort } from '../ports/ToolCallingPort.ts';

export function routeAfterAgent(state: ChatState): 'tools' | typeof END {
  const lastMessage = state.messages.at(-1) as AIMessage | undefined;
  return lastMessage?.tool_calls?.length ? 'tools' : END;
}

// The agent/tools loop every specialist shares. Each one is a compiled graph
// of its own: it can be invoked (and tested) without the others, and the
// parent graph uses it as a single node.
export function createDomainAgent(domain: Domain, llm: ToolCallingPort, tools: StructuredToolInterface[]) {
  return new StateGraph({ stateSchema: ChatStateAnnotation })
    .addNode('agent', createAgentNode(llm, tools, (locale) => getSystemPrompt(domain, locale)))
    .addNode('tools', createToolsNode(tools))
    .addEdge(START, 'agent')
    .addConditionalEdges('agent', routeAfterAgent, ['tools', END])
    .addEdge('tools', 'agent')
    .compile();
}
