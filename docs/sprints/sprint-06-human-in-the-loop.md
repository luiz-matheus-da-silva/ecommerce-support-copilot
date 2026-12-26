# Sprint 06 — Human-in-the-loop

**Status:** 🔜 Planned

## Problem

Today, any sensitive action would run with no human review. For serious
complaints or high-value refunds, this is a real business risk — we need a
pause point where a person approves the action before the system carries it
out.

## Expected delivery

- [ ] LangGraph's `interrupt()` used to pause the flow on sensitive cases
      (e.g. a refund above a configurable value)
- [ ] A mechanism for a person to resume the flow (approve or reject)
- [ ] An objective, configurable rule for what counts as a "sensitive case" —
      the LLM never decides this alone
- [ ] E2E test simulating both paths: approval and rejection

## Depends on

- [Sprint 05](./sprint-05-multi-agent.md) — the returns/complaints subgraph
  is where `interrupt()` fits in
