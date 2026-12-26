# Ecommerce Support Copilot

Copiloto de atendimento ao cliente para e-commerce: um chatbot que hoje consulta
status de pedidos e, conforme o roadmap abaixo evolui, passa a lidar com
devoluções, dúvidas de catálogo (RAG), reclamações com aprovação humana e
guardrails de segurança.

Este é um projeto de estudo (LangGraph, Clean Architecture, SOLID e prompt
engineering), evolução direta de um projeto anterior de agendamento médico —
aqui a arquitetura foi formalizada em camadas explícitas e o domínio trocado
para e-commerce, num escopo deliberadamente mais complexo.

## Objetivo de aprendizado

Ir além de "um nó de IA chama outro nó de IA" e praticar os conceitos que um
sistema de IA generativa em produção realmente exige:

1. Arquitetura em camadas (Clean Architecture) aplicada a um sistema com IA no meio
2. SOLID como guia de onde cada responsabilidade mora
3. Persistência real (Postgres) por trás de uma camada de IA
4. O caminho até multi-agente, RAG, tool calling, memória e human-in-the-loop —
   documentado e com a arquitetura já preparada para receber, mesmo antes de
   implementar

## Stack e por quê

### Backend

| Tecnologia | Papel | Por que essa escolha |
|---|---|---|
| **TypeScript + Node.js 24** | Linguagem/runtime | Node 24 roda `.ts` nativamente (strip de tipos), sem build step em dev — mesmo padrão do projeto anterior |
| **Fastify** | Framework HTTP | Mais rápido e com schema de validação nativo (JSON Schema) comparado ao Express; já era a escolha do projeto anterior |
| **LangChain + LangGraph** | Orquestração de IA | LangGraph modela o fluxo de atendimento como máquina de estados (nós + arestas condicionais), essencial para o roadmap de multi-agente/human-in-the-loop |
| **OpenRouter** | Acesso a modelos de LLM | Uma API só para vários modelos/provedores, com fallback automático |
| **Zod** | Validação e saída estruturada | Garante que a resposta da LLM bate com um schema, evitando parsing manual de texto livre |
| **Prisma** | ORM / migrations | Schema declarativo, migrations versionadas e seed integrados — bom equilíbrio entre produtividade e tipagem, sem exigir SQL manual para o escopo deste projeto |
| **PostgreSQL (`pgvector/pgvector`)** | Banco de dados | Relacional por natureza do domínio (pedidos, clientes, itens) e já preparado com a extensão `vector`, usada na Fase 4 (RAG), sem precisar trocar de imagem depois |
| **@faker-js/faker** | Geração de dados de teste | Popula o banco com uma base de dados grande e realista (ver seção "Banco de dados") |
| **node:test** | Testes | Nativo do Node, sem dependência extra; testes E2E reais (sem mocks de LLM), igual ao projeto anterior |

### Frontend

| Tecnologia | Papel | Por que essa escolha |
|---|---|---|
| **Vue 3 (Composition API) + Vite** | Framework de UI | Ver justificativa abaixo |
| **Pinia** | Estado global | Substituto oficial do Vuex, API mínima, só para guardar a lista de mensagens |
| **Tailwind CSS v4** | Estilo | Utilitário, zero CSS customizado para construir uma UI de chat simples |

**Vue faz sentido aqui?** Sim, e por um motivo específico: o escopo do front
é **uma única tela, um único widget de chat**. Vue 3 com `<script setup>` tem
menos boilerplate que React para esse tamanho de app (sem JSX, sem `useState`
espalhado, reatividade com `ref`/`computed` direta no template) e o Pinia
cobre a única necessidade de estado compartilhado (histórico de mensagens) sem
cerimônia. Não há necessidade de Vue Router (uma tela só) nem de um design
system complexo — por isso a arquitetura do front abaixo é propositalmente
enxuta. Se o escopo crescesse para múltiplas telas (login, histórico de
pedidos, painel admin), a escolha continuaria valendo, só ganhando Vue Router.

## Arquitetura do backend — Clean Architecture

```
src/
├── domain/            # Entidades e regras de negócio puras. ZERO dependência
│   │                  # de framework, banco ou IA. Não importa nada de fora
│   │                  # desta pasta.
│   ├── entities/       Order, Customer, Product
│   ├── value-objects/  Money, OrderStatus
│   └── errors/         DomainError e subclasses
│
├── application/       # Casos de uso e PORTAS (interfaces). Depende só de domain/.
│   │                  # Define O QUE o sistema faz, nunca COMO (isso é infra).
│   ├── ports/           LLMPort, OrderRepositoryPort, ConversationRepositoryPort
│   ├── chat/            grafo LangGraph (nós, prompts) — a orquestração do atendimento
│   └── use-cases/       SendChatMessageUseCase
│
├── infrastructure/     # Implementações concretas das portas. Depende de
│   │                  # application/ e domain/, nunca o contrário.
│   ├── ai/              OpenRouterLLMAdapter (implementa LLMPort)
│   └── persistence/     PrismaOrderRepository (implementa OrderRepositoryPort)
│
├── presentation/       # Adapters de entrada (HTTP). Traduz request/response
│   └── http/            para chamadas ao caso de uso — nenhuma regra de negócio aqui.
│
└── main/               # Composition Root: o único lugar que conhece TODAS as
                         # peças concretas e as conecta (Dependency Injection manual).
```

