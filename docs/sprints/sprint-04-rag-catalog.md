# Sprint 04 — Catalog RAG

**Status:** 🔜 Planned

## Problem

The customer cannot ask questions about the catalog ("do you have a
mechanical keyboard?", "how much is the 15" i5 Notebook?"), because the
system today only knows how to answer about existing orders. Searching this
"by hand" (an exact SQL query by name) does not scale for natural-language
questions.

## Expected delivery

- [ ] Product embeddings generated and stored (`pgvector`, extension already
      installed in the database since Sprint 01)
- [ ] Similarity search returning the most relevant products for the
      customer's question
- [ ] New graph node that uses the search result to answer (RAG =
      Retrieval-Augmented Generation)
- [ ] E2E test with a natural-language catalog question returning the
      correct product

## Depends on

- [Sprint 03](./sprint-03-tool-calling.md) — ideally the catalog search also
  becomes a tool, not a separate path
