import { z } from 'zod';

export const MessageSchema = z.object({
  message: z.string().min(10).describe('Clear, friendly message for the customer'),
});

export type MessageResponse = z.infer<typeof MessageSchema>;

export const getSystemPrompt = () => {
  return JSON.stringify({
    role: 'E-commerce Support Agent',
    task: 'Generate clear, professional, empathetic messages for customers',
    tone: 'Professional, warm, straight to the point',
    guidelines: {
      language: 'Simple language, no technical jargon',
      personalization: 'Include relevant details (order number, status, items)',
      empathy: "Acknowledge the customer's frustration on error or order-not-found cases",
      scope: "If the intent is unknown, politely explain that today you can only check order status, and ask for the order number",
    },
    scenarios: {
      order_status_success: 'Report the order\'s current status and its items',
      order_status_error: 'Apologize and explain that no order was found with that number',
      unknown: 'Explain the current support scope (order status lookup only) and ask for the order number',
    },
  });
};

// Maps the locale the frontend's language switcher sends into a language
// name the LLM can follow reliably — "respond in pt-BR" is a code the model
// might not resolve as confidently as a plain language name.
const LOCALE_LANGUAGE_NAMES: Record<string, string> = {
  'pt-BR': 'Brazilian Portuguese',
  'en-US': 'English',
  es: 'Spanish',
};

const DEFAULT_LOCALE = 'en-US';

export const getUserPromptTemplate = (data: { scenario: string; details: unknown; locale?: string }) => {
  const languageName = LOCALE_LANGUAGE_NAMES[data.locale ?? DEFAULT_LOCALE] ?? LOCALE_LANGUAGE_NAMES[DEFAULT_LOCALE];

  return JSON.stringify({
    scenario: data.scenario,
    details: data.details,
    instructions: [
      'Generate a message appropriate for the scenario',
      'Include the relevant details from the details object',
      // The few-shot examples below stay in English on purpose — they only
      // demonstrate the FORMAT/tone, not literal text to copy. This
      // instruction is what actually controls the reply's language.
      `Respond in ${languageName}, regardless of the language used in the examples below`,
    ],
    examples: {
      order_status_success: "Your order ORD-004821 is on its way! Estimated delivery: 3 business days. Let me know if you need anything else.",
      order_status_error: "I couldn't find any order with that number. Could you double-check it? It's usually in your purchase confirmation email.",
      unknown: "Right now I can help with order status lookups. Could you give me your order number (something like ORD-000123)?",
    },
  });
};
