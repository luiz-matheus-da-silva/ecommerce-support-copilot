# Spec 09 — Serious complaints and human approval

**Status:** ⚪ Implemented
**Related sprint:** [Sprint 09](../sprints/sprint-09-serious-complaints.md)

## Problem

See the sprint.

## Goal and non-goal

- **Goal:** detect serious complaints and put them in front of a person.
- **Non-goal:** a staff UI, notifying staff, replying to the customer after the
  decision, sentiment analysis.

## Decision

### 1. What is serious

| Category | Meaning | Not included |
|---|---|---|
| `safety` | Someone hurt, or a dangerous product (fire, shock, explosion) | A product that just stopped working |
| `legal` | Legal or consumer-protection action (lawyer, lawsuit, Procon) | Anger |
| `fraud` | Unrecognized or duplicated charge, fraud accusation | An ordinary refund request |

### 2. Code is the floor, the model only adds

Regular expressions catch unmistakable wording. A model with structured output
(`{ category, language }`, few-shot prompt) catches the rest. Either one
escalates, so the model can never dismiss what the code caught. With the model
down, the code rules still work.

### 3. A first node with a fixed reply

`triage` runs before the supervisor. An escalated message gets a fixed text in
the customer's language and ends there: no specialist writes about it. While a
complaint of that category is pending in the session, later messages follow the
normal flow, so the customer can still ask for a return.

A return whose reason matches the code rules is never auto-approved.

### 4. Same human review as returns

`ReturnReviewService`'s graph became `shared/HumanReview`, used by both queues:
one `interrupt()` run per item (`complaint-review-<id>`), opened after the chat
turn. The id now comes from the thread id, so reviews paused before this change
still resume.

## Detailed design

- **New:** `nodes/triageNode.ts`, `prompts/v1/triage.ts`,
  `domain/entities/Complaint.ts`, `features/complaints/`,
  `PrismaComplaintRepository`, `routes/staffComplaints.route.ts`.
- **API:** `GET /staff/complaints`, `POST /staff/complaints/:id/decision`
  `{ "decision": "accepted" | "dismissed" }`, same staff key as returns.
- **Schema:** table `complaints`. The order number is what the customer typed,
  not a foreign key.
- **Cost:** one extra model call per message, except a bare order number.

## Test plan

- Unit: each category and the near misses, triage with the model agreeing,
  disagreeing and down, pending deduplication, save failure, the paused review.
- E2E: triage of wording the rules don't know, and the whole path over HTTP.

## Verification (2026-12-27)

Unit and E2E tests pass, the E2E ones with the local Ollama model
(`qwen3.5:4b`). Not run against OpenRouter.

## Open questions

- A negated threat ("I will not call a lawyer") also escalates. A person
  dismisses it: cheaper than missing a real one.
