# RecallLoop

**Diagnostic Active-Recall & Socratic Mastery Engine** — turn study notes or PDFs into source-cited diagnostic quizzes, catch high-confidence misconceptions, learn via 2-stage streaming Socratic hints, and close weak spots with targeted retest loops.

> **Status:** MVP implementation complete (Phases 1–4 + Playwright E2E suite & GitHub Actions CI). Verified locally with `typecheck`, `lint`, `vitest` (39/39 passing), and `next build` under `LLM_MOCK_MODE=true`. Live Playwright CI run, PostgreSQL provisioning (Neon/Supabase), live LLM gateway smoke testing, and Vercel deployment are the remaining rollout steps.

## Why RecallLoop?

Generic AI study wrappers hand out direct answers immediately and forget what you got wrong. RecallLoop treats studying as a closed feedback loop:

- **Zero-Friction Onboarding:** HMAC-signed `httpOnly` guest sessions backed by PostgreSQL + 3 curated samples (Indonesian UTBK Biology, Macroeconomics, Algorithms & Data Structures).
- **Grounded Diagnostic Quizzes:** Every question carries a programmatically verified `sourceQuote` checked via exact + bigram-gated containment against your study text.
- **Misconception Detection:** Mandatory `Sure` / `Unsure` Confidence Self-Check flags high-confidence wrong answers (`wrong + sure`).
- **2-Stage Streaming Socratic Tutor:** Streams progressive Stage 1 → Stage 2 guiding hints via SSE before revealing the answer and verified citation.
- **Deterministic Mastery Loop:** Pure TypeScript EMA scoring (`src/lib/domain/mastery.ts`) executed inside PostgreSQL transactions with row locking (`FOR UPDATE`), driving 1-click **"Retest Weak Concepts"** rounds.
- **Production LLM Guardrails:** Fence stripping, balanced JSON extraction, strict Zod v4 validation, >50% grounding failure repair retry, automatic fallback model switching, rate limiting, and a deterministic `LLM_MOCK_MODE` adapter.

## Architecture

```mermaid
flowchart LR
  User["Browser (Next.js App Router)"] --> Home["/ Ingestion Hub"]
  User --> Quiz["/study/[id] Quiz Runner"]
  User --> Dash["/study/[id]/dashboard"]
  Home --> API["REST + SSE Route Handlers"]
  Quiz --> API
  Dash --> API
  API --> Session["HMAC Signed Cookie + Rate Limit"]
  API --> PDF["PDF Magic Bytes + unpdf Extractor"]
  API --> LLM["OpenAI-Compatible Gateway\n(Primary + Repair + Fallback / Mock)"]
  API --> Domain["Pure Domain Logic\n(mastery.ts & grounding.ts)"]
  API --> DB[("PostgreSQL + Drizzle ORM\n7 Relational Tables")]
```

## Tech Stack

- **Framework:** Next.js 16 (App Router, Turbopack), React 19, TypeScript 5 (`strict` + `noUncheckedIndexedAccess`), Tailwind CSS v4
- **Database:** PostgreSQL (Neon / Supabase / Local) + Drizzle ORM (`pg`)
- **AI Gateway:** OpenAI-compatible `/chat/completions` (`hive/deepseek-ai/deepseek-v4.1-flash-1214` primary, `hive/zai-org/glm-5.3-flash` fallback, optional tertiary) + Zod v4 + SSE Streaming
- **Ingestion:** `unpdf` pure-JS PDF text extraction with `%PDF-` magic-byte check and scanned-PDF rejection
- **Testing & CI:** Vitest (39 unit tests), Playwright E2E (`LLM_MOCK_MODE=true`), GitHub Actions with `postgres:16-alpine` service container

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local` and configure:
   ```env
   DATABASE_URL="postgresql://postgres:postgres@127.0.0.1:5432/recall_loop"
   SESSION_SECRET="replace-with-at-least-32-random-hex-chars"
   LLM_BASE_URL="https://your-gateway-url/v1"
   LLM_API_KEY="your-api-key"
   LLM_MODEL="hive/deepseek-ai/deepseek-v4.1-flash-1214"
   LLM_FALLBACK_MODEL="hive/zai-org/glm-5.3-flash"
   LLM_MOCK_MODE="true"
   ```
3. Push schema (or run generated migrations):
   ```bash
   npm run db:push
   ```
4. Run the development server:
   ```bash
   npm run dev
   ```

## Verification Scripts

| Command | Purpose |
|---|---|
| `npm run typecheck` | Strict TypeScript check (`tsc --noEmit`) |
| `npm run lint` | ESLint flat config (`next/core-web-vitals` + `typescript`) |
| `npm run test` | Vitest unit tests (mastery math, grounding, LLM guardrails, PDF, security, answer secrecy) |
| `npm run build` | Production Next.js Turbopack build |
| `npm run test:e2e` | Playwright E2E suite under `LLM_MOCK_MODE=true` (requires live PostgreSQL via `DATABASE_URL`) |

## Key Documents

- [`PRD.md`](./PRD.md) — Product requirements, relational schema, mastery math, LLM guardrails, and API contract.
- [`AGENTS.md`](./AGENTS.md) — Coding-agent workflow rules (strict 1-file-per-commit discipline) and QA gates.
- [`ENGINEERING.md`](./ENGINEERING.md) — Architecture decisions, real root-cause bug log, and AI-agent code review overrides.
- [`.env.example`](./.env.example) — Required environment variables template.
