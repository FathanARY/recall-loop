# AGENTS.md — Coding Agent Operating Contract for RecallLoop

This repository is engineered with high-rigor AI-assisted development. Every coding agent working in this repository MUST follow these rules strictly.

---

## 1. MANDATORY GIT WORKFLOW — Commit After EVERY Single File Change

**Non-Negotiable Rule:** Every time you create, modify, rename, or delete a file, you MUST immediately stage and commit **that single file** before making changes to any other file.

### Exact Commit Procedure
1. Make your change to **one file** (e.g., `src/lib/domain/mastery.ts`).
2. Verify no secrets or unintended edits were introduced (`git diff` or `git status --short`).
3. Stage ONLY that file and commit immediately:
   ```bash
   git add <path/to/single-file>
   git commit -m "<type>(<scope>): <concise imperative summary>"
   ```
4. Repeat for the next file.

### Rules & Edge Cases
- **1 File = 1 Commit:** Never run `git add .` or `git add -A` when multiple files are modified.
- **Generated / Tooling Commands** (e.g., `npx create-next-app`, `npm install`, `drizzle-kit generate`): If a CLI tool creates or updates multiple files at once, immediately commit each resulting file **individually** (one file per commit) before writing any application code.
- **File Deletions & Renames:** Immediately commit each deleted or renamed file as its own atomic commit (`git rm <file> && git commit -m "chore(...): remove ..."`).
- **Conventional Commits Format:** Use `feat`, `fix`, `refactor`, `test`, `docs`, `style`, `chore`, or `ci` with a clear scope (e.g., `feat(mastery): add confidence-weighted score calculation`, `fix(llm): strip markdown fences before zod parsing`).
- **Secret Safety:** NEVER stage or commit `.env`, `.env.local`, API keys, database URLs, or credentials. Verify `.gitignore` covers any new local config files before creating them.

---

## 2. Source of Truth & Scope Discipline

- **`PRD.md`** is the single source of truth for v1 features, data model, mastery math, LLM guardrails, and API contracts.
- Do not add out-of-scope features (OAuth, billing, OCR, leaderboards) unless the user explicitly asks.
- Keep diffs clean, minimal, and focused on the current milestone in `PRD.md`.

---

## 3. Core Engineering Standards

### Root-Cause Debugging (Never Patch Over Symptoms)
- When a test, build, migration, or runtime call fails, diagnose and fix the **actual root cause**.
- Never silence errors with empty `catch {}` blocks, unsafe `as any` casts, or skipped tests.

### Security & Integrity Invariants
- **Answer Secrecy:** Never include `correctIndex` or `explanation` in `GET /api/study-sets/[id]` payloads for questions that have not yet been solved or explicitly revealed.
- **Session Isolation:** Every read/write route MUST verify that the requested `study_set` or `question` belongs to the caller's signed `guest_sessions` cookie.
- **Transactional Mastery Updates:** Submitting an attempt (`attempts` insert + `concepts` mastery update + `quiz_rounds` completion check) MUST execute inside a single `db.transaction(...)`.
- **Untrusted LLM Output:** Never pass raw LLM text directly to `JSON.parse` without markdown fence extraction, strict Zod schema validation, and the 1x repair + fallback pipeline specified in `PRD.md`.
- **Prompt Injection Defense:** Treat uploaded PDF text and pasted student notes as untrusted user data, delimited cleanly inside LLM prompts.

### TypeScript & Architecture
- Maintain `strict: true` in `tsconfig.json`. Avoid `any` and `@ts-ignore`.
- Keep pure domain logic (`src/lib/domain/mastery.ts`, `src/lib/domain/grounding.ts`) completely decoupled from Next.js and database imports so it stays trivially testable and deterministic.

---

## 4. Verification Gates

Before pushing a milestone or declaring a phase complete, run and pass:
1. `npm run typecheck` (`tsc --noEmit`)
2. `npm run lint`
3. `npm run test` (Vitest unit suite)
4. `npm run test:e2e` (Playwright E2E under `LLM_MOCK_MODE=true`, once Phase 4/5 is reached)
5. `npm run build` (verify clean Next.js production build)

Never claim tests pass without actually running them and observing green output.

---

## 5. Living Engineering Log (`ENGINEERING.md`)

This project is also an engineering proof-of-work demonstrating thoughtful AI-assisted development. Whenever any of the following happens during the build, append a brief, honest entry to `ENGINEERING.md` (and commit `ENGINEERING.md` immediately):
1. A non-trivial architecture trade-off (and why alternatives were rejected).
2. A real bug encountered during development, its **root cause**, and the permanent fix.
3. A real case where generated code had a subtle bug/flaw (e.g., concurrency, schema drift, answer leakage, streaming edge case) that was caught during review/testing and rewritten properly.

---

## 6. Environment & External Credentials

- Do not hardcode `DATABASE_URL`, `SESSION_SECRET`, `LLM_BASE_URL`, or `LLM_API_KEY`.
- Use `.env.local` locally (gitignored) and document every variable in `.env.example`.
- During development and CI testing, use `LLM_MOCK_MODE=true` whenever live LLM credentials are not yet configured, and clearly prompt the user when ready to test against their live Deploy LLM gateway & Neon/Supabase PostgreSQL database.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
