import { z } from 'zod';

// Fase 1: só existem duas intenções reais. As intenções de 'return_refund',
// 'product_question' e 'complaint' estão comentadas de propósito — são o roteiro
// das Fases 4 a 6 (RAG, multi-agente, human-in-the-loop). Adicionar uma nova
// intenção aqui é o único lugar que precisa mudar para o roteador reconhecê-la;
// o grafo (chat/graph.ts) já tem o "else" (unknown) cobrindo o que ainda não existe.
export const IntentSchema = z.object({
  intent: z.enum([
    'order_status',
    // 'return_refund',     // Fase 4
    // 'product_question',  // Fase 4 (RAG)
    // 'complaint',         // Fase 6 (human-in-the-loop)
    'unknown',
  ]).describe('A intenção do cliente'),
  orderNumber: z.string().optional().describe('Número do pedido, ex.: ORD-000123'),
  customerEmail: z.string().optional().describe('E-mail do cliente, se mencionado'),
});

export type IntentData = z.infer<typeof IntentSchema>;

export const getSystemPrompt = () => {
  return JSON.stringify({
    role: 'Classificador de Intenção para Atendimento de E-commerce',
    task: 'Identificar a intenção do cliente e extrair os dados necessários para resolvê-la',
    rules: {
      order_status: {
        description: 'Cliente quer saber o status/situação de um pedido já feito',
        keywords: ['meu pedido', 'cadê', 'status', 'rastreio', 'chegou', 'order'],
        required_fields: ['orderNumber'],
      },
      unknown: {
        description: 'Qualquer outro assunto (devolução, dúvida de produto, reclamação, ou algo não relacionado a e-commerce)',
        note: 'Ainda não implementado nesta fase do projeto — sempre classifique como unknown se não for claramente order_status',
      },
    },
    extraction_instructions: {
      orderNumber: 'Procure um padrão como "ORD-" seguido de números. Se o cliente não informar o número exato, deixe em branco.',
      customerEmail: 'Extraia apenas se o cliente mencionar explicitamente um e-mail.',
    },
    examples: [
      {
        input: 'Oi, meu pedido ORD-004821 ainda não chegou, o que houve?',
        output: { intent: 'order_status', orderNumber: 'ORD-004821' },
      },
      {
        input: 'Quero devolver um produto que comprei',
        output: { intent: 'unknown' },
      },
      {
        input: 'Vocês vendem fones de ouvido bluetooth?',
        output: { intent: 'unknown' },
      },
    ],
  });
};

export const getUserPromptTemplate = (question: string) => {
  return JSON.stringify({
    question,
    instructions: [
      'Analise a mensagem do cliente e determine a intenção',
      'Extraia o número do pedido se houver',
      'Responda apenas com os campos presentes na mensagem',
    ],
  });
};
