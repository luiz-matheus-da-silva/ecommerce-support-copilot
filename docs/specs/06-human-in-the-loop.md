# Spec 06 — Human-in-the-loop and AI security baseline

**Status:** ⚪ Implemented
**Related sprint:** [Sprint 06](../sprints/sprint-06-human-in-the-loop.md)

## Problem

See the sprint. Also: knowing a (sequential) order number was enough to read
an order and request its return.

## Goal and non-goal

- **Goal:** a person approves or rejects sensitive returns; apply the OWASP
  2026 LLM and agentic guidance that fits this app.
- **Non-goal:** refunds (nothing moves money), a staff UI, "serious
  complaint" detection (no objective rule yet), customer login, output
  guardrails (Sprint 07), authentication of the data explorer endpoints.

## Decision

### 1. The sensitive-case rule is code plus configuration

A return needs a person when the order total is above
`RETURN_AUTO_APPROVE_LIMIT_CENTS`. **Default 0: every return needs a person.**
The LLM has no say.

### 2. `interrupt()` lives in a review graph, not in the chat thread

| Option | What it means | Verdict |
|---|---|---|
| A — one small graph per request (`return-review-<id>`), paused by `interrupt()`, resumed by staff with `Command({ resume })` | The customer keeps chatting while it waits | ✅ Chosen |
| B — interrupt the chat thread | The conversation is blocked until someone decides | ❌ |

It is opened after the chat turn, outside the chat graph: invoked inside it,
it would become a subgraph and pause the customer's conversation.

### 3. No ownership check (changed after implementation)

Order tools first required the purchase email too. Luiz removed it: this is a
study project with fake data. **Accepted consequence:** anyone with an order
number (they are sequential) can read that order and request its return, which
a person still has to approve. With real customers this needs a login.

### 4. Security baseline

| Risk (OWASP) | Measure |
|---|---|
| Prompt injection | Invisible characters stripped from input; rules enforced in code, not in the prompt |
| Sensitive information disclosure | Tool results are an allow-list; emails masked |
| Excessive agency | Least-privilege tools per specialist; human approval |
| Identity and privilege abuse | Staff endpoints need `STAFF_API_KEY` (constant-time compare, disabled when unset); `sessionId` must be a UUID |
| Unbounded consumption | 1000-character questions, rate limit on `/chat`, last 20 messages sent to the model, capped reply length, 4 tool rounds |
| Exposure | CORS restricted to the frontend; the server listens on `127.0.0.1` by default |

## Detailed design

- **New:** `features/returns/` (`reviewGraph`, `ReturnReviewService`,
  `ports/ReturnRequestPort`), `routes/staffReturns.route.ts`.
- **API:** `GET /staff/returns`, `POST /staff/returns/:id/decision`
  `{ "decision": "approved" | "rejected" }`, header
  `Authorization: Bearer <STAFF_API_KEY>`.
- **Schema:** none (`status` was already text).
- **Dependency:** `@fastify/rate-limit`.

## Test plan

- Unit: the approval rule, both decisions through the paused graph,
  staff authentication, input limits, history window.
- E2E: approval and rejection over HTTP against the real database; chat tools
  by order number.

## Verification (2026-12-26)

Unit and E2E tests pass, the E2E ones with the local Ollama model
(`qwen3.5:4b`). Not yet run against the hosted OpenRouter models.

## Open questions

- There is no customer authentication (see decision 3), and the data explorer
  endpoints are unauthenticated. Accepted for a study project.

## References

- [OWASP Top 10 for LLM Applications 2026](https://genai.owasp.org/top-10-for-llm-applications-2026/)
- [OWASP Top 10 for Agentic Applications 2026](https://genai.owasp.org/top-10-for-agentic-applications-2026/)
- [LangGraph interrupts](https://docs.langchain.com/oss/javascript/langgraph/interrupts)
