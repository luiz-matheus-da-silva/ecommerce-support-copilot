import { z } from 'zod/v3';

// Valida as variáveis de ambiente UMA vez, na subida da aplicação (fail-fast).
// Se faltar algo obrigatório, o processo nem chega a tentar escutar a porta —
// é melhor quebrar aqui, com uma mensagem clara, do que no meio de uma request.
const EnvSchema = z.object({
  PORT: z.string().default('3000'),
  DATABASE_URL: z.string({ required_error: 'DATABASE_URL não configurada' }),
  OPENROUTER_API_KEY: z.string({ required_error: 'OPENROUTER_API_KEY não configurada' }),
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
