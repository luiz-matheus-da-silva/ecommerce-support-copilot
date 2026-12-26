import { HumanMessage } from 'langchain';

type CompiledChatGraph = {
  invoke: (input: { messages: HumanMessage[] }) => Promise<{ messages: { text: string }[] }>;
};

// Caso de uso: a "porta de entrada" da aplicação para esta funcionalidade.
// A camada de apresentação (Fastify) não conhece LangGraph, mensagens do LangChain
// nem nada disso — só chama `execute(question)` e recebe uma string de volta.
// Isso é o que permite, no futuro, trocar a rota HTTP por um worker de fila, um
// comando de CLI, ou um teste automatizado, sem duplicar a lógica de orquestração.
export class SendChatMessageUseCase {
  private readonly graph: CompiledChatGraph;

  constructor(graph: CompiledChatGraph) {
    this.graph = graph;
  }

  async execute(question: string): Promise<{ reply: string }> {
    const result = await this.graph.invoke({
      messages: [new HumanMessage(question)],
    });

    const lastMessage = result.messages.at(-1);
    return { reply: lastMessage?.text ?? 'Não consegui gerar uma resposta.' };
  }
}
