import { z } from 'zod';

// Phase 1: only two real intents exist. The 'return_refund',
// 'product_question' and 'complaint' intents are deliberately commented
// out — they're the roadmap for Phases 4 to 6 (RAG, multi-agent,
// human-in-the-loop). Adding a new intent is the only place that needs to
// change for the router to recognize it; the graph (chat/graph.ts) already
// has the "else" (unknown) covering what doesn't exist yet.
export const IntentSchema = z.object({
  intent: z.enum([
    'order_status',
    // 'return_refund',     // Phase 4
    // 'product_question',  // Phase 4 (RAG)
    // 'complaint',         // Phase 6 (human-in-the-loop)
    'unknown',
  ]).describe('The customer\'s intent'),
  orderNumber: z.string().optional().describe('Order number, e.g. ORD-000123'),
  customerEmail: z.string().optional().describe('Customer email, if mentioned'),
});

export type IntentData = z.infer<typeof IntentSchema>;

export const getSystemPrompt = () => {
  return JSON.stringify({
    role: 'Intent Classifier for E-commerce Support',
    task: "Identify the customer's intent and extract the data needed to resolve it",
    rules: {
      order_status: {
        description: 'Customer wants to know the status of an order they already placed',
        keywords: ['my order', 'where is', 'status', 'tracking', 'arrived', 'order'],
        required_fields: ['orderNumber'],
      },
      unknown: {
        description: 'Any other topic (return, product question, complaint, or something unrelated to e-commerce)',
        note: 'Not implemented yet at this stage of the project — always classify as unknown if it is not clearly order_status',
      },
    },
    extraction_instructions: {
      orderNumber: 'Look for a pattern like "ORD-" followed by numbers. If the customer does not give the exact number, leave it blank.',
      customerEmail: 'Extract only if the customer explicitly mentions an email.',
    },
    examples: [
      {
        input: "Hi, my order ORD-004821 still hasn't arrived, what happened?",
        output: { intent: 'order_status', orderNumber: 'ORD-004821' },
      },
      {
        input: 'I want to return a product I bought',
        output: { intent: 'unknown' },
      },
      {
        input: 'Do you sell bluetooth headphones?',
        output: { intent: 'unknown' },
      },
    ],
  });
};

export const getUserPromptTemplate = (question: string) => {
  return JSON.stringify({
    question,
    instructions: [
      "Analyze the customer's message and determine the intent",
      'Extract the order number if present',
      'Only respond with the fields present in the message',
    ],
  });
};
