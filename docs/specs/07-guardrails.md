# Spec 07 — Output guardrails and structured output

**Status:** ⚪ Implemented
**Related sprint:** [Sprint 07](../sprints/sprint-07-guardrails.md)

## Problem

See the sprint: nothing checked a generated reply before the customer got it.

## Goal and non-goal

- **Goal:** one final node that every reply passes through, with the model's
  verdict returned as structured output (a Zod schema).
- **Non-goal:** input moderation, rewriting rejected replies, "serious
  complaint" detection (RF09, still without an objective rule).

## Decision

### 1. Code first, then a model

| Option | What it means | Verdict |
|---|---|---|
| A — code checks only | Cheap and predictable, cannot judge tone or promises | ❌ |
| B — model judge only | A model can be talked around | ❌ |
| C — code checks, then a model judge | Code rejects what has a clear shape; the model judges the rest | ✅ Chosen |

- **Code:** card numbers (Luhn), CPF, API keys and connection strings, order
  numbers the customer never typed, text from our prompts and tool names.
  Emails are masked, not blocked.
- **Model:** `sensitive_data`, `internal_instructions`, `improper_promise`,
  `tone`, judged against the tool results of the turn.

### 2. A rejected reply is replaced, not rewritten

A fixed message per locale. A rewrite would need another review, and could
loop. The replacement keeps the draft's message id, so the draft also leaves
the conversation state.

### 3. Fails closed

If neither model returns a valid verdict, the reply is not sent. A return
registered in that turn stays registered; only the text is replaced.

### 4. Structured output

`LLMPort.generateStructured(system, user, schema)` is implemented by the three
adapters: OpenRouter (forced tool call), Ollama (JSON schema constraining the
generation) and the fallback between them. The result is validated with the
same schema before use.

## Detailed design

- **New:** `guardrail/checks.ts`, `nodes/guardrailNode.ts`,
  `prompts/v1/guardrail.ts`.
- **Changed:** `graph.ts` (every specialist ends in `guardrail`), the LLM
  adapters.
- **API / schema / dependency:** none.
- **Cost:** one extra model call per reply.

## Test plan

- Unit: each code check and its false-positive cases, approve / reject /
  reviewer down, the draft absent from the graph's history, structured output
  fallback.
- E2E: a promised refund and an insult are blocked, an ordinary reply passes,
  a prompt injection leaks nothing.

## Verification (2026-12-27)

103 backend unit tests and 22 E2E tests pass, the E2E ones with the local
Ollama model (`qwen3.5:4b`). The OpenRouter structured output path was **not**
verified: the configured key answered `401 User not found`.

## Open questions

- The checks are heuristics: a paraphrased prompt leak or an unformatted CPF
  depends on the model judge.

## References

- [OWASP Top 10 for LLM Applications 2026](https://genai.owasp.org/top-10-for-llm-applications-2026/)