**Regra de dependência:** uma seta só pode apontar para dentro.
`presentation → application → domain` e `infrastructure → application → domain`.
`domain` não aponta para nada. Isso é o que permite, por exemplo, trocar
Postgres por outro banco, ou OpenRouter por outro provedor de LLM, sem tocar
em `domain/` nem em `application/chat/*`.

### SOLID aplicado (não como teoria solta — onde cada letra aparece no código)

- **S — Single Responsibility**: cada nó do grafo (`identifyIntentNode`,
  `orderStatusNode`, `messageGeneratorNode`) faz uma única coisa. O
  `PrismaOrderRepository` só sabe buscar pedido; não gera mensagem, não decide
  rota.
- **O — Open/Closed**: adicionar uma nova intenção (ex.: `return_refund` na
  Fase 4) significa criar um novo nó e registrá-lo no grafo — os nós
  existentes não mudam.
- **L — Liskov Substitution**: qualquer implementação de `OrderRepositoryPort`
  (Prisma, um mock em memória para teste, uma futura API externa) pode
  substituir a outra sem quebrar `orderStatusNode`.
- **I — Interface Segregation**: `OrderRepositoryPort` só tem o método que o
  caso de uso atual precisa (`findByNumber`) — não existe um
  `RepositoryPort` genérico de CRUD completo.
- **D — Dependency Inversion**: `application/chat/graph.ts` depende de
  `LLMPort`/`OrderRepositoryPort` (abstrações), nunca de
  `OpenRouterLLMAdapter`/`PrismaOrderRepository` diretamente. Quem decide a
  implementação concreta é `main/container.ts`.

## Arquitetura do frontend

```
frontend/src/
├── types/        Tipos compartilhados (ChatMessage, SendMessageResponse)
├── services/      Camada de acesso à API — ChatApiPort (interface) +
│                  HttpChatApiService (implementação via fetch). Trocar REST
│                  por WebSocket/SSE no futuro = nova classe, zero mudança
│                  nos componentes.
├── stores/        Pinia — única fonte de verdade do estado da conversa
├── composables/    useChat() — ponte entre componentes e store
└── components/     ChatWindow, MessageBubble, MessageComposer, TypingIndicator
                    (cada um com uma única responsabilidade visual)
```

Mesma lógica de inversão de dependência do backend, adaptada: componentes
Vue nunca chamam `fetch` diretamente nem importam a store sem passar pelo
composable.

## Modelo de dados

```
Customer 1───N Order 1───N OrderItem N───1 Product
Customer 1───N Conversation 1───N Message        (reservado para a Fase 2)
```

- **Customer**: id, name, email (único), phone
- **Product**: id, sku (único), name, description, category, priceCents, stock
- **Order**: id, number (único, ex. `ORD-000123`), status, customerId, totalCents
- **OrderItem**: id, orderId, productId, productName (congelado no momento da compra), quantity, unitPriceCents
- **Conversation** / **Message**: tabelas já existentes no schema, mas sem uso
  até a Fase 2 (memória persistente) — ver `prisma/schema.prisma`

Valores monetários são sempre armazenados em **centavos (inteiro)**, nunca em
float, para evitar erros de arredondamento.

## Banco de dados e massa de testes

O banco sobe via Docker (`pgvector/pgvector:pg16` — Postgres com a extensão
`vector` já instalada, usada a partir da Fase 4).

O script `backend/prisma/seed.ts` gera uma base realista em português do
Brasil (via `@faker-js/faker`, locale `pt_BR`):

- ~250 produtos em 10 categorias
- ~300 clientes
- ~4.000 pedidos
- ~10.000 itens de pedido

Isso dá volume suficiente para testar consultas reais, não só "3 registros
fixos" — e serve de base para as próximas fases (ex.: embeddings de produtos
na Fase 4 usam esse mesmo catálogo).

## Requisitos funcionais

| # | Requisito | Status |
|---|---|---|
| RF01 | O cliente pode enviar uma mensagem em linguagem natural via chat | ✅ Fase 1 |
| RF02 | O sistema identifica se a intenção é consultar status de pedido ou outra coisa | ✅ Fase 1 |
| RF03 | O sistema consulta o status real de um pedido pelo número | ✅ Fase 1 |
| RF04 | O sistema responde em linguagem natural, em português | ✅ Fase 1 |
| RF05 | O sistema mantém o contexto da conversa entre várias mensagens | ⏳ Fase 2 |
| RF06 | O sistema pode decidir chamar ferramentas (tools) para buscar dados | ⏳ Fase 3 |
| RF07 | O cliente pode tirar dúvidas sobre produtos do catálogo | ⏳ Fase 4 |
| RF08 | O cliente pode solicitar devolução/reembolso | ⏳ Fase 5 |
| RF09 | Reclamações graves ou reembolsos de alto valor exigem aprovação humana | ⏳ Fase 6 |
| RF10 | Toda resposta gerada passa por uma validação de segurança/conteúdo antes de ser enviada | ⏳ Fase 7 |

