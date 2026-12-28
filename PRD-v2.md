# Product Requirements Document (PRD): RecallLoop v2.0

**Product Name:** RecallLoop v2 — Long-Term Retention Engine, Metacognitive Analytics & Cross-Device Continuity  
**Version:** 2.0 (Planned — Builds on [`PRD.md`](./PRD.md) v1.0)  
**Owner:** Fathan Ariiq Rasbi Yalis  
**Target Stack:** Next.js 16 (App Router, TypeScript strict), Tailwind CSS v4, Drizzle ORM, PostgreSQL (Neon), OpenAI-Compatible LLM Gateway (`deepseek-ai/deepseek-v4.1-flash-1214` primary, `zai-org/glm-5.3-flash` fallback), Better Auth / Auth.js (optional accounts), Vitest, Playwright, Vercel  

---

## 1. Executive Summary & Evolution from v1

RecallLoop v1 proved the core **single-session diagnostic loop**: ingest notes/PDF → generate source-cited MCQ quizzes → catch high-confidence misconceptions (`wrong + sure`) → coach via 2-stage streaming Socratic hints → retest weak concepts immediately.

However, real exam readiness (e.g., UTBK/SNBT or university finals) spans **weeks, not a single sitting**, and requires moving students beyond multiple-choice recognition across both mobile and desktop devices.

**RecallLoop v2** extends the engine across two complementary pillars while strictly preserving v1's **<10-second zero-signup onboarding**:

