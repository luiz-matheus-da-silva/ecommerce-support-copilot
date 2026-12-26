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
        conversation: [{ role: 'customer', text: "Hi, my order ORD-004821 still hasn't arrived, what happened?" }],
        output: { intent: 'order_status', orderNumber: 'ORD-004821' },
      },
      {
        // follow-up in the SAME conversation, no order number of its own —
        // must reuse ORD-004821 from the earlier turn, not go blank
        conversation: [
          { role: 'customer', text: "Hi, my order ORD-004821 still hasn't arrived, what happened?" },
          { role: 'assistant', text: "Let me check that for you. I'm sorry for the delay." },
          { role: 'customer', text: 'and when will it arrive?' },
        ],
        output: { intent: 'order_status', orderNumber: 'ORD-004821' },
      },
      {
        conversation: [{ role: 'customer', text: 'I want to return a product I bought' }],
        output: { intent: 'unknown' },
      },
      {
        conversation: [{ role: 'customer', text: 'Do you sell bluetooth headphones?' }],
        output: { intent: 'unknown' },
      },
    ],
  });
};

export type ConversationTurn = { role: 'customer' | 'assistant'; text: string };

// Takes the whole conversation (restored from the checkpointer across
// turns, see Spec 02), not just the latest message — otherwise a follow-up
// like "and when does it arrive?" has no order number of its own to extract,
// and the classifier would wrongly fall back to `unknown` every time.
export const getUserPromptTemplate = (conversation: ConversationTurn[]) => {
  return JSON.stringify({
    conversation,
    instructions: [
      'Analyze the LAST customer message to determine the intent',
      'Use the EARLIER messages only as context — e.g. if the last message is a follow-up ("and when does it arrive?", "is it paid?") with no order number of its own, reuse the order number from an earlier message in this same conversation',
      'Extract the order number if present in the last message or inferable from earlier context',
      'Only respond with the fields present or inferable from the conversation',
    ],
  });
};
