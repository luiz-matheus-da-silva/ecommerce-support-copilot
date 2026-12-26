# Sprint 03 — Tool calling

**Status:** 🔜 Planned

## Problem

Today, the **graph** decides the route (`identifyIntentNode` →
`orderStatusNode`), not the LLM. This works for 1–2 fixed intents, but it
does not scale: every new capability (searching a product, checking a
coupon, etc.) means rewriting the routing logic by hand. We need the LLM
itself to decide, dynamically, when and which tool to call.

## Expected delivery

- [ ] At least 2 real tools registered with the LLM (e.g. `getOrderStatus`,
      `searchProduct`)
- [ ] The LLM picks the right tool based on the customer's question, with no
      fixed routing node deciding for it
- [ ] Tool input validated with Zod before it runs — never blindly trust what
      the LLM asks to call
- [ ] E2E test covering at least two different tools

## Depends on

- [Sprint 02](./sprint-02-persistent-memory.md) — ideally already with
  memory, so the LLM can chain tools across the same conversation
