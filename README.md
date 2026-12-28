# RecallLoop

**Diagnostic Active-Recall & Socratic Mastery Engine** — turn study notes or PDFs into source-cited diagnostic quizzes, catch high-confidence misconceptions, learn via 2-stage streaming Socratic hints, and close weak spots with targeted retest loops.

> **Status:** Scaffolding initialized. Full implementation is tracked against [`PRD.md`](./PRD.md) under the engineering contract in [`AGENTS.md`](./AGENTS.md).

## Why RecallLoop?

Generic AI study wrappers hand out answers immediately and forget what you got wrong. RecallLoop treats studying as an engineering feedback loop:
- **Zero-Friction Tryout:** Guest-first signed sessions persisted in PostgreSQL + 3 built-in sample notes (Indonesian UTBK Biology, Macroeconomics, Algorithms & Data Structures).
- **Grounded Diagnostic Quizzes:** Every question carries a programmatically verified `sourceQuote` extracted from your material.
- **Misconception Detection:** Pairs answers with a Confidence Self-Check (`Sure` / `Unsure`) to surface dangerous high-confidence wrong answers.
- **2-Stage Streaming Socratic Tutor:** Guides reasoning progressively via SSE before revealing the answer and source citation.
- **Deterministic Mastery Loop:** Transactional PostgreSQL concept mastery (`0–100%`) driving 1-click **"Retest Weak Concepts"** rounds.
- **Production LLM Guardrails:** Fence stripping, strict Zod validation, quote grounding checks, 1x repair retry, automatic fallback model switching, and rate limiting.

## Key Documents

- [`PRD.md`](./PRD.md) — Full Product Requirements, Data Model, Mastery Math, LLM Guardrails, and API Contract.
- [`AGENTS.md`](./AGENTS.md) — Coding-agent workflow rules (including strict atomic 1-file-per-commit policy) and QA gates.
- [`ENGINEERING.md`](./ENGINEERING.md) — Architecture decision records, live root-cause bug log, and AI-agent code review notes.
- [`.env.example`](./.env.example) — Required environment variables for PostgreSQL and the OpenAI-compatible LLM gateway.

## Tech Stack

- **Framework:** Next.js (App Router), React, TypeScript (`strict`), Tailwind CSS
- **Database:** PostgreSQL (Neon / Supabase) + Drizzle ORM
- **AI Layer:** OpenAI-compatible LLM Gateway (`hive/deepseek-ai/deepseek-v4.1-flash-1214` primary, `hive/zai-org/glm-5.3-flash` fallback) + Zod Guardrails + SSE Streaming
- **Testing & CI:** Vitest (unit), Playwright (E2E with `LLM_MOCK_MODE=true`), GitHub Actions
- **Deployment:** Vercel
