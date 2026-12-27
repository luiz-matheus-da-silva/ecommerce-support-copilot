# Specs — spec-driven development

This project follows **spec-driven development**: the technical decision
(the **design**) is written and reviewed BEFORE the code, not after. Code
only starts once the spec is `Approved`.

## Why, and how this fits with `docs/sprints/`

The two documents answer different questions:

| Folder | Question it answers | How often it changes |
|---|---|---|
| [`docs/sprints/`](../sprints/) | **What**: which business problem, what is the expected delivery (acceptance criteria) | Rarely — it's the "contract" with the roadmap |
| `docs/specs/` (here) | **How**: which technical decision, which files change, what's the API/data contract, what's the test plan | Can change more — this is where the technical question gets resolved in writing before coding |

A sprint might not need a spec (a trivial change, no open decision). A spec
always points to a sprint — it never exists "loose".

## A spec's lifecycle

```text
Draft → Reviewed → Approved → Implemented
```

- **Draft**: first version, may have unanswered open questions.
- **Reviewed**: Luiz read it and commented/asked for changes.
- **Approved**: decision locked — implementation can start.
- **Implemented**: the code already reflects the spec (if it drifts, the
  spec gets updated before moving on — it never stays stale, "lying").

No code for a sprint is written before its matching spec is at least
`Approved`.

## Specs

| # | Spec | Sprint | Status |
|---|---|---|---|
| [02](./02-persistent-memory.md) | Persistent conversation memory | [Sprint 02](../sprints/sprint-02-persistent-memory.md) | ⚪ Implemented |
| [03](./03-tool-calling.md) | Tool calling | [Sprint 03](../sprints/sprint-03-tool-calling.md) | ⚪ Implemented |
| [04](./04-rag-catalog.md) | Catalog RAG | [Sprint 04](../sprints/sprint-04-rag-catalog.md) | ⚪ Implemented |
| [05](./05-multi-agent.md) | Multi-agent | [Sprint 05](../sprints/sprint-05-multi-agent.md) | ⚪ Implemented |
| [06](./06-human-in-the-loop.md) | Human-in-the-loop and security baseline | [Sprint 06](../sprints/sprint-06-human-in-the-loop.md) | ⚪ Implemented |
| [07](./07-guardrails.md) | Output guardrails and structured output | [Sprint 07](../sprints/sprint-07-guardrails.md) | ⚪ Implemented |
| [08](./08-payments-deliveries.md) | Payments and deliveries | [Sprint 08](../sprints/sprint-08-payments-deliveries.md) | ⚪ Implemented |
| [09](./09-serious-complaints.md) | Serious complaints and human approval | [Sprint 09](../sprints/sprint-09-serious-complaints.md) | ⚪ Implemented |

## Template

Every new spec starts from [`TEMPLATE.md`](./TEMPLATE.md) — don't write one
from scratch with a different structure, so all specs stay easy to compare.
