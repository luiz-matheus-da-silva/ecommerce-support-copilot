import { z } from 'zod/v3';

// Validates environment variables ONCE, at application boot (fail-fast). If
// something required is missing, the process doesn't even try to listen on
// the port — better to break here, with a clear message, than in the middle
// of a request.
const EnvSchema = z.object({
  PORT: z.string().default('3000'),
  // Local only by default: the data explorer endpoints have no authentication.
  HOST: z.string().default('127.0.0.1'),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  RATE_LIMIT_PER_MINUTE: z.coerce.number().int().positive().default(30),
  // Empty keeps the staff endpoints closed.
  STAFF_API_KEY: z.string().default('').refine((key) => !key || key.length >= 16, 'STAFF_API_KEY needs 16+ characters'),
  // Returns of orders up to this total are approved without a person. 0: none.
  RETURN_AUTO_APPROVE_LIMIT_CENTS: z.coerce.number().int().min(0).default(0),
  DATABASE_URL: z.string({ required_error: 'DATABASE_URL is not set' }),
  OPENROUTER_API_KEY: z.string({ required_error: 'OPENROUTER_API_KEY is not set' }),
  // Comma-separated, in priority order — OpenRouter tries the first model,
  // falls back to the next if it's unavailable. Kept in env instead of
  // hardcoded so a dead/renamed model id can be swapped without a code
  // change — exactly what happened to the old default
  // (arcee-ai/trinity-large-preview:free no longer exists on OpenRouter as
  // of 2026-12-26, confirmed via GET /api/v1/model/{id} returning 404).
  // Both defaults below were confirmed live and tool-calling-capable via
  // GET /api/v1/models?supported_parameters=tools on the same date — needed
  // for Sprint 03 (tool calling), see docs/specs/03-tool-calling.md.
  OPENROUTER_MODELS: z.string().default('z-ai/glm-5.3:free,google/gemma-4-31b-it:free'),
  // Local fallback for when OpenRouter is out. An empty model turns it off.
  OLLAMA_MODEL: z.string().default('qwen3.5:4b'),
  OLLAMA_BASE_URL: z.string().default('http://127.0.0.1:11434'),
  OLLAMA_NUM_CTX: z.coerce.number().int().positive().default(8192),
});

const env = EnvSchema.parse(process.env);

export const config = {
  port: Number(env.PORT),
  host: env.HOST,
  http: {
    corsOrigins: env.CORS_ORIGIN.split(',').map((origin) => origin.trim()),
    rateLimitPerMinute: env.RATE_LIMIT_PER_MINUTE,
    staffApiKey: env.STAFF_API_KEY,
  },
  returns: { autoApproveLimitCents: env.RETURN_AUTO_APPROVE_LIMIT_CENTS },
  databaseUrl: env.DATABASE_URL,
  llm: {
    apiKey: env.OPENROUTER_API_KEY,
    httpReferer: '',
    xTitle: 'Ecommerce Support Copilot',
    models: env.OPENROUTER_MODELS.split(',').map((model) => model.trim()).filter(Boolean),
    provider: {
      sort: { by: 'throughput', partition: 'none' },
    },
    temperature: 0.3,
  },
  ollama: {
    model: env.OLLAMA_MODEL.trim(),
    baseUrl: env.OLLAMA_BASE_URL,
    numCtx: env.OLLAMA_NUM_CTX,
    // Small models pick tools far more reliably without randomness.
    temperature: 0,
  },
};
