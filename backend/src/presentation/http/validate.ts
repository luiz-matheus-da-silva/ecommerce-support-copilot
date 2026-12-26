import type { FastifyReply } from 'fastify';
import type { z } from 'zod';

// Fastify's own JSON-Schema validation (schema.body/querystring) and a Zod
// type-provider integration were both tried here and dropped — this project
// pins zod ^3.25.x for LangChain structured-output compatibility, and every
// Fastify+Zod integration tested against that version either failed to
// infer types or, worse, failed at RUNTIME ("Cannot read properties of
// undefined"). Manual `safeParse` has no such dependency: it's the exact
// same pattern already used for LLM output (see LLMPort/generateStructured)
// and env vars (main/config.ts) — one proven way to validate with Zod
// across this whole backend, not three.
//
// Parses `input` against `schema`; on failure, sends a 400 with the Zod
// issues and returns `undefined` — the caller checks for that and returns
// early, same shape as every other early-exit in this codebase.
export function parseOrReject<T>(
  // Input type left open, so schemas that transform their input fit too.
  schema: z.ZodType<T, z.ZodTypeDef, unknown>,
  input: unknown,
  reply: FastifyReply,
): T | undefined {
  const result = schema.safeParse(input);
  if (!result.success) {
    reply.status(400).send({ error: 'Invalid request', issues: result.error.issues });
    return undefined;
  }
  return result.data;
}
