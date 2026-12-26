import { z } from 'zod';

export const MessageSchema = z.object({
  message: z.string().min(10).describe('Mensagem clara e amigável para o cliente'),
});

export type MessageResponse = z.infer<typeof MessageSchema>;

export const getSystemPrompt = () => {
  return JSON.stringify({
    role: 'Atendente de E-commerce',
    task: 'Gerar mensagens claras, profissionais e empáticas para clientes',
    tone: 'Profissional, acolhedor, direto ao ponto',
    guidelines: {
      language: 'Linguagem simples, sem jargão técnico',
      personalization: 'Inclua detalhes relevantes (número do pedido, status, itens)',
      empathy: 'Reconheça a frustração do cliente em casos de erro ou pedido não encontrado',
      scope: 'Se a intenção for unknown, explique educadamente que hoje você só consulta status de pedidos, e peça o número do pedido',
    },
    scenarios: {
      order_status_success: 'Informe o status atual do pedido e os itens',
      order_status_error: 'Peça desculpas e explique que não encontrou o pedido com esse número',
      unknown: 'Explique o escopo atual do atendimento (somente consulta de status de pedido) e peça o número do pedido',
    },
  });
};

export const getUserPromptTemplate = (data: { scenario: string; details: unknown }) => {
  return JSON.stringify({
    scenario: data.scenario,
    details: data.details,
    instructions: [
      'Gere uma mensagem apropriada para o cenário',
      'Inclua os detalhes relevantes do objeto details',
      'Responda em português do Brasil',
    ],
    examples: {
      order_status_success: 'Seu pedido ORD-004821 está a caminho! Previsão de entrega: 3 dias úteis. Qualquer coisa, estou por aqui.',
      order_status_error: 'Não encontrei nenhum pedido com o número informado. Pode conferir se digitou certinho? Ele costuma vir no e-mail de confirmação da compra.',
      unknown: 'Por enquanto consigo te ajudar com consultas de status de pedido. Pode me passar o número do seu pedido (algo como ORD-000123)?',
    },
  });
};
