# Spec 04 — Catalog RAG

**Status:** ⚪ Implemented
**Related sprint:** [Sprint 04](../sprints/sprint-04-rag-catalog.md)

## Problem

`search_products` is a literal `ILIKE`: the customer's words must appear in a
Portuguese product name. See the sprint.

## Goal and non-goal

- **Goal:** find products by meaning, in whatever language the customer
  writes, and answer from the retrieved rows.
- **Non-goal:** RAG over documents (policies, manuals), reranking, hybrid
  search, a vector index (250 rows: an exact scan is enough).

## Decision

### 1. Retrieval stays a tool, not a new graph node

The sprint mentions a "new graph node", and also says search should ideally
remain a tool. The tool wins: the graph does not change, and the LLM keeps
deciding when to search.

### 2. Local embedding model

| Option | What it means | Verdict |
|---|---|---|
| A — `Xenova/multilingual-e5-small` via `@huggingface/transformers` | Runs in the Node process, 384 dimensions, multilingual. No key, no quota, no data sent out. Downloads the model on first use | ✅ Chosen |
| B — OpenRouter embeddings | No download, but its free models share the daily quota with chat, and every query leaves the machine | ❌ |

It sits behind `EmbeddingPort`, so changing provider means one adapter and a
reindex.

### 3. No similarity threshold

Measured on the seeded catalog: a correct hit ("bluetooth headphones") scored
0.830, while a product the store does not sell ("car tyre") scored 0.836.
No cut-off separates them. The search returns the 5 closest and the tool
tells the LLM they may be unrelated.

### 4. Only the vector is stored apart

`product_embeddings` holds product id, vector and model name. Price and stock
are always read from `products`. Products are embedded by name + category
(the seeded descriptions are boilerplate).

## Detailed design

- **New:** `application/shared/EmbeddingPort.ts`,
  `infrastructure/ai/LocalEmbeddingAdapter.ts`,
  `infrastructure/persistence/prisma/PgVectorProductSearch.ts` (search and
  reindex), `prisma/embed.ts` (`npm run db:embed`), one migration.
- **Changed:** `ProductSearchPort.searchByTerm` becomes `search`;
  `PrismaProductRepository` no longer implements it; `db:seed` reindexes.
- **Schema:** `CREATE EXTENSION vector`, table `product_embeddings`.
  Apply with `npx prisma migrate deploy`: `migrate dev` sees the
  checkpointer's tables as drift and may offer to reset the database.
- **Dependency:** `@huggingface/transformers` 4.3.2.
- **Empty index:** search throws, so the tool reports "unavailable" instead
  of claiming the store has no products.

## Test plan

- Unit: the tool returns the retrieved products, and the search refuses an
  empty index.
- Integration (real database and model, no LLM): queries in English and
  Portuguese return the expected product first.
- E2E (real LLM): a natural-language catalog question calls
  `search_products` and names the product.

## Open questions

None blocking. Vague requests ("something to listen to music") rank badly, so
the tool description asks the LLM to name the kind of product.

## Verification (2026-12-26)

Unit and integration tests pass. The E2E tests with a real LLM have **not**
run since this change: the OpenRouter free daily quota was used up.

Update: the E2E tests later passed with the local Ollama model.

## References

- [pgvector](https://github.com/pgvector/pgvector) — `<=>` is cosine distance
- [multilingual-e5-small](https://huggingface.co/intfloat/multilingual-e5-small) — requires `query: ` / `passage: ` prefixes
- [Transformers.js](https://huggingface.co/docs/transformers.js)
