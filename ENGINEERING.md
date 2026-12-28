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
