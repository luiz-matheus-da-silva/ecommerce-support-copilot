# Ecommerce Support Copilot

E-commerce customer support copilot: a chatbot that today checks order
status and, as the roadmap below evolves, grows to handle returns, catalog
questions (RAG), complaints with human approval, and safety guardrails.

This is a study project (LangGraph, Clean Architecture, SOLID and prompt
engineering), a direct evolution of an earlier medical appointment project —
here the architecture was formalized into explicit layers and the domain
swapped to e-commerce, in a deliberately more complex scope.

The assistant is called **Lia**: a virtual agent with an original illustrated
avatar (`frontend/src/assets/lia.svg`).

## Learning objective

Go beyond "one AI node calls another AI node" and practice the concepts a
real production generative-AI system actually requires:

1. Layered architecture (Clean Architecture) applied to a system with AI in the middle
2. SOLID as a guide for where each responsibility lives
3. Real persistence (Postgres) behind an AI layer
4. The path to multi-agent, RAG, tool calling, memory and human-in-the-loop —
   documented and with the architecture already prepared to receive it, even
   before it's implemented

## Stack and why

### Backend

| Technology | Role | Why this choice |
|---|---|---|
| **TypeScript + Node.js 24** | Language/runtime | Node 24 runs `.ts` natively (type stripping), no build step in dev — same pattern as the earlier project |
| **Fastify** | HTTP framework | Faster and with native schema validation (JSON Schema) compared to Express; already the earlier project's choice |
| **LangChain + LangGraph** | AI orchestration | LangGraph models the support flow as a state machine (nodes + conditional edges), essential for the multi-agent/human-in-the-loop roadmap |
| **OpenRouter** | LLM access | A single API for several models/providers, with automatic fallback |
| **Zod** | Validation and structured output | Guarantees the LLM's reply matches a schema, avoiding manual free-text parsing |
| **Prisma** | ORM / migrations | Declarative schema, versioned migrations and an integrated seed — a good productivity/typing balance, with no need for manual SQL at this project's scope |
| **PostgreSQL (`pgvector/pgvector`)** | Database | Relational by the domain's nature (orders, customers, items) and already set up with the `vector` extension, used from Phase 4 (RAG) onward, with no image swap needed later |
| **@faker-js/faker** | Test data generation | Fills the database with a large, realistic dataset (see "Database" section) |
| **node:test** | Tests | Native to Node, no extra dependency; real E2E tests (no LLM mocks), same as the earlier project |

### Frontend

| Technology | Role | Why this choice |
|---|---|---|
| **Vue 3 (Composition API) + Vite** | UI framework | See the justification below |
| **Vue I18n** | Internationalization | The UI and the chatbot's replies both switch between pt-BR/en-US/es from one language switcher |
| **Pinia** | Global state | The official Vuex replacement, minimal API, used for the message list and the data-explorer screen's state |
| **Tailwind CSS v4** | Styling | Utility-first, zero custom CSS to build a simple chat UI |

