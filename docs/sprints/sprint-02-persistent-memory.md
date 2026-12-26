# Sprint 02 — Persistent conversation memory

**Status:** 🔜 Planned

## Problem

Today (Sprint 01), each message is isolated — the graph does not know what
was said before. If the customer asks "what is the status of order ORD-123?"
and then "and when does it arrive?", the system does not understand the
second question, because it has no context from the first one. This breaks
any conversation with more than one back-and-forth, which is the most common
case in real support.

## Expected delivery

- [ ] LangGraph checkpointer configured (e.g. backed by Postgres)
- [ ] `thread_id` identifies a conversation and keeps its state across HTTP
      calls
- [ ] Concrete implementation of `ConversationRepositoryPort` (the port
      already exists in `application/ports/`, only the adapter is missing)
- [ ] E2E test that asks two questions in the same conversation and confirms
      the second reply uses context from the first one

## Depends on

- [Sprint 01](./sprint-01-foundation.md) — base architecture already ready to
  receive the checkpointer without a redesign
