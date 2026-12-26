# Sprint 01 — Foundation (Clean Architecture + order status)

**Status:** ✅ Done

## Problem

There was no system at all. We needed a solid base (Clean Architecture +
SOLID) that already supported generative AI without coupling business logic
to one specific LLM provider, and a real database so the chatbot could check
an actual order status — not fake, in-memory data.

## Expected delivery

- [x] Layered structure (`domain` / `application` / `infrastructure` /
      `presentation` / `main`), with a one-way dependency rule
- [x] LangGraph graph with intent routing (`order_status` | `unknown`)
- [x] Real query to Postgres (`PrismaOrderRepository`)
- [x] Natural-language reply, in Portuguese, via LLM (OpenRouter)
- [x] Database filled with thousands of realistic records (products,
      customers, orders) via a seed script
- [x] Frontend (Vue + Tailwind) consuming the API through the chat

## Out of scope (on purpose)

- Memory between messages — left for [Sprint 02](./sprint-02-persistent-memory.md)
- Any intent other than "check order status"