## Requisitos não funcionais

| # | Requisito |
|---|---|
| RNF01 | Arquitetura em camadas (Clean Architecture), com regra de dependência unidirecional |
| RNF02 | Nenhuma lógica de negócio decidida exclusivamente pela LLM — toda ação que persiste dado passa por validação de código (Zod) antes de executar |
| RNF03 | Qualquer provedor de LLM ou banco de dados deve ser substituível sem alterar `domain/` ou `application/chat/*` (ver portas) |
| RNF04 | Testes E2E reais (sem mocks de LLM), para validar prompt + schema + grafo juntos |
| RNF05 | Front-end consome apenas a API HTTP do backend — nenhuma chamada direta a LLM ou banco pelo front |

## Roadmap — "o caminho" dos próximos conceitos

Cada fase introduz **um conceito novo de cada vez**, nessa ordem porque cada
um depende do anterior fazer sentido primeiro.

- [x] **Fase 1 — Fundação**: Clean Architecture, roteamento por intenção,
  consulta real a Postgres, chat sem memória (igual ao projeto de agendamento
  médico original)
- [ ] **Fase 2 — Memória persistente**: checkpointer do LangGraph +
  `thread_id`, para o chat lembrar mensagens anteriores da mesma conversa
  (`ConversationRepositoryPort` já existe, aguardando implementação)
- [ ] **Fase 3 — Tool calling**: a LLM passa a decidir *quando* chamar uma
  ferramenta (ex.: buscar status de pedido), em vez do grafo decidir por ela
- [ ] **Fase 4 — RAG de catálogo**: embeddings dos produtos (pgvector) +
  busca por similaridade, para responder perguntas sobre o catálogo
- [ ] **Fase 5 — Multi-agente**: cada intenção (pedidos, devoluções,
  catálogo) vira um subgrafo especializado, orquestrado por um nó
  "supervisor"
- [ ] **Fase 6 — Human-in-the-loop**: `interrupt()` do LangGraph pausa o
  fluxo em reclamações graves/reembolsos de alto valor, esperando aprovação
  humana
- [ ] **Fase 7 — Guardrails de saída**: nó final que valida a resposta da
  LLM antes de enviar (vazamento de dado sensível, tom, promessas indevidas)

## Decisões de arquitetura (e o que foi descartado de propósito)

- **Sem framework de DI (InversifyJS, tsyringe)**: a injeção de dependência é
  manual, em `main/container.ts`. Para o tamanho atual do projeto, um
  container automático seria complexidade sem benefício real — reavaliar se
  o número de dependências crescer muito nas próximas fases.
- **Sem enum do TypeScript e sem "parameter properties"**: `enum` e
  `constructor(private readonly x: T)` são açúcar sintático que gera código
  JS na compilação — o Node só faz *strip* de tipos (sem transformação), por
  isso usamos union types (`OrderStatus`) e atribuição explícita no
  construtor (`this.x = x`) em vez desses recursos.
- **Prisma em vez de SQL puro ou Drizzle**: migrations e seed integrados
  reduzem fricção para o objetivo de aprendizado ser IA/arquitetura, não
  gerenciamento de schema.

## Como rodar

Pré-requisitos: Node.js ≥ 24, Docker, uma chave da OpenRouter.

```bash
# 1. Instalar dependências (backend + frontend, via npm workspaces)
npm install

# 2. Subir o Postgres
npm run db:up

# 3. Configurar variáveis de ambiente
cp backend/.env.example backend/.env
# edite backend/.env e coloque sua OPENROUTER_API_KEY

# 4. Rodar as migrations e popular o banco
npm run db:migrate
npm run db:seed

# 5. Subir o backend
npm run dev:backend

# 6. Em outro terminal, subir o frontend
npm run dev:frontend
```

Acesse `http://localhost:5173` para o chat e `http://localhost:8080` (Adminer)
para inspecionar o banco.

## Scripts disponíveis (raiz)

| Script | O que faz |
|---|---|
| `npm run db:up` / `db:down` | Sobe/derruba o Postgres via Docker |
| `npm run db:migrate` | Aplica as migrations do Prisma |
| `npm run db:seed` | Popula o banco com milhares de registros de teste |
| `npm run dev:backend` | Sobe a API Fastify em modo watch |
| `npm run dev:frontend` | Sobe o front Vite em modo dev |
| `npm run test:backend` | Roda os testes E2E do backend |

## Licença

MIT
