import { HumanMessage } from 'langchain';

type CompiledChatGraph = {
  invoke: (input: { messages: HumanMessage[]; locale?: string }) => Promise<{ messages: { text: string }[] }>;
};

// Use case: the application's "entry port" for this feature. The
// presentation layer (Fastify) knows nothing about LangGraph, LangChain
// messages, or any of that — it just calls `execute(question)` and gets a
// string back. This is what lets us swap the HTTP route for a queue worker,
// a CLI command, or an automated test later, without duplicating the
// orchestration logic.
export class SendChatMessageUseCase {
  private readonly graph: CompiledChatGraph;

  constructor(graph: CompiledChatGraph) {
    this.graph = graph;
  }

  async execute(question: string, locale?: string): Promise<{ reply: string }> {
    const result = await this.graph.invoke({
      messages: [new HumanMessage(question)],
      locale,
    });

    const lastMessage = result.messages.at(-1);
    return { reply: lastMessage?.text ?? 'I was not able to generate a reply.' };
  }
}
