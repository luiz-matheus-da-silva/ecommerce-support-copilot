# Spec 05 — Multi-agent

**Status:** ⚪ Implemented
**Related sprint:** [Sprint 05](../sprints/sprint-05-multi-agent.md)

## Problem

One agent holds every tool and rule, so each new domain grows the same prompt
and graph. See the sprint.

## Goal and non-goal

- **Goal:** a supervisor routes each message to a specialist subgraph
  (orders, catalog, returns, general), each testable alone.
- **Non-goal:** several specialists answering ONE message. It is routed to
  one; the specialist invites the customer to ask the rest next.
- **Non-goal:** approving returns or refunding (Sprint 06).

## Decision

### 1. Supervisor node + compiled subgraphs as nodes

Hand-built, like Spec 03. The four specialists share one agent/tools loop
(`createDomainAgent`) and differ only in prompt and tools. No extra
dependency (`langgraph-supervisor`).

### 2. The supervisor routes through a tool call

| Option | What it means | Verdict |
|---|---|---|
| A — a `route` tool with an enum argument, via `ToolCallingPort` | Uses the path already verified with the free models, argument validated with Zod | ✅ Chosen |
| B — structured output via `LLMPort` | Not verified on these models | ❌ |

It sees only what was said (no tool traffic) and the previous domain, so a
follow-up stays put. Anything unexpected routes to `general`, which has no
tools.

Cost: one more model call per message (3 instead of 2 when a tool is used).

### 3. Return rules (assumed, to be confirmed by Luiz)

Enforced in code, not by the prompt:

- only a `delivered` order can have a return requested;
- one request per order; asking again returns the existing one;
- it is saved as `pending`. Nothing is approved or refunded.

Not decided: a time window, partial returns, and who the requester is (there
is no customer authentication, so knowing an order number is enough).

## Detailed design

- **New:** `chat/state.ts`, `chat/agents/` (`createDomainAgent` + four
  specialists), `chat/nodes/supervisorNode.ts`, `chat/prompts/v1/supervisor.ts`,
  `chat/tools/requestReturnTool.ts`, `chat/ports/ReturnRequestPort.ts`,
  `domain/entities/ReturnRequest.ts`, `PrismaReturnRequestRepository`, one
  migration.
- **Changed:** `graph.ts` (supervisor → one specialist → END), `agentNode`
  receives its prompt, the adapter skips `bindTools` when there are no tools.
- **Schema:** table `return_requests`, unique per order.
- **API contract:** unchanged.

## Test plan

- Unit: supervisor routing and its fallbacks; each specialist alone with a
  scripted model; the return rules; the parent graph reaching two different
  specialists in one conversation.
- E2E (real LLM): two questions in one session are routed to two different
  subgraphs; a return request is recorded.

## Verification (2026-12-26)

Unit tests pass, and one app run with faked model replies recorded a return
against the real database. The E2E tests with a real LLM have **not** run:
the OpenRouter free daily quota was used up.

Update: the E2E tests later passed with the local Ollama model.

## Open questions

- The return rules above.
- Whether every free model accepts a history containing calls to tools the
  current specialist doesn't declare.
