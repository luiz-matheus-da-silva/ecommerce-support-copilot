# Spec 03 — Tool calling

**Status:** ⚪ Implemented
**Related sprint:** [Sprint 03](../sprints/sprint-03-tool-calling.md)

## Problem

See the sprint. In short: today the **graph** decides the route
(`identifyIntentNode` → `orderStatusNode`), never the LLM — that doesn't
scale past 1–2 fixed intents.

**Found while researching this spec, not part of the problem above, but
blocking it regardless:** the model currently configured
(`arcee-ai/trinity-large-preview:free`) no longer exists on OpenRouter —
`GET /api/v1/model/arcee-ai/trinity-large-preview:free` returns 404. Fixed
already, ahead of this spec, by making the model list env-driven
(`OPENROUTER_MODELS`) and pointing it at two models confirmed live AND
tool-calling-capable on 2026-12-26 (see References). This was a real
pre-existing bug independent of tool calling — every real LLM call has been
silently hitting a dead model id.

## Goal and non-goal

- **Goal:** the LLM decides, per message, whether to call `get_order_status`
  or `search_products`, loops on tool results if needed, then writes the
  final reply itself — no fixed routing node deciding for it.
- **Non-goal:** semantic/vector product search. `search_products` in this
  sprint is a literal `ILIKE` match on name/category — real semantic search
  is Phase 4 (RAG), which needs embeddings infrastructure this sprint
  doesn't build.
- **Non-goal:** multi-agent/subgraphs (Phase 5). One agent loop, not several
  specialized ones.
- **Non-goal:** rewriting `require_parameters` enforcement logic beyond a
  single `provider.require_parameters: true` request flag — see Decision 2.

## Decision

### 1. Hand-built agent loop (Node/Edge), not `createAgent`

| Option | What it means | Verdict |
|---|---|---|
| A — Hand-built: a `agent` node (model + bound tools) and a `tools` node, wired with a conditional edge that loops back until the model stops requesting tools | More code, but keeps the explicit, teachable LangGraph primitives this project has used since Phase 1 | ✅ Chosen |
| B — `createAgent({ model, tools, checkpointer })` | LangChain.js's own ready-made agent loop — confirmed to accept `tools` and `checkpointer` directly | ❌ Faster to write, but turns the graph into a black box — against this project's own learning objective (README: "understand the problem... not just call a library") |

### 2. Model must actually support tool calling — enforced, not hoped for

OpenRouter confirmed (`docs/features/tool-calling`): with
`provider.require_parameters` left at its default (`false`), `tools` is
only a *soft* preference — "if none of a model's providers support the
parameter, the request is still routed to that model and the parameter is
ignored." That would make the agent loop silently never call a tool, with
no error, which is worse than failing loudly. Setting
`provider.require_parameters: true` makes it a hard requirement instead.

| Option | What it means | Verdict |
|---|---|---|
| A — `require_parameters: true` for the tool-calling request | OpenRouter refuses to route to a provider that can't honor `tools`, confirmed by the docs | ✅ Chosen |
| B — Leave it at the default | Tools silently ignored on an incompatible provider — exactly the dead-model-shaped bug this spec already found once | ❌ |

### 3. A new, narrow port for tool-calling — not an extra method on `LLMPort`

`LLMPort.generateStructured` and a tool-calling call are different shapes
(one validates a final answer against a schema; the other returns either a
final answer OR a list of tool-call requests to execute). Same ISP
reasoning already applied to `OrderRepositoryPort` in this project: one port
per actual capability, not one bigger interface.

