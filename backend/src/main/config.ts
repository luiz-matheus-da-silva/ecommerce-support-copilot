import { z } from 'zod/v3';

// Validates environment variables ONCE, at application boot (fail-fast). If
// something required is missing, the process doesn't even try to listen on
// the port — better to break here, with a clear message, than in the middle
// of a request.
const EnvSchema = z.object({
  PORT: z.string().default('3000'),
  DATABASE_URL: z.string({ required_error: 'DATABASE_URL is not set' }),
  OPENROUTER_API_KEY: z.string({ required_error: 'OPENROUTER_API_KEY is not set' }),
});

const env = EnvSchema.parse(process.env);

export const config = {
  port: Number(env.PORT),
  databaseUrl: env.DATABASE_URL,
  llm: {
    apiKey: env.OPENROUTER_API_KEY,
    httpReferer: '',
    xTitle: 'Ecommerce Support Copilot',
    models: [
      // https://openrouter.ai/models?fmt=cards&max_price=0&supported_parameters=response_format
      'arcee-ai/trinity-large-preview:free',
    ],
    provider: {
      sort: { by: 'throughput', partition: 'none' },
    },
    temperature: 0.3,
  },
};
