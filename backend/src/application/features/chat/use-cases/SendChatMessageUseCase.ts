import { HumanMessage } from 'langchain';

type InvokeConfig = { configurable: { thread_id: string } };

type CompiledChatGraph = {
  invoke: (
    input: { messages: HumanMessage[]; locale?: string },
    config: InvokeConfig,
  ) => Promise<{ messages: { text: string }[] }>;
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

  async execute(question: string, sessionId: string, locale?: string): Promise<{ reply: string }> {
    const result = await this.graph.invoke(
      {
        messages: [new HumanMessage(question)],
        locale,
      },
      // thread_id is the checkpointer's primary key — this is what makes
      // two calls with the same sessionId continue the same conversation,
      // and two different sessionIds never see each other's state.
      { configurable: { thread_id: sessionId } },
    );

    const lastMessage = result.messages.at(-1);
    return { reply: lastMessage?.text ?? 'I was not able to generate a reply.' };
  }
}