| Option | What it means | Verdict |
|---|---|---|
| A — New `ToolCallingPort` (`features/chat/ports/`), implemented by a new adapter method on `OpenRouterLLMAdapter` | Keeps `LLMPort` unchanged for the nodes that only need structured output (`identifyIntentNode`'s successor, if kept) | ✅ Chosen |
| B — Add a second method to `LLMPort` | Every consumer of `LLMPort` would see a method it doesn't use | ❌ ISP violation, same shape of mistake already fixed once this session |

### 4. The two tools

| Tool | Wraps | New port needed? |
|---|---|---|
| `get_order_status` | `OrderLookupPort.findByNumber` (already exists) | No |
| `search_products` | A new `ProductSearchPort.searchByTerm(term, limit)` — `ILIKE` on name/category | Yes — new port + `PrismaProductRepository` gains this method alongside its existing `listPaginated` |

Both tool argument schemas are Zod (`{ orderNumber: z.string() }`,
`{ query: z.string() }`) — validated before the port is ever called, same
rule as every other boundary in this backend (RNF02).

## Detailed design

**New dependencies:** none — `tool()` (tool definitions) and `.bindTools()`
(on `ChatOpenAI`) are already available through `langchain` /
`@langchain/openai`, both already installed.

**New files:**
- `backend/src/application/features/chat/ports/ToolCallingPort.ts`
- `backend/src/application/features/chat/ports/ProductSearchPort.ts`
- `backend/src/application/features/chat/tools/getOrderStatusTool.ts`
- `backend/src/application/features/chat/tools/searchProductsTool.ts`
- `backend/src/application/features/chat/nodes/agentNode.ts` (replaces `identifyIntentNode`/`orderStatusNode`/`messageGeneratorNode` for this flow)
- `backend/src/application/features/chat/nodes/toolsNode.ts` (executes whatever the agent node requested)

**Changed files:**
- `backend/src/infrastructure/ai/OpenRouterLLMAdapter.ts` — implements `ToolCallingPort` alongside `LLMPort`.
- `backend/src/infrastructure/persistence/prisma/PrismaProductRepository.ts` — implements the new `ProductSearchPort` too.
- `backend/src/application/features/chat/graph.ts` — new shape:
  ```
  START → agent → (conditional: tool_calls present?) → tools → agent (loop)
                                                  └ no → END
  ```
- `backend/src/main/config.ts` / `.env` / `.env.example` — **done already**, see Problem.

**API contract:** unchanged (`POST /chat` keeps `{ question, sessionId, locale }` → `{ reply }`). Tool calling is entirely internal to the graph.

**Locale handling:** the current `messageGeneratorNode`'s "respond in
`<language>`" instruction moves into the `agent` node's system prompt,
since there's no longer a separate final-message-generation step — the
agent writes the reply itself once it stops requesting tools.

Changed after implementation: the reply follows the language of the
customer's last message. The `<language>` from the switcher is only the
fallback, and also picks the hardcoded error reply.

## Test plan

- Unit — `search_products`/`get_order_status` Zod schemas reject a
  malformed tool-call argument (e.g. missing `orderNumber`) without
  throwing an unhandled exception.
- Unit — the `tools` node, given a mocked `ProductSearchPort`/`OrderLookupPort`,
  executes the right port method for the right tool name.
- E2E — "what's the status of order ORD-000123" → `get_order_status` is
  actually invoked (needs a real `OPENROUTER_API_KEY` — same caveat as
  Spec 02's memory test).
- E2E — "do you have bluetooth headphones" → `search_products` is invoked.
- E2E — both tools called across one multi-turn conversation (same
  `sessionId`), satisfying the sprint's "at least two different tools" bar.

## Resolved during implementation

- `bindTools()` through OpenRouter **does** produce a correct
  `AIMessage.tool_calls` (smoke test and E2E with free models).
- Free models are often rate-limited upstream (`429`): both default models
  were on 2026-12-26. E2E ran with
  `OPENROUTER_MODELS=nvidia/nemotron-3.5-lightning:free,nvidia/nemotron-3.5-super-vl:free`.
- The catalog is in Portuguese and the search is literal, so the tool
  description tells the model to search with a Portuguese keyword. `ILIKE`
  still requires matching accents.
- Tool results are an allow-list (no customer name or internal ids), since
  they go to the LLM provider and into the checkpoint.
- At most 4 tool rounds per customer message (`MAX_TOOL_ROUNDS`).
- `LLMPort` was kept, as Decision 3 says, but no node uses it now.
- Not verified: the error returned when `require_parameters: true` finds no
  provider. `strict` was left off.

## References

- [OpenRouter — Tool calling](https://openrouter.ai/docs/features/tool-calling) — request/response shape, `tools` must be sent on every request, OpenRouter "makes a best effort" to route to a tool-capable provider
- [OpenRouter — Provider selection / `require_parameters`](https://openrouter.ai/docs/guides/routing/provider-selection)
- [OpenRouter — Models & `supported_parameters` filter](https://openrouter.ai/docs/guides/overview/models) — `GET /api/v1/models?supported_parameters=tools`
- [LangChain.js — ChatOpenAI integration](https://docs.langchain.com/oss/javascript/integrations/chat/openai) — `configuration.baseURL`, `.bindTools()`
- [LangChain.js — Tools](https://docs.langchain.com/oss/javascript/langchain/tools) — `tool(func, { name, description, schema })`
