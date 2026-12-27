# Sprint 04 — Catalog RAG

**Status:** ✅ Done

## Problem

The customer cannot ask questions about the catalog ("do you have a
mechanical keyboard?", "how much is the 15" i5 Notebook?"), because the
system today only knows how to answer about existing orders. Searching this
"by hand" (an exact SQL query by name) does not scale for natural-language
questions.

## Expected delivery

- [x] Product embeddings generated and stored (`pgvector`, extension already
      installed in the database since Sprint 01)
- [x] Similarity search returning the most relevant products for the
      customer's question
- [x] The answer is written from the search result (RAG =
      Retrieval-Augmented Generation), through the `search_products` tool
      rather than a new graph node (see Spec 04)
- [x] E2E test with a natural-language catalog question returning the
      correct product (run with the local Ollama model)

## Depends on

- [Sprint 03](./sprint-03-tool-calling.md) — ideally the catalog search also
  becomes a tool, not a separate path