**Does Vue make sense here?** Yes, for a specific reason: the frontend's
scope is **two small screens** — a chat widget and a read-only data-browsing
screen — with no routing between full pages. Vue 3 with `<script setup>`
has less boilerplate than React at this app size (no JSX, no `useState`
scattered around, reactivity with `ref`/`computed` directly in the
template), and Pinia covers the shared state (message history, the data
explorer's pagination) with no ceremony. There's no need for Vue Router (no
full-page navigation, just a local view toggle) nor a complex design system
— which is why the frontend architecture below is deliberately lean. If the
scope grew into multiple routed pages (login, order history, an admin
panel), the choice would still hold, just gaining Vue Router.

## Backend architecture — Clean Architecture

```
src/
├── domain/            # Pure entities and business rules. ZERO dependency
│   │                  # on a framework, database or AI. Imports nothing
│   │                  # from outside this folder.
│   ├── entities/       Order, Customer, Product
│   ├── value-objects/  Money, OrderStatus
│   └── errors/         DomainError and its subclasses
│
├── application/       # Use cases and PORTS (interfaces). Depends only on domain/.
│   │                  # Defines WHAT the system does, never HOW (that's infra).
│   ├── features/        one folder per feature, each with its own ports/ + use-cases/
│   │   ├── chat/          ToolCallingPort, OrderLookupPort, ProductSearchPort, ReturnRequestPort,
│   │   │                  the LangGraph supervisor + specialist subgraphs, SendChatMessageUseCase
│   │   ├── products/      ProductRepositoryPort, ListProductsUseCase
│   │   ├── customers/     CustomerRepositoryPort, ListCustomersUseCase
│   │   └── orders/        OrderListingPort, ListOrdersUseCase
│   └── shared/           Page<T> — the cursor-pagination type every listing feature uses
│
├── infrastructure/     # Concrete implementations of the ports. Depends on
│   │                  # application/ and domain/, never the other way around.
│   ├── ai/              OpenRouterLLMAdapter, OllamaLLMAdapter (fallback)
│   └── persistence/     PrismaOrderRepository (implements OrderLookupPort AND
│                         OrderListingPort — see Interface Segregation below), etc.
│
├── presentation/       # Entry adapters (HTTP). Translates request/response
│   └── http/            into use-case calls — no business logic here.
│
└── main/               # Composition Root: the only place that knows ALL the
                         # concrete pieces and wires them together (manual Dependency Injection).
```

**Dependency rule:** an arrow can only point inward.
`presentation → application → domain` and `infrastructure → application → domain`.
`domain` points to nothing. This is what lets you, for example, swap
Postgres for another database, or OpenRouter for another LLM provider,
without touching `domain/` or `application/features/chat/*`.

### SOLID in practice (not loose theory — where each letter shows up in the code)

- **S — Single Responsibility**: each graph node (`supervisorNode`,
  `agentNode`, `toolsNode`) does one thing. The
  `PrismaOrderRepository` only knows how to fetch/list orders; it doesn't
  generate messages or decide routing.
- **O — Open/Closed**: adding a new domain means creating a
  new specialist subgraph and registering it — existing ones don't change.
- **L — Liskov Substitution**: any implementation of `OrderLookupPort`
  (Prisma, an in-memory mock for tests, a future external API) can replace
  another without breaking `get_order_status`.
- **I — Interface Segregation**: `OrderRepositoryPort` used to have two
  methods for two unrelated consumers (a lookup by number for chat,
  `listPaginated` for the orders listing) — split into `OrderLookupPort`
  and `OrderListingPort` when the backend was reorganized into feature
  folders, each with only the one method its actual consumer needs.
  `PrismaOrderRepository` implements both, same class, two narrow contracts.
- **D — Dependency Inversion**: `application/features/chat/graph.ts` depends on
  `ToolCallingPort`/`OrderLookupPort` (abstractions), never directly on
  `OpenRouterLLMAdapter`/`PrismaOrderRepository`. The concrete
  implementation is decided by `main/container.ts`.

## Frontend architecture

```
frontend/src/
├── i18n/          Vue I18n setup + locale files (pt-BR, en-US, es) — the
│                  single source of truth for every UI string and status label
├── types/         Shared types (ChatMessage, Product, Order, Customer, etc.)
├── services/      API access layer — ChatApiPort/DataApiPort (interfaces) +
│                  Http*Service (fetch-based implementations). Swapping REST
│                  for WebSocket/SSE later = a new class, zero change to components.
├── stores/        Pinia — the single source of truth for chat and data-explorer state
├── composables/    useChat()/useDataExplorer()/useAppLocale() — the bridge
│                  between components and stores/i18n
├── utils/          statusTone.ts — status → CSS tone + multilingual status-word detection
└── components/     ChatWindow, MessageBubble, MessageComposer, TypingIndicator,
                     DataExplorer (each with a single visual responsibility)
```

Same dependency-inversion logic as the backend, adapted: Vue components
never call `fetch` directly nor import a store without going through its
composable.

## Data model

```
Customer 1───N Order 1───N OrderItem N───1 Product
                 Order 1───0..1 Payment / Delivery / ReturnRequest
Customer 1───N Conversation 1───N Message        (reserved, still unused)
Complaint                                        (serious ones, waiting for a person)
```

- **Customer**: id, name, email (unique), phone
- **Product**: id, sku (unique), name, description, category, priceCents, stock
- **Order**: id, number (unique, e.g. `ORD-000123`), status, customerId, totalCents
- **Payment**: method (pix, credit_card, boleto), status, amountCents, installments, paidAt. No card data
- **Delivery**: carrier, trackingCode, status, shippedAt, estimatedAt, deliveredAt
- **OrderItem**: id, orderId, productId, productName (frozen at purchase time), quantity, unitPriceCents
- **Conversation** / **Message**: tables already exist in the schema, but
  still unused — Phase 2 (persistent memory) ended up using LangGraph's own
  checkpointer tables instead (see `docs/specs/02-persistent-memory.md`).
  These stay reserved for a possible future need: a human-readable support
  log, separate from the checkpointer's internal state.

Monetary values are always stored in **integer cents**, never as a float, to
avoid rounding errors.

## Database and test data

The database runs via Docker (`pgvector/pgvector:pg16` — Postgres with the
`vector` extension already installed, used starting at Phase 4).

The `backend/prisma/seed.ts` script generates a realistic base (via
`@faker-js/faker`):

- ~250 products across 10 categories
- ~300 customers
- ~3,000+ orders
- ~9,000+ order items

That's enough volume to test real queries, not just "3 fixed records" — and
it's the base for later phases too (e.g. product embeddings in Phase 4 use
this same catalog).

