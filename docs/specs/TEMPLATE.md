<!--
  Copy this file to NN-short-name.md (NN = the related sprint's number).
  Delete this comment and fill in every section. A section with nothing new
  to say becomes "N/A — <why>", it never stays blank.
-->

# Spec NN — <Short title>

**Status:** 🟡 Draft <!-- Draft | 🔵 Reviewed | 🟢 Approved | ⚪ Implemented -->
**Related sprint:** [Sprint NN](../sprints/sprint-NN-name.md)

## Problem

(2–4 lines. You can point to the sprint instead of repeating everything —
the focus here is the technical decision, not the business problem again.)

## Goal and non-goal

- **Goal:** what this spec solves.
- **Non-goal:** what is deliberately left out (avoids scope creep and makes
  clear to the next sprint what was not decided here).

## Decision

If there was more than one possible path, show the options and which one
was chosen and why — the "why" matters more than the option itself.

| Option | What it means | Verdict |
|---|---|---|
| A | ... | ✅ Chosen |
| B | ... | ❌ Reason |

## Detailed design

- New files / changed files (a plain list, not a diagram).
- API contract, if it changes (request/response).
- Schema/data change, if any.
- Any new dependency (package name — **verified**, never guessed).

## Test plan

Which cases (E2E/unit) prove the spec was implemented correctly — writing
this BEFORE coding helps spot a gap in the decision.

## Open questions

Anything not confirmed yet (an external API, a library, a decision still
missing Luiz's sign-off). A spec can stay `Draft` with this non-empty — that
is not a reason to stall writing it, it's a reason not to move it to
`Approved` yet.

## References

Links to official docs, ADRs, or relevant files from
`prompts/typescript/langgraph/`.
