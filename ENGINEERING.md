# Engineering Notes & AI-Assisted Build Log

This document records real architectural trade-offs, root-cause bug investigations, and concrete lessons from building **RecallLoop** with coding agents. Entries are written live as issues occur—never fabricated retroactively.

---

## 1. Key Architectural Decisions

### ADR-001: Guest-First Signed Session Cookies Over OAuth Login Wall
- **Context:** Reviewers and first-time students drop off when forced through account signup before experiencing core product value, yet concept mastery tracking requires durable per-user persistence.
- **Decision:** Issue an HMAC-SHA256 signed `httpOnly` anonymous session cookie backed by a PostgreSQL `guest_sessions` table on first valid ingestion, verified with `crypto.timingSafeEqual`.
- **Trade-off:** Cross-device sync is deferred to v2, in exchange for <10-second onboarding with genuine relational persistence and session ownership isolation.

### ADR-002: Provider-Agnostic OpenAI-Compatible LLM Layer + Guardrail Pipeline
- **Context:** Hosted fast-tier flash models (e.g., `hive/deepseek-ai/deepseek-v4.1-flash-1214`, `hive/zai-org/glm-5.3-flash`) occasionally wrap JSON in markdown fences, emit duplicate distractors, or hallucinate quotes.
- **Decision:** Build an isolated LLM guardrail pipeline combining fence stripping, balanced-brace JSON extraction (ignoring braces inside quoted strings), strict Zod v4 validation, exact + bigram-gated source-quote verification, 1x error-aware repair retry, and automatic fallback model switching—plus a deterministic `LLM_MOCK_MODE` adapter for CI/E2E.
- **Trade-off:** Adds one structured abstraction layer early, preventing silent runtime failures and flaky E2E tests.

### ADR-003: Pure Deterministic Mastery Engine + Transactional Updates
- **Context:** Letting an LLM judge mastery scores introduces nondeterminism, latency, and untestable behavior.
- **Decision:** Compute concept mastery scores, misconception flags (`wrong + sure`), and retest priorities in a pure TypeScript module (`src/lib/domain/mastery.ts`) executed inside a PostgreSQL transaction alongside attempt insertion and `SELECT ... FOR UPDATE` row locking on `concepts`.

### ADR-004: Standard `pg` (`drizzle-orm/node-postgres`) Over Vendor-Specific Drivers
- **Context:** The app targets Neon or Supabase in production, local PostgreSQL in dev, and `postgres:16-alpine` inside GitHub Actions CI.
- **Decision:** Use `drizzle-orm/node-postgres` with a globally cached lazy `Pool` rather than `@neondatabase/serverless`.
- **Trade-off:** Standard TCP pooling works uniformly across Neon pooled URLs, Supabase, local Postgres, and CI without conditional driver branching.

### ADR-005: Bounded In-Memory Sliding-Window Rate Limiter for v1
- **Context:** LLM endpoints need abuse protection (`15` quiz generations/hr, `60` hint requests/hr) without adding Redis provisioning as a prerequisite for reviewer deployment.
- **Decision:** Implement a sliding-window limiter keyed by `sessionId:clientIp` with opportunistic eviction above `5,000` keys.
- **Trade-off:** Per-instance memory state does not synchronize across horizontally scaled serverless workers; production scale-out should swap the backing store for Upstash Redis.

---

## 2. Root-Cause Bug Log

### BUG-001: `typescript@7.1.2` Peer-Dependency Mismatch With `eslint-config-next@16.5.3`
- **Symptom:** Running `npm view` before install surfaced `typescript` latest at `7.1.2` and `eslint` at `10.17.0`, while `eslint-config-next@16.5.3` specifies `typescript: ">=4.8.4 <6.1.0"`.
- **Root Cause:** Unpinned `npm install` would have installed incompatible major versions for ESLint's TypeScript tooling.
- **Fix:** Checked `peerDependencies` upfront and pinned `typescript@^5.9.3`, `eslint@^9.39.5`, and `@types/node@^22.20.8` (matching Node `v22.19.0`).

### BUG-002: `react-hooks/set-state-in-effect` Error in `IngestionHub.tsx`
- **Symptom:** First `npm run lint` failed at `src/components/IngestionHub.tsx:57` with `Calling setState synchronously within an effect can trigger cascading renders`.
- **Root Cause:** The progress timer `useEffect` synchronously called `setProgressStep(0)` whenever `!isSubmitting`, instead of resetting the step at the user event boundary.
- **Fix:** Removed the synchronous `setProgressStep(0)` branch from `useEffect` and reset `progressStep` directly inside `submitSample`, `submitPaste`, and `submitPdf` before setting `isSubmitting(true)` (commit `f787871`).

### BUG-003: `git status --porcelain` Collapsed Untracked `drizzle/` Directory
- **Symptom:** Automated per-file commit loop after `npx drizzle-kit generate` created commit `a978c23` containing 3 files (`0000_init_schema.sql`, `0000_snapshot.json`, `_journal.json`), violating the strict 1-file-per-commit rule in `AGENTS.md`.
- **Root Cause:** `git status --porcelain` collapses new untracked directories into a single directory path entry (`drizzle/`), so `git add -- drizzle/` staged everything inside it.
- **Fix:** Reset `HEAD~1` immediately, enumerated individual untracked files via `git ls-files --others --exclude-standard`, and recommitted all 3 migration files separately (`aba2ecb`, `1bd64f8`, `a9f2ccb`).