## Functional requirements

| # | Requirement | Status |
|---|---|---|
| RF01 | The customer can send a natural-language message via chat | ✅ Phase 1 |
| RF02 | The system identifies whether the intent is an order-status lookup or something else | ✅ Phase 1 |
| RF03 | The system checks a real order's status by its number | ✅ Phase 1 |
| RF04 | The system replies in the language the customer writes in (the pt-BR / en-US / es switcher is the fallback) | ✅ Phase 1 |
| RF05 | The system keeps conversation context across multiple messages | ✅ Phase 2 |
| RF06 | The system can decide to call tools to fetch data | ✅ Phase 3 |
| RF07 | The customer can ask questions about the catalog | ✅ Phase 4 |
| RF08 | The customer can request a return/refund | ✅ Phase 5 (request only, a person decides) |
| RF09 | Serious complaints or high-value refunds require human approval | ✅ Phase 6 (returns above a limit) and Sprint 09 (safety, legal and fraud complaints) |
| RF11 | Customer emails are masked in the data explorer and in chat replies | ✅ Phase 6 |
| RF10 | Every generated reply goes through a safety/content check before being sent | ✅ Phase 7 |

## Non-functional requirements

| # | Requirement |
|---|---|
| RNF01 | Layered architecture (Clean Architecture), with a one-way dependency rule |
| RNF02 | No business logic decided solely by the LLM — any action that persists data goes through code-level validation (Zod) before running |
| RNF03 | Any LLM provider or database must be swappable without changing `domain/` or `application/features/*` (see the ports) |
| RNF04 | Real E2E tests (no LLM mocks), to validate prompt + schema + graph together |
| RNF05 | The frontend only consumes the backend's HTTP API — no direct LLM or database call from the frontend |

## Security

Baseline from the OWASP 2026 LLM and agentic lists, see
[Spec 06](docs/specs/06-human-in-the-loop.md): returns decided by a person, input and rate limits, staff key, restricted CORS.
Every reply is also reviewed before it is sent ([Spec 07](docs/specs/07-guardrails.md)).

**Not covered, on purpose (study project with fake data):** there is no customer
login, so anyone with an order number can see the order and request its return.
`GET /customers`, `/products`, `/orders`, `/returns` and `/complaints` (data
explorer, read-only) are unauthenticated too. None of this is acceptable with real customers.

Serious complaints wait for a person too ([Spec 09](docs/specs/09-serious-complaints.md)):
`GET /staff/complaints` and `POST /staff/complaints/<id>/decision` with
`{"decision":"accepted"}` or `"dismissed"`, same key.

Approving or rejecting a return (needs `STAFF_API_KEY` in `backend/.env`):

```bash
curl -H "Authorization: Bearer $STAFF_API_KEY" localhost:3000/staff/returns
curl -X POST -H "Authorization: Bearer $STAFF_API_KEY" -H 'Content-Type: application/json' \
  -d '{"decision":"approved"}' localhost:3000/staff/returns/<id>/decision
```

