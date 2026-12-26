# Spec 02 — Persistent conversation memory

**Status:** ⚪ Implemented
**Related sprint:** [Sprint 02](../sprints/sprint-02-persistent-memory.md)

## Problem

Today every call to `POST /chat` is isolated: the graph doesn't know what
was said before, and there isn't even a session/customer identifier in the
request. See full detail in the related sprint.

## Goal and non-goal

- **Goal:** the chat remembers previous messages **within the same
  conversation** (short-term / thread-scoped memory).
- **Non-goal:** memory across different conversations (cross-thread — e.g.
  remembering the customer tomorrow). That's long-term memory, out of scope
  for this spec — see `prompts/typescript/langgraph/long-term-memory.md`
  if/when it becomes a future sprint.
- **Non-goal:** customer authentication/login. `sessionId` identifies a
  conversation, not a verified identity.

## Decision

| Option | What it means | Verdict |
|---|---|---|
| A — LangGraph checkpointer (`PostgresSaver`) | LangGraph saves the whole graph state per `thread_id`, in its own tables | ✅ Chosen |
| B — Hand-built `ConversationRepositoryPort` + `Message` table | The application saves/loads every message manually | ❌ Reinvents what the checkpointer already does; more code, more bugs |

**Why A:** it's the idiomatic LangGraph pattern (it's literally what the
sprint already named: "LangGraph checkpointer"), and it needs far less code
than replicating this by hand.

**Side effect of this decision:** `ConversationRepositoryPort` (the port
already created, reserved for this sprint) is **out of scope** for now — the
checkpointer handles message history on its own. The Prisma
`Conversation`/`Message` tables stay reserved, unused — useful later for a
human-readable support log (e.g. a support dashboard), not for memory
itself.

**`sessionId` — who generates it:** the frontend generates a UUID
(`crypto.randomUUID()`) on the first visit, stores it in `localStorage`, and
sends it on every call — decided with Luiz (options considered: the backend
generating it, or tying it to an authenticated customer id — neither
applies yet, since the product has no login).

## Detailed design

**New dependency:**
- `@langchain/langgraph-checkpoint-postgres` (class `PostgresSaver`) —
  package name **confirmed** against the official docs. ⚠️ The exact
  constructor / whether `.setup()` needs to be called manually is **not
  confirmed** — verify against the API reference or the package's README
  before installing/coding (see "Open questions").

**New files:**
- `backend/src/infrastructure/persistence/langgraph/checkpointer.ts` —
  creates and exports the `PostgresSaver`, pointed at the same
  `DATABASE_URL` Prisma uses (different tables, same database). Calls the
  necessary setup once at boot.
- `frontend/src/utils/session.ts` — `getOrCreateSessionId()`, uses
  `crypto.randomUUID()`, persists in `localStorage`.

**Changed files:**
- `backend/src/application/features/chat/graph.ts` / `factory.ts` — `.compile({ checkpointer })`.
- `backend/src/application/features/chat/use-cases/SendChatMessageUseCase.ts` —
  `execute(question, sessionId)`; passes
  `{ configurable: { thread_id: sessionId } }` into `graph.invoke(...)`.
- `backend/src/presentation/http/routes/chat.route.ts` — the body schema now
  requires `sessionId: string` in addition to `question`.
- `frontend/src/services/chatApiService.ts` — sends `sessionId` (read via
  `getOrCreateSessionId()`) on every `POST /chat`.

**API contract — `POST /chat`:**

```jsonc
// before
{ "question": "string" }

// after
{ "question": "string", "sessionId": "string (uuid)" }
```

The response (`{ reply: string }`) doesn't change.

**Data schema:** no Prisma migration needed — `PostgresSaver` manages its
own tables, outside the Prisma schema.

## Test plan

- E2E — same `sessionId`, two messages: the second reply reflects context
  from the first (e.g. a follow-up question about the same order, without
  repeating the order number).
- E2E — two different `sessionId`s: confirm they do NOT share context
  (isolation is a requirement, not an accident).
- Sanity check — make sure state fields from a previous turn
  (`orderNumber`, `actionError`, etc.) don't incorrectly leak into the next
  turn when the intent changes.

## Open questions

- `PostgresSaver`'s exact constructor and whether a `.setup()` call exists/is
  required — not documented on the official pages read so far. Verify at
  `reference.langchain.com/javascript/langchain-langgraph-checkpoint-postgres`
  or the package's README before installing.
- Confirm whether `thread_id` really has the 255-character limit mentioned
  in the troubleshooting doc — relevant because `sessionId` is a UUID (36
  characters), so it shouldn't be an issue, but worth confirming.

## References

- `C:\Users\luizm\Área de Trabalho\Dev\prompts\typescript\langgraph\short-term-memory.md`
  (outside this repository, another drive — absolute path, not a relative
  link) — the full checkpointer/thread_id reference used for this decision.
- [Checkpointers (JS)](https://docs.langchain.com/oss/javascript/langgraph/checkpointers)
- [Persistence (JS)](https://docs.langchain.com/oss/javascript/langgraph/persistence)
