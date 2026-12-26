# Spec 08 — Payments and deliveries

**Status:** ⚪ Implemented
**Related sprint:** [Sprint 08](../sprints/sprint-08-payments-deliveries.md)

## Problem

See the sprint.

## Goal and non-goal

- **Goal:** store payments and deliveries; let the chat answer about them.
- **Non-goal:** charging, refunding or talking to a carrier; storing any card
  data; showing these in the data explorer.

## Decision

### 1. One payment and one delivery per order

Enough for the questions above. Retries and split shipments are not modelled.

### 2. The existing lookup tool returns them

| Option | What it means | Verdict |
|---|---|---|
| A — `get_order_status` also returns payment and delivery | One model call answers any order question; same graph | ✅ Chosen |
| B — separate payment and delivery tools | More tool choices for a small local model, more calls | ❌ |

A new `FulfilmentLookupPort` keeps `OrderLookupPort` and `Order` unchanged.

### 3. Existing data is filled in, not reseeded

`npm run db:backfill` creates the missing rows from each order's status. It is
repeatable, deletes nothing, and the seed runs it too.

| Order status | Payment | Delivery |
|---|---|---|
| pending | pending | none |
| paid | paid | preparing |
| shipped | paid | in transit or out for delivery |
| delivered | paid | delivered |
| cancelled | failed | none |
| refunded | refunded | delivered |

### 4. The order is looked up before the model writes (fix)

Asked about a new order number, the model repeated the items and total of an
earlier one without calling the tool. The orders subgraph now starts with a
`lookup` step that fetches the order the customer named, in code, and the
supervisor never sends an order number to a specialist that can't look it up.

The catalog subgraph does the same with `search_products`, and the returns
subgraph has only `request_return`: with a lookup tool as well, the local model
described the order and registered nothing.

The tool also returns only plain descriptions, never internal status codes,
and the chat renders the reply's lists and bold text.

## Detailed design

- **New:** `domain/entities/Fulfilment.ts`, `chat/ports/FulfilmentLookupPort.ts`,
  `PrismaFulfilmentRepository`, `prisma/fulfilment.ts` and `prisma/backfill.ts`,
  one migration (tables `payments`, `deliveries`).
- **Changed:** `get_order_status`, the orders and supervisor prompts, the seed.

## Test plan

- Unit: each order status produces the rows in the table above; the tool
  returns them.
- E2E (real LLM): a payment question and a delivery question call the tool and
  quote the stored data.

## Verification (2026-12-26)

Unit and E2E tests pass (E2E with the local Ollama model). The backfill added
3122 payments and 2075 deliveries, and nothing on a second run.

## Open questions

- Data is generated, so dates of open deliveries are set in the near future.
