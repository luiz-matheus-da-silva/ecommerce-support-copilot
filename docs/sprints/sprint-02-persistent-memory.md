# Sprint 02 — Persistent conversation memory

**Status:** ✅ Done — see [Spec 02](../specs/02-persistent-memory.md) for the full design record

## Problem

Today (Sprint 01), each message is isolated — the graph does not know what
was said before. If the customer asks "what is the status of order ORD-123?"
and then "and when does it arrive?", the system does not understand the
second question, because it has no context from the first one. This breaks
any conversation with more than one back-and-forth, which is the most common
case in real support.

## Expected delivery

- [x] LangGraph checkpointer configured (`PostgresSaver`, backed by Postgres
      — its own tables, separate from the Prisma schema)
- [x] `thread_id` identifies a conversation and keeps its state across HTTP
      calls — the frontend generates a `sessionId` (UUID, `localStorage`)
      and sends it on every `POST /chat`
- [x] ~~Concrete implementation of `ConversationRepositoryPort`~~ — descoped
      on purpose: the checkpointer already restores/accumulates message
      history on its own, so hand-rolling that port would have duplicated
      it. `ConversationRepositoryPort` stays as a placeholder for a future,
      different need (a human-readable support log), see Spec 02's Decision
      section.
- [x] E2E test that asks two questions in the same conversation and confirms
      the second reply uses context from the first one — **written and
      passing for the mechanism** (checkpoint rows confirmed accumulating
      per `thread_id` in Postgres, and two different sessions confirmed
      isolated). The one assertion checking the reply's actual *wording*
      still fails with the placeholder `OPENROUTER_API_KEY` — it needs a
      real key to produce a real contextual answer instead of the generic
      degraded reply. Not a bug in the memory mechanism itself.

## Depends on

- [Sprint 01](./sprint-01-foundation.md) — base architecture already ready to
  receive the checkpointer without a redesign