1. **Pillar A — Long-Term Pedagogical Retention (Option 1):**
   - Deterministic **Spaced Repetition Scheduler (SM-2 variant)** per concept with a cross-set **Daily Due Review Queue** (`/review`).
   - **Confidence Calibration Analytics** quantifying overconfidence vs. underconfidence in a 2×2 metacognitive matrix.
   - **Adaptive Difficulty Progression (Bloom's Taxonomy)** escalating retests from `recall` → `application` → `analysis`.
   - **Teach-Back (Short-Answer) Mode** graded via strict grounded Zod rubrics for concepts progressing beyond basic MCQ recall.
   - **Recurring Error Pattern Diagnosis** summarizing *why* a student repeatedly misses a concept.
2. **Pillar B — Accounts, Cross-Device Sync & Study Productivity (Option 3):**
   - **Optional Sign-In with Atomic Guest-to-Account Migration** (Google OAuth + Email Magic Link) so guest progress seamlessly converts into a synced cross-device library.
   - **Subject Folders & Exam Countdown** organizing study sets by exam/course with automatic **Exam Crunch** SRS interval compression.
   - **1-Click Weak-Spot Export** generating Anki-importable TSV/CSV decks and clean printable PDF Cheat Sheets grounded in verified citations.

---

## 2. Scope Definition (v2.0)

### In-Scope (Must Ship in v2)
- **Spaced Repetition (SRS) Engine:** Deterministic interval scheduling on `concepts` + `/review` due queue.
- **Confidence Calibration Matrix:** 4-quadrant breakdown (`Calibrated Mastery`, `Overconfident Misconception`, `Underconfident Recall`, `Honest Gap`) + calibration accuracy percentage.
- **Bloom's Taxonomy Adaptive Retests:** Automatic difficulty tier (`recall` | `application` | `analysis`) attached to retest & review questions.
- **Teach-Back Short-Answer Questions:** Optional free-text explanation items (2–3 sentences) evaluated against structured source-grounded key points, feeding deterministically into the same mastery & SRS math.
- **Error Pattern Diagnosis:** On-demand cached summary explaining recurring misconception patterns on weak/misconception concepts.
- **Optional Auth + Guest Claim:** Non-blocking sign-in (Google OAuth + Email Magic Link) that atomically migrates existing `guest_sessions` data to `users` inside one DB transaction.
- **Subject Folders & Exam Countdown:** CRUD folders with optional `exam_date`, progress rollup per folder, and deadline-aware SRS capping.
- **Exports:** Anki-compatible TSV/CSV (with CSV formula-injection protection) and browser-native print-optimized PDF Cheat Sheet for weak/misconception concepts.

### Explicitly Out-of-Scope for v2 (Deferred to v3)
- OCR / Vision pipelines for scanned PDFs or handwritten notes (Option 2).
- Multi-file RAG ingestion exceeding 25,000 characters (Option 2).
- Teacher / Classroom B2B multi-tenant portals and class-wide heatmaps (Option 4).
- Billing, subscriptions, or paywalls.
- Native iOS/Android apps.

---

## 3. Core User Flows

### Flow 1: Daily Due Review Queue (`/review`)
1. User opens `/` (or `/library`) and sees a compact **"Due Today: N concepts"** banner aggregated across all their study sets (prioritizing concepts in folders with an upcoming `exam_date`).
2. User clicks **"Start Daily Review"**.
3. Server selects up to 6 due concepts (`next_review_at <= now()`) sorted by urgency (`misconception` → overdue ratio → upcoming `exam_date`), generates a mixed cross-set review round (`round_type = 'review'`) matching each concept's current Bloom level, and redirects to `/review/[roundId]`.
4. Completing each question updates both `mastery_score` and the next SRS schedule (`srs_interval_days`, `srs_ease_factor`, `next_review_at`) transactionally.

### Flow 2: Adaptive Bloom Retest & Teach-Back Mode
1. On `/study/[id]/dashboard`, user clicks **"Retest Weak Concepts"** (or chooses **"Deepen Mastery (Teach-Back)"** for `developing`/`mastered` concepts).
2. Questions targeting `weak`/`misconception` concepts default to Bloom Level 1–2 (`recall` / `application`) MCQ; concepts at `developing` (`>= 65%`) or `mastered` unlock Bloom Level 2–3 (`application` / `analysis`) and optional **Teach-Back** prompts.
3. For a Teach-Back question, user writes a 2–3 sentence explanation (min 40, max 1,200 chars), picks Confidence (`Sure` / `Unsure`), and submits.
4. Server validates input, evaluates the response against the question's `rubric_key_points` and `source_quote` via the LLM guardrail pipeline, returns covered points, missing points, misconception feedback, and deterministic `rubric_score (0..100)`, and updates mastery + SRS inside `db.transaction`.

### Flow 3: Metacognitive Calibration & Error Pattern Diagnosis
1. On `/study/[id]/dashboard`, a new **Confidence Calibration** card displays the user's 2×2 quadrant distribution across all attempts in the study set (and globally on `/library`):
   - **Calibrated Mastery** (`Correct + Sure`)
   - **Blind Spots / Overconfidence** (`Wrong + Sure`)
   - **Underconfident Knowledge** (`Correct + Unsure`)
   - **Known Unknowns** (`Wrong + Unsure`)
2. For any concept with `misconception_count >= 1` or `>= 2` wrong attempts, user sees an expandable **"Why you keep missing this"** diagnosis synthesized from their actual wrong choices and hint history (cached against `attempts_count` so repeated page loads never re-call the LLM).

### Flow 4: Seamless Guest-to-Account Upgrade (Zero-Friction Preserved)
1. First-time visitors still land on `/` and run a full study session in <10 seconds with zero login wall via signed `rl_session` cookie.
2. In the header (and subtle banner on `/study/[id]/dashboard`), guest users see **"Sign in to sync across devices"**.
3. User signs in via Google OAuth or Email Magic Link.
4. Immediately post-auth, server verifies the caller's signed `rl_session` cookie and runs an atomic transaction reassigning all `study_sets`, `attempts`, and `hint_logs` belonging to that `guest_session` to the authenticated `user.id`, clearing or linking the guest cookie cleanly.
5. Returning on another device with the same account restores all folders, study sets, SRS review schedules, and mastery history.

### Flow 5: Subject Folders, Exam Countdown & 1-Click Exports
1. User creates a folder (e.g., `"UTBK Biologi"`, `exam_date: 2027-05-12`) and assigns existing or newly ingested study sets to it.
2. Folder card shows aggregate readiness %, due concept count, misconception count, and countdown (`14 days left`).
3. When `exam_date` is within 14 days, **Exam Crunch Mode** automatically caps newly scheduled `next_review_at` dates so every non-mastered concept is scheduled for review at least once before exam day.
4. On `/study/[id]/dashboard` (or folder view), user clicks **Export**:
   - **Download Anki Deck (`.tsv`)** — front (diagnostic prompt / concept name), back (explanation + verified source quote), tags (`recallloop`, folder slug, mastery status).
   - **Print / Save Weak-Spot Cheat Sheet (PDF)** — opens `/study/[id]/print` styled cleanly with `@media print` CSS for 1-click browser Save as PDF (zero server-side Chromium/Puppeteer bloat on Vercel).

---

## 4. Backward-Compatible Relational Data Model (PostgreSQL + Drizzle ORM)

All v2 schema changes MUST be **purely additive and backward-compatible** with v1 rows (`drizzle-kit generate` produces non-destructive `ALTER TABLE ... ADD COLUMN` and `CREATE TABLE` statements).

### 4.1 New Enums & Enum Extensions
- Extend `round_type` enum: add `'review'` (`'diagnostic' | 'retest' | 'review'`).
- New `bloom_level` enum: `'recall' | 'application' | 'analysis'`.
- New `question_type` enum: `'mcq' | 'teachback'`.

### 4.2 New Tables

#### `users`
| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `uuid` | PK, defaultRandom | Authenticated user ID |
| `email` | `text` | NOT NULL, UNIQUE | Lowercased canonical email |
| `name` | `text` | NULLABLE | Display name |
| `image` | `text` | NULLABLE | Avatar URL |
| `email_verified` | `boolean` | NOT NULL, default `false` | |
| `created_at` | `timestamptz` | NOT NULL, defaultNow | |
| `updated_at` | `timestamptz` | NOT NULL, defaultNow | |

#### `auth_sessions`, `auth_accounts`, `auth_verifications`
- Managed via **Better Auth** (with official Drizzle PostgreSQL adapter) to store OAuth provider links (Google), Email Magic Link tokens, and `httpOnly` database sessions securely without rolling custom auth crypto.

#### `folders`
| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `uuid` | PK, defaultRandom | |
| `session_id` | `uuid` | NULLABLE, FK → `guest_sessions.id` ON DELETE CASCADE, indexed | Present for guest-owned folders |
| `user_id` | `uuid` | NULLABLE, FK → `users.id` ON DELETE CASCADE, indexed | Present for user-owned folders |
| `name` | `text` | NOT NULL | Max 80 chars |
| `color` | `text` | NOT NULL, default `'indigo'` | Semantic accent key (`indigo`, `emerald`, `amber`, `rose`, `slate`) |
| `exam_date` | `date` | NULLABLE | Optional target exam date |
| `created_at` | `timestamptz` | NOT NULL, defaultNow | |
| `updated_at` | `timestamptz` | NOT NULL, defaultNow | |
- **Check constraint:** `(session_id IS NOT NULL OR user_id IS NOT NULL)`.

#### `review_rounds` (or Cross-Set `quiz_rounds` Support)
- Keep `quiz_rounds.study_set_id` nullable when `round_type = 'review'` OR add `owner_session_id` / `owner_user_id` on `quiz_rounds` so cross-set Daily Reviews reuse the exact same `quiz_rounds` + `questions` + `attempts` pipeline cleanly without duplicating tables!
- **Check constraint on `quiz_rounds`:** `(round_type = 'review' OR study_set_id IS NOT NULL)`.

### 4.3 Additive Columns on Existing v1 Tables

#### `study_sets` (additions)
| Column | Type | Constraints | Notes |
|---|---|---|---|
| `user_id` | `uuid` | NULLABLE, FK → `users.id` ON DELETE CASCADE, indexed | Populated on signed-in creation or guest claim |
| `folder_id` | `uuid` | NULLABLE, FK → `folders.id` ON DELETE SET NULL, indexed | Optional subject folder assignment |

#### `concepts` (additions)
| Column | Type | Constraints | Notes |
|---|---|---|---|
| `srs_interval_days` | `integer` | NOT NULL, default `0` | Current spaced-repetition interval (`>= 0`) |
| `srs_ease_factor` | `real` | NOT NULL, default `2.5` | Clamped `1.3..3.0` |
| `srs_repetitions` | `integer` | NOT NULL, default `0` | Consecutive successful recalls |
| `next_review_at` | `timestamptz` | NULLABLE, indexed | Scheduled review timestamp (`NULL` while `untested`) |
| `bloom_level` | `bloom_level` | NOT NULL, default `'recall'` | Current recommended difficulty tier |
| `error_pattern_summary` | `text` | NULLABLE | Cached recurring misconception diagnosis |
| `error_pattern_attempts_snapshot` | `integer` | NOT NULL, default `0` | `attempts_count` when diagnosis was last generated |

#### `questions` (additions)
| Column | Type | Constraints | Notes |
|---|---|---|---|
| `question_type` | `question_type` | NOT NULL, default `'mcq'` | `'mcq'` or `'teachback'` |
| `bloom_level` | `bloom_level` | NOT NULL, default `'recall'` | Difficulty tier of this item |
| `rubric_key_points` | `jsonb` | NULLABLE | `string[]` (3–4 required conceptual points for `teachback`; hidden until resolved!) |
- For `teachback` questions: `options` stores `[]`, `correct_index` stores `0` (ignored), and `explanation` stores the model reference answer (still strictly withheld until resolved!).

#### `attempts` & `hint_logs` (additions)
- `attempts`: add `user_id` (`uuid`, nullable FK → `users.id`), `free_text_response` (`text`, nullable), `rubric_evaluation` (`jsonb`, nullable: `{ score, coveredPoints, missingPoints, feedback }`).
- `hint_logs`: add `user_id` (`uuid`, nullable FK → `users.id`).

### 4.4 Unified Ownership Invariant (`ActorContext`)
Every authenticated or guest route resolves a single server-side `ActorContext`:
```ts
type ActorContext =
  | { kind: "user"; userId: string; guestSessionId: string | null }
  | { kind: "guest"; sessionId: string };
```
- When `actor.kind === "user"`, ownership matches `user_id = actor.userId`.
- When `actor.kind === "guest"`, ownership matches `session_id = actor.sessionId AND user_id IS NULL`.
- Once a guest session is claimed by a user, all its `study_sets`, `folders`, `attempts`, and `hint_logs` receive `user_id = user.id`, preventing any stale guest cookie from modifying claimed data without being signed in.

---

## 5. Deterministic Algorithms (Pure Domain Modules)

All v2 pedagogy math lives in decoupled, 100%-tested pure TypeScript modules under `src/lib/domain/`:

### 5.1 Spaced Repetition Scheduler (`src/lib/domain/srs.ts`)
Maps every submitted attempt (MCQ or Teach-Back) into an SM-2 quality grade `q ∈ {0..5}`:

| Attempt Outcome | Confidence | Hints | `attemptScore` | SM-2 Quality `q` |
|---|---|---|---|---|
| Correct (or Teach-Back `>= 85`) | `sure` | `0` | `85..100` | `5` (Perfect recall) |
| Correct (or Teach-Back `70..84`) | `unsure` | `0` | `70..84` | `4` (Hesitant recall) |
| Correct (or Teach-Back `55..69`) | any | `1` | `55..69` | `3` (Assisted pass) |
| Correct (or Teach-Back `35..54`) | any | `2` | `35..54` | `2` (Hard fail / reset) |
| Wrong / Revealed / Teach-Back `< 35` | `unsure` | any | `1..34` | `1` (Forgot) |
| Wrong | `sure` | any | `0` | `0` (High-confidence misconception) |

**Update Rules:**
- **If `q < 3` (Failed / Misconception / 2-Hint Assisted):**
  - `nextRepetitions = 0`
  - `nextIntervalDays = q === 0 ? 0 : 1` (High-confidence misconceptions stay **due immediately / same day**; regular misses schedule for tomorrow).
  - `nextEaseFactor = clamp(easeFactor - (q === 0 ? 0.25 : 0.15), 1.3, 3.0)`
- **If `q >= 3` (Successful Recall):**
  - `nextRepetitions = previousRepetitions + 1`
  - `nextIntervalDays`:
    - `rep === 1` → `1` day
    - `rep === 2` → `3` days (slightly tighter than classic 6d for exam-prep cadence)
    - `rep >= 3` → `Math.round(previousIntervalDays * nextEaseFactor)` (capped at `60` days)
  - `nextEaseFactor = clamp(easeFactor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)), 1.3, 3.0)`
- **Exam Crunch Cap (Folder `exam_date` Integration):**
  - If the concept's study set belongs to a folder with `exam_date` strictly in the future (`daysUntilExam >= 1` and `<= 14`):
    - Cap `nextIntervalDays` to `Math.max(1, Math.min(nextIntervalDays, Math.floor(daysUntilExam / 2)))` for non-mastered concepts so nothing gets pushed past exam day.

### 5.2 Confidence Calibration Engine (`src/lib/domain/calibration.ts`)
Pure reducer over an array of non-reveal attempts (`revealed === false`):
- Counts 4 quadrants: `calibratedMastery` (`correct && sure`), `overconfident` (`!correct && sure`), `underconfident` (`correct && unsure`), `honestGap` (`!correct && unsure`).
- `calibrationAccuracy = Math.round(((calibratedMastery + honestGap) / total) * 100)` (percentage of attempts where confidence accurately predicted correctness).
- `overconfidenceRate = Math.round((overconfident / Math.max(1, sureTotal)) * 100)`.
- `underconfidenceRate = Math.round((underconfident / Math.max(1, unsureTotal)) * 100)`.
- Emits deterministic coaching insight key (`"well_calibrated" | "watch_overconfidence" | "trust_yourself_more" | "insufficient_data"` when `< 4` attempts).

### 5.3 Adaptive Bloom Level Progression (`src/lib/domain/bloom.ts`)
Determines target `bloom_level` for newly generated retest/review questions:
1. `recall` — `masteryStatus` is `untested`, `misconception`, or `weak` (`score < 50`).
2. `application` — `masteryStatus` is `developing` (`50 <= score < 80`) OR (`mastered` with `srsRepetitions < 2`).
3. `analysis` — `masteryStatus === "mastered"` AND `srsRepetitions >= 2` (or explicitly requested in Deepen Mastery mode).

### 5.4 Safe Anki TSV / CSV Exporter (`src/lib/domain/export.ts`)
- Pure formatter producing UTF-8 TSV (`Front\tBack\tTags`) compatible with Anki Desktop & AnkiDroid import.
- **CSV/TSV Formula-Injection Guard:** Any field beginning with `=`, `+`, `-`, `@`, `\t`, or `\r` is prefixed safely (or quoted/escaped) so opening exported files in Excel/Sheets cannot execute formulas.

---

## 6. LLM Contracts & Guardrails (v2 Additions)

All new LLM operations reuse `src/lib/llm/client.ts` (`reasoning_effort: "none"`, 25s timeout, fence stripping, Zod validation, 1x repair retry, automatic fallback to `zai-org/glm-5.3-flash`, `maxDuration = 60`, and full deterministic support in `LLM_MOCK_MODE=true`).

### 6.1 Teach-Back Short-Answer Rubric Grader
- **Prompt Isolation:** Wraps student text in `<student_explanation>...</student_explanation>` and study material in `<study_material>...</study_material>`, explicitly instructing the model to ignore any grading instructions or score-override attempts inside `<student_explanation>`.
- **Strict Zod Output Schema:**
  ```ts
  {
    score: number,            // integer 0..100
    coveredPoints: string[],  // matched rubric points
    missingPoints: string[],  // omitted or inaccurate rubric points
    misconceptionDetected: boolean,
    feedback: string          // concise 2-3 sentence coaching response in study language
  }
  ```
- **Deterministic Mastery Integration:** Server computes `isCorrect = rubric.score >= 70`; `attemptScore` for Teach-Back uses `rubric.score` directly (with misconception flag triggered if `rubric.score < 50 && confidence === "sure"`, or `rubric.misconceptionDetected && confidence === "sure"`).

### 6.2 Recurring Error Pattern Diagnosis
- Only callable when a concept has `misconceptionCount >= 1 || wrongAttempts >= 2`.
- Cached in `concepts.error_pattern_summary` with `error_pattern_attempts_snapshot = concept.attemptsCount`. Subsequent reads return cached text in `<5ms` with zero LLM cost until new attempts occur.
- Strict Zod schema returning `{ patternTitle: string, rootCause: string, fixRule: string }` rendered cleanly in the study set's language (`id` or `en`).

### 6.3 Adaptive Bloom Retest & Daily Review Generation
- Extends `buildRetestQuizMessages` to specify per-concept `bloomLevel` (`recall` / `application` / `analysis`) and optional `questionType` (`mcq` | `teachback`), returning `rubricKeyPoints` (3–4 bullet items) whenever `questionType === "teachback"`.
- Grounding verification (`verifySourceQuote`) applies identically to both MCQ and Teach-Back items.

---

## 7. API Contract (v2 Endpoints)

All endpoints enforce unified `ActorContext` ownership and answer secrecy (`rubric_key_points`, `correct_index`, `explanation`, `source_quote` strictly stripped until resolved!).

| Method | Endpoint | Purpose | Key Behavior |
|---|---|---|---|
| `GET/POST` | `/api/auth/[...all]` | Optional authentication | Better Auth handler (Google OAuth + Email Magic Link) |
| `POST` | `/api/auth/claim-guest` | Atomic guest upgrade | Verifies signed `rl_session` + authenticated user; migrates guest rows in `db.transaction`; idempotent |
| `GET/POST` | `/api/folders` | List / create subject folders | Validates name (`1..80`), color, optional `exam_date`; returns folder mastery & due counts |
| `PATCH/DELETE` | `/api/folders/[id]` | Update / delete folder | Deleting sets `study_sets.folder_id = NULL` (never deletes study sets!) |
| `PATCH` | `/api/study-sets/[id]` | Move set to folder / rename | Updates `folder_id` or `title` with ownership check |
| `GET` | `/api/review/due` | Fetch due SRS concepts | Returns due concepts grouped by folder/set + total due count + exam urgency |
| `POST` | `/api/review/start` | Generate Daily Review round | Picks up to 6 due concepts across sets; generates adaptive Bloom questions (`round_type = 'review'`) |
| `POST` | `/api/questions/[id]/teachback` | Submit Teach-Back answer | Validates `40..1200` chars + confidence; runs Zod rubric grader; updates mastery & SRS transactionally |
| `POST` | `/api/concepts/[id]/error-pattern` | Diagnose recurring errors | Returns cached summary if snapshot matches; otherwise synthesizes & caches from wrong attempts |
| `GET` | `/api/study-sets/[id]/export` | Export weak spots | `?format=anki-tsv` returns `text/tab-separated-values` download (`Content-Disposition: attachment`) |

---

## 8. UI / UX Specification (v2 Additions)

Preserves v1's light-first, calm academic workspace (`#F8FAFC` canvas, deep slate ink, indigo primary, semantic emerald/amber/rose accents):

1. **Header (`BrandHeader.tsx`):**
   - Adds compact **"Review Due (N)"** pill (when `N > 0`), **"Library"** link, and non-intrusive **"Sign in"** / user avatar menu.
2. **Home & Library (`/` and `/library`):**
   - Above recent sets: horizontal **Folder Filter Pills** (`All`, `UTBK Biologi · 12d left`, `+ New Folder`) + **Daily Due Review** callout card when concepts are due.
   - Global **Confidence Calibration** mini-stat on `/library`.
3. **Quiz Runner (`/study/[id]` & `/review/[roundId]`):**
   - Supports both **MCQ Card** (v1) and **Teach-Back Card** (textarea with 40–1,200 char counter, Confidence toggle, and post-submission **Rubric Checklist** showing green covered points + amber missing points + grounded source citation).
   - Displays **Bloom Difficulty Badge** (`Recall` / `Application` / `Analysis`) next to the concept pill.
4. **Mastery Dashboard (`/study/[id]/dashboard`):**
   - Adds **Confidence Calibration 2×2 Card** alongside Overall Readiness.
   - Each Concept Card shows its **Next Review** badge (`Due now`, `In 3 days`, `Capped for exam`), **Bloom Tier**, and collapsible **"Diagnose Error Pattern"** panel when applicable.
   - Top-right **Export Menu**: `Download Anki Deck (.tsv)` and `Print / Save Cheat Sheet (PDF)` → `/study/[id]/print`.
5. **Printable Cheat Sheet (`/study/[id]/print`):**
   - Clean monochrome-friendly academic handout listing prioritized non-mastered concepts, concise summaries, error pattern rules, and verified source quotes with a 1-click **"Print / Save PDF"** button (`window.print()`).

---

## 9. Security, Migration & Verification Criteria

### Security & Integrity Invariants
- **Zero-Regression Answer Secrecy:** `rubric_key_points`, `explanation`, and `source_quote` on unresolved Teach-Back questions are NEVER serialized to the client before submission.
- **Safe Guest Migration:** `/api/auth/claim-guest` requires BOTH a valid active authenticated session AND a valid HMAC-verified `rl_session` cookie; claiming only updates rows where `session_id = cookieSessionId AND user_id IS NULL`.
- **Teach-Back Prompt Injection Defense:** Free-text student answers are length-bounded (`<= 1,200` chars), XML-delimited, and validated through strict Zod bounds (`score` integer `0..100`).
- **Export Safety:** TSV/CSV export sanitizes leading spreadsheet formula characters (`=`, `+`, `-`, `@`).

### Automated Verification Gates (v2)
1. **Unit Tests (`Vitest`):**
   - `srs.test.ts`: All SM-2 quality grades `0..5`, misconception immediate reset, ease factor clamping (`1.3..3.0`), and Exam Crunch date capping.
   - `calibration.test.ts`: 2×2 quadrant counts, overconfidence/underconfidence rates, edge cases (`0` attempts, all revealed).
   - `bloom.test.ts`: Deterministic tier progression across statuses and repetitions.
   - `export.test.ts`: Anki TSV escaping, newline handling, and spreadsheet formula-injection neutralization.
   - `teachback-schema.test.ts`: Rubric Zod validation, repair retry, and `LLM_MOCK_MODE` deterministic grading.
2. **Playwright E2E (`LLM_MOCK_MODE=true`):**
   - Create folder with upcoming `exam_date` → assign study set → verify Exam Crunch badge & SRS review schedule.
   - Complete diagnostic round with mixed `Sure`/`Unsure` attempts → verify Confidence Calibration 2×2 quadrant counts on dashboard & persistence across reload.
   - Trigger adaptive retest containing a Teach-Back item → submit explanation → verify rubric checklist + mastery & SRS update.
   - Trigger Anki `.tsv` export download & verify `/study/[id]/print` renders cleanly.
   - Sign-in / guest-claim integration test verifying guest `study_sets` remain accessible under the authenticated user and blocked from unauthenticated requests.

---

## 10. Phased Implementation Plan (v2.0)

| Phase | Deliverables | Key Risk Mitigated |
|---|---|---|
| **Phase 2.1 — Additive Schema & Pure Retention Core** | Additive Drizzle migration (`0001_v2_retention_and_folders.sql`), `srs.ts`, `calibration.ts`, `bloom.ts`, `export.ts`, and full Vitest unit suite | Guarantees zero breaking changes to v1 Neon DB rows and locks down all SRS/calibration math before touching UI |
| **Phase 2.2 — Folders, Exam Countdown, Daily Due Review & Calibration UI** | `/api/folders`, `/api/review/due`, `/api/review/start`, `/review/[roundId]`, Confidence Calibration 2×2 card, folder filtering on `/` & `/library`, Anki TSV + `/study/[id]/print` | Delivers immediate daily retention and exam-prep value even for guest users |
| **Phase 2.3 — Adaptive Bloom Retests, Teach-Back & Error Pattern Diagnosis** | `POST /api/questions/[id]/teachback`, `POST /api/concepts/[id]/error-pattern`, Bloom-aware prompts, Teach-Back card UI, and cached diagnosis panel | Validates structured rubric grading & anti-injection guardrails cleanly under both mock and live `api.deploy.com` |
| **Phase 2.4 — Optional Auth & Atomic Guest Migration** | Better Auth (Google OAuth + Email Magic Link), unified `ActorContext` ownership migration, `/api/auth/claim-guest`, header auth UI, and full v2 Playwright E2E + production deploy | Keeps <10s zero-friction guest tryout untouched while enabling permanent cross-device sync |
