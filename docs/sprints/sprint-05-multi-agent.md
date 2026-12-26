# Sprint 05 — Multi-agent

**Status:** 🟡 E2E run pending

## Problem

As the number of intents grows (orders, returns, catalog, complaints), a
single graph becomes large and hard to maintain — every new intent adds
complexity to all existing nodes. We need to isolate each domain into its own
specialized subgraph, testable on its own.

## Expected delivery

- [x] A "supervisor" node that decides which subgraph to call for each
      message
- [x] At least 2 specialized subgraphs (e.g. an orders subgraph, a returns
      subgraph)
- [x] Each subgraph is testable in isolation, without depending on the others
- [ ] E2E test covering at least two intents routed to different subgraphs (written, not yet run against a real LLM)

## Depends on

- [Sprint 04](./sprint-04-rag-catalog.md) — catalog/RAG becomes one of the
  specialized subgraphs
