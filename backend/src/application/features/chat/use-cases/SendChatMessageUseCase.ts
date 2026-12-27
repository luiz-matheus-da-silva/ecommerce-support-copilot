import { HumanMessage } from 'langchain';
import { maskEmailsInText } from '../../../../domain/value-objects/maskEmail.ts';

type InvokeConfig = { configurable: { thread_id: string } };

type CompiledChatGraph = {
  invoke: (
    input: { messages: HumanMessage[]; locale?: string },
    config: InvokeConfig,
  ) => Promise<{ messages: { text: string; name?: string; getType(): string }[]; escalated?: boolean }>;
};

// Use case: the application's "entry port" for this feature. The
// presentation layer (Fastify) knows nothing about LangGraph, LangChain
// messages, or any of that — it just calls `execute(question)` and gets a
// string back. This is what lets us swap the HTTP route for a queue worker,
// a CLI command, or an automated test later, without duplicating the
// orchestration logic.
export class SendChatMessageUseCase {
  private readonly graph: CompiledChatGraph;

  private readonly onReviewNeeded: () => Promise<void>;

  // `onReviewNeeded` runs after the graph has finished, never inside it:
  // the human review pauses, and that must not pause the customer's chat.
  constructor(graph: CompiledChatGraph, onReviewNeeded: () => Promise<void> = async () => {}) {
    this.graph = graph;
    this.onReviewNeeded = onReviewNeeded;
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

    const thisTurn = result.messages.slice(result.messages.findLastIndex((m) => m.getType() === 'human') + 1);
    if (result.escalated || thisTurn.some((message) => message.name === 'request_return')) {
      // The request is already saved. A failure here is retried when staff
      // decides, so it must not cost the customer the reply.
      await this.onReviewNeeded().catch((error) => console.error('❌ Could not open the review:', error));
    }

    const lastMessage = result.messages.at(-1);
    // Enforced on the way out: a prompt rule alone could be talked around.
    return { reply: maskEmailsInText(lastMessage?.text ?? 'I was not able to generate a reply.') };
  }
}