## Roadmap — "the path" to the next concepts

Each phase introduces **one new concept at a time**, in this order because
each one depends on the previous one making sense first.

- [x] **Phase 1 — Foundation**: Clean Architecture, intent routing, real
  Postgres query, memoryless chat (same as the original medical appointment
  project)
- [x] **Phase 2 — Persistent memory**: LangGraph checkpointer (`PostgresSaver`)
  + `thread_id`, so the chat remembers earlier messages from the same
  conversation — see `docs/specs/02-persistent-memory.md`
- [x] **Phase 3 — Tool calling**: the LLM starts deciding *when* to call a
  tool (e.g. fetching order status), instead of the graph deciding for it
- [x] **Phase 4 — Catalog RAG**: product embeddings (pgvector) + similarity
  search, to answer catalog questions
- [x] **Phase 5 — Multi-agent**: each intent (orders, returns, catalog)
  becomes a specialized subgraph, orchestrated by a "supervisor" node
- [x] **Phase 6 — Human-in-the-loop**: LangGraph's `interrupt()` pauses the
  flow on serious complaints/high-value refunds, waiting for human approval
- [x] **Phase 7 — Output guardrails**: a final node that validates the LLM's
  reply before sending it (sensitive data leaks, tone, improper promises),
  with a structured verdict — see `docs/specs/07-guardrails.md`

## Methodology — spec-driven development

This project uses **spec-driven development**: every sprint with an open
technical decision gets a spec written and approved BEFORE the code.

| Folder | Question it answers |
|---|---|
| [`docs/sprints/`](./docs/sprints/) | **What** — each sprint's business problem and expected delivery, with no due date |
| [`docs/specs/`](./docs/specs/) | **How** — the technical decision, API contract, test plan, before coding |

A spec only becomes code once it's `Approved`. See `docs/specs/README.md`
for the full lifecycle.

## Architecture decisions (and what was deliberately left out)

- **No DI framework (InversifyJS, tsyringe)**: dependency injection is
  manual, in `main/container.ts`. At this project's current size, an
  automatic container would be complexity with no real benefit — revisit if
  the number of dependencies grows a lot in later phases.
- **No TypeScript `enum` and no "parameter properties"**: `enum` and
  `constructor(private readonly x: T)` are syntax sugar that generates JS
  code at compile time — Node only *strips* types (no transformation), so we
  use union types (`OrderStatus`) and explicit assignment in the constructor
  (`this.x = x`) instead of those features.
- **Prisma instead of plain SQL or Drizzle**: integrated migrations and seed
  reduce friction, since the learning goal is AI/architecture, not schema
  management.

## How to run it

Prerequisites: Node.js ≥ 24, Docker, an OpenRouter key. Optional: [Ollama](https://ollama.com)
with `ollama pull qwen3.5:4b`, used automatically when OpenRouter is out.

```bash
# 1. Install dependencies (backend + frontend, via npm workspaces)
npm install

# 2. Start Postgres
npm run db:up

# 3. Set environment variables
cp backend/.env.example backend/.env
# edit backend/.env and set your OPENROUTER_API_KEY

# 4. Run migrations and seed the database
npm run db:migrate
npm run db:seed   # also builds the product search index (downloads a ~120 MB model once)

# 5. Start the backend
npm run dev:backend

# 6. In another terminal, start the frontend
npm run dev:frontend
```

Open `http://localhost:5173` for the chat and `http://localhost:8080`
(Adminer) to inspect the database.

## Available scripts (root)

| Script | What it does |
|---|---|
| `npm run db:up` / `db:down` | Starts/stops Postgres via Docker |
| `npm run db:migrate` | Applies Prisma migrations |
| `npm run db:seed` | Fills the database with thousands of test records |
| `npm run db:embed` | Rebuilds the product search index |
| `npm run db:backfill --workspace backend` | Adds missing payments and deliveries, deleting nothing |
| `npm run dev:backend` | Starts the Fastify API in watch mode |
| `npm run dev:frontend` | Starts the Vite frontend in dev mode |
| `npm run test:backend` | Runs the backend's E2E tests |

## License

MIT