### BUG-004: Live Gateway Flash Models Timing Out at 25s Due to Default Chain-of-Thought Reasoning
- **Symptom:** First live test against `https://api.deploy.com/api/v1` took `71,042ms` for quiz generation (both primary `deepseek-ai/deepseek-v4.1-flash-1214` and fallback `zai-org/glm-5.3-flash` aborted at the 25s timeout, forcing fallback all the way to tertiary `deepseek-ai/deepseek-v4.1-flash-1017`) and `20,337ms` for a Stage 1 SSE Socratic hint.
- **Root Cause:** Probing individual models revealed all three gateway models default to generating unconstrained `reasoning_content` (`1,800–4,000+` hidden reasoning tokens) before emitting JSON or SSE `content` deltas.
- **Fix:** Benchmarked candidate parameters (`reasoning_effort`, `thinking`, `chat_template_kwargs`), confirmed `reasoning_effort: "none"` zeroes `reasoning_tokens` cleanly on DeepSeek models, added `reasoning_effort: "none"` to `src/lib/llm/client.ts` (`cb699fd`), tightened the diagnostic prompt to 5–6 concise questions (`3b3b8a9`), and set `export const maxDuration = 60` on all three LLM route handlers (`d90f0ed`, `bf8efba`, `33ddafe`) for Vercel serverless safety. Measured live latency dropped from `71.0s → 17.5s` on primary (`6/6` quotes verified, zero repair/fallback) and `20.3s → 2.37s` (8.6x speedup) on live SSE hints.

### BUG-005: Playwright E2E Click Swallowed Before React 19 Hydration
- **Symptom:** First Playwright E2E run against Neon PostgreSQL timed out on `waitForURL(/\/study\/.../)`, while the failure screenshot still displayed the initial sample cards with no progress spinner or `/api/study-sets` request.
- **Root Cause:** Next.js 16 SSR streamed `<button data-testid="sample-card-...">` immediately on `load`, so Playwright clicked the button milliseconds before `IngestionHub` hydrated its client `onClick` handler.
- **Fix:** Updated `e2e/recall-loop.spec.ts` to wait for `{ waitUntil: "networkidle" }` before triggering client interactions (`0da072d`); full E2E loop now passes reliably in `15.1s` against live Neon PostgreSQL.

### BUG-006: `drizzle-kit` Ignored `.env.local`
- **Symptom:** `drizzle.config.ts` imported `dotenv/config`, which only reads `.env` and misses Next.js's standard `.env.local`.
- **Fix:** Explicitly loaded `.env.local` before `.env` in `drizzle.config.ts` (`a05df23`), allowing `npx drizzle-kit migrate` to apply `0000_init_schema.sql` cleanly to Neon.

---

## 3. Coding Agent Review & Override Log

### REVIEW-001: Hint Endpoint Oracle & Client-Spoofable `hintsUsed` (`src/lib/study/service.ts`)
- **Issue Found:** Rejecting `selectedWrongIndex === correctIndex` inside `POST /api/questions/[id]/hint` would let a caller discover the right option by probing HTTP 400 vs 200. Separately, trusting client-sent `hintsUsed` would let a caller claim `hintsUsed: 0` after consuming Stage 1 & 2 hints to jump mastery straight to `100`.
- **Fix:** Updated `getOwnedQuestionForHint` (`d6e62a6`) to return `wrongAttemptIndices` from persisted `attempts` and rejected hint requests unless that exact wrong index was already submitted. Computed `effectiveHintsUsed = Math.max(clientHintsUsed, serverHintsCount)` server-side inside `db.transaction` with `for("update")` concept row locking, and enforced answer secrecy with unit tests in `answer-secrecy.test.ts`.

### REVIEW-002: Orphan `guest_sessions` Created on Invalid `POST /api/study-sets`
- **Issue Found:** Calling `getOrCreateSession()` at the top of `POST /api/study-sets` inserted a new `guest_sessions` DB row even when JSON parsing failed, notes were `< 500` chars, or a scanned/spoofed PDF was rejected.
- **Fix:** Reordered the handler (`f16806d`) to validate request payloads and extract/verify PDFs first, creating a `guest_sessions` row only once validation succeeds.

### REVIEW-003: Cookie `Secure` Flag Under Local Production HTTP & SSE Trailing Frames
- **Issue Found:** Hardcoding `secure: process.env.NODE_ENV === "production"` risks dropping the signed session cookie on plain `http://127.0.0.1:3000` when Playwright runs `next start` (which forces `NODE_ENV=production`). In addition, `parseOpenAiSseStream` and `SocraticTutorPanel` initially discarded any final SSE `data:` frame lacking a trailing newline/blank line.
- **Fix:** Derived cookie `secure` from `x-forwarded-proto` / `request.url` (`5041bf0`) so Vercel HTTPS always sets `Secure` while local HTTP CI works reliably. Added trailing buffer flushes in both `src/lib/llm/client.ts` (`d82a0bb`) and `src/components/SocraticTutorPanel.tsx` (`40089bf`), covered by `client.test.ts`.

### REVIEW-004: Redundant `NODE_ENV` Branch & Unmemoized `Set` in `QuizRunner`
- **Issue Found:** `src/db/index.ts` had identical `if/else` branches caching the global pool (`b9077ad`), and `QuizRunner.tsx` rebuilt `wrongIndicesForCurrent = new Set(...)` every render while listing it as a `useEffect` dependency (`40f5a77`).
- **Fix:** Collapsed the redundant pool-caching branch and wrapped `wrongIndicesForCurrent` in `useMemo`.
