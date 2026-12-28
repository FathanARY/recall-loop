# Product Requirements Document (PRD): RecallLoop

**Product Name:** RecallLoop — Diagnostic Active-Recall & Socratic Mastery Engine  
**Version:** 1.0 (MVP)  
**Owner:** Fathan Ariiq Rasbi Yalis  
**Target Stack:** Next.js (App Router, TypeScript), Tailwind CSS, Drizzle ORM, PostgreSQL (Neon / Supabase), OpenAI-Compatible LLM Gateway, Vitest, Playwright, Vercel  

---

## 1. Executive Summary & Problem Statement

Students frequently rely on passive re-reading or generic AI chat wrappers that hand out direct answers on the first prompt. Neither approach verifies true conceptual understanding, surfaces high-confidence misconceptions, or focuses review time on weak areas.

**RecallLoop** is an end-to-end diagnostic active-recall study engine. A student (or reviewer) uploads a PDF, pastes study notes, or clicks a built-in sample study set to:
1. Extract core concepts and generate a **source-cited diagnostic quiz** (every question grounded in an explicit quote from the study material).
2. Answer each question with a **Confidence Self-Check** (`Sure` / `Unsure`) to separate genuine mastery, lucky guesses, and dangerous high-confidence misconceptions.
3. Receive a **2-stage streaming Socratic Hint** when answering incorrectly—guiding the student to reason through the concept before revealing the answer and source citation.
4. Track **deterministic concept-level mastery (0–100%)** persisted in PostgreSQL and trigger a 1-click **"Retest Weak Concepts"** loop targeting only weak or misunderstood topics.

### Reviewer Zero-Friction Goal
Anyone visiting the live deployment must be able to experience the full end-to-end loop—from ingestion to streaming Socratic tutoring to database-backed mastery tracking and targeted retesting—in **under 10 seconds with zero signup wall**.

---

## 2. Target Users & Languages

- **Primary Users:** Indonesian high school students preparing for UTBK/SNBT and university undergraduates reviewing lecture notes.
- **Secondary Audience:** Engineering reviewers inspecting live product craft, end-to-end data modeling, LLM reliability guardrails, and verification discipline.
- **Language Behavior:**
  - **Application UI:** Clean, concise English.
  - **AI-Generated Content (Concepts, Questions, Explanations, Socratic Hints):** Automatically matches the primary language of the uploaded/pasted study notes (`id` for Indonesian notes, `en` for English notes).
  - **Built-in Sample Notes:** 3 curated, zero-friction samples covering Indonesian UTBK Biology, Indonesian Macroeconomics, and Algorithms & Data Structures.

---

## 3. Scope Definition (v1 MVP)

### In-Scope (Must Ship)
- **Guest-First Persistent Sessions:** Signed `httpOnly` cookie identifying an anonymous `guest_sessions` record in PostgreSQL (no login wall).
- **3 Material Ingestion Paths:**
  1. Paste raw study notes (500–25,000 characters).
  2. Upload PDF file (max 5 MB, server-side text extraction with explicit scanned/empty PDF detection).
  3. 1-click built-in sample notes (3 curated study materials).
- **Grounded Diagnostic Quiz Generation:**
  - Extracts 3–6 key concepts from the study material.
  - Generates 5–8 four-option multiple-choice questions mapped to those concepts.
  - Every question includes an exact `sourceQuote` from the material, verified programmatically against the source text.
- **Active-Recall Quiz Runner:**
  - 4-option MCQ with mandatory Confidence Self-Check (`Sure` / `Unsure`).
  - Server-side answer secrecy: `correctIndex` and `explanation` are never sent to the client for unanswered questions.
  - **2-Stage Streaming Socratic Hint (SSE)** on wrong answers:
    - Stage 1: Guiding conceptual nudge (must not reveal the answer letter or verbatim answer).
    - Stage 2: Narrowed directional hint referencing the relevant concept area.
    - Reveal: Explicit user action (or after Stage 2) displaying the correct option, grounded explanation, and exact `sourceQuote`.
- **Deterministic Concept Mastery Engine:**
  - Pure, unit-tested mastery calculation stored in PostgreSQL inside the same DB transaction as each attempt.
  - Explicit detection of **High-Confidence Misconceptions** (`wrong` + `sure`).
- **Mastery Dashboard & Targeted Retest Loop:**
  - Per-study-set readiness score, concept-by-concept mastery breakdown, misconception badges, and recent attempt history.
  - 1-click **"Retest Weak Concepts"** generating a fresh round strictly targeting weak/misconception/developing concepts while avoiding duplicate question stems.
- **Production LLM Reliability Layer:**
  - Provider-agnostic OpenAI-compatible client configured via env vars (`LLM_BASE_URL`, `LLM_API_KEY`, `LLM_MODEL`, `LLM_FALLBACK_MODEL`).
  - Fence stripping, JSON extraction, strict Zod validation, quote grounding verification, 1x automatic repair retry, and automatic fallback model switch.
  - Per-session/IP rate limiting on LLM endpoints.
  - Deterministic `LLM_MOCK_MODE=true` adapter for zero-flake unit & Playwright E2E CI testing.

### Explicitly Out-of-Scope (v1 Non-Goals)
- Email/password or OAuth authentication.
- Billing, subscriptions, or paywalls.
- OCR for image-only/scanned PDFs (must fail gracefully with a clear user-facing message).
- Free-text AI-graded essay/short-answer questions.
- Social features, leaderboards, or native mobile apps.

---

## 4. Core User Flows

### Flow 1: Instant Study Set Ingestion (<10 Seconds)
1. User lands on `/` and sees three input tabs: **Try a Sample** (default highlighted), **Paste Notes**, and **Upload PDF**, plus a compact list of their recent study sets (if any exist for their session cookie).
2. User clicks one of the 3 sample cards (or submits pasted notes / PDF ≤5 MB).
3. Server creates/reads the signed guest session cookie, validates input length & text extractability, detects language (`id` | `en`), calls the structured LLM pipeline, persists `study_sets`, `concepts`, `quiz_rounds` (Round 1, `diagnostic`), and `questions` in PostgreSQL, and redirects to `/study/[id]`.

### Flow 2: Diagnostic Active-Recall & Streaming Socratic Hint
1. On `/study/[id]`, user sees progress (`Question 1 of N`), active concept tag, question prompt, 4 options (keyboard-accessible `1`–`4`), and Confidence toggle (`Sure` / `Unsure`).
2. User submits their selected option + confidence:
   - **If Correct:** Server records the attempt, updates concept mastery transactionally, and returns immediate confirmation + grounded explanation + exact `sourceQuote`. User advances to the next question.
   - **If Incorrect:** Server records the wrong attempt (flagging a misconception if confidence was `Sure`) and updates mastery. Instead of dumping the answer, UI offers:
     - **Get Socratic Hint (Stage 1)** → streams a guiding question via SSE. User can retry answering!
     - If still wrong or stuck → **Get Deeper Hint (Stage 2)** → streams a narrowed clue. User can retry again!
     - **Reveal Answer & Citation** → reveals the correct option, explanation, and `sourceQuote` (marks `revealed = true`).
3. After the final question, round status updates to `completed` and user transitions to `/study/[id]/dashboard`.

### Flow 3: Concept Mastery Dashboard & Weak-Spot Retest Loop
1. On `/study/[id]/dashboard`, user sees:
   - Overall mastery percentage & round summary.
   - Ordered list of concepts prioritized by urgency (`Misconception` → `Weak` → `Developing` → `Mastered`), showing score (`0–100%`), attempts, and misconception count.
   - Collapsible reference drawer showing the original study notes with verified quotes.
2. User clicks **"Retest Weak Concepts"**.
3. Server selects non-mastered concepts (ordered by urgency), passes existing question stems to the LLM to avoid repetition, generates a fresh targeted round (`round_type = 'retest'`), persists it, and redirects straight into `/study/[id]?round=[roundId]`.

---

## 5. Relational Data Model (PostgreSQL + Drizzle ORM)

All primary keys use UUIDs. All timestamps use `timestamp with time zone` (`defaultNow()`).

### 5.1 `guest_sessions`
| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `uuid` | PK, defaultRandom | Anonymous session identifier signed in `httpOnly` cookie |
| `created_at` | `timestamptz` | NOT NULL, defaultNow | |
| `last_seen_at` | `timestamptz` | NOT NULL, defaultNow | Updated on session activity |

### 5.2 `study_sets`
| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `uuid` | PK, defaultRandom | |
| `session_id` | `uuid` | FK → `guest_sessions.id` ON DELETE CASCADE, indexed | Ownership isolation |
| `title` | `text` | NOT NULL | Derived or LLM-generated concise title |
| `source_type` | `enum` (`paste`, `pdf`, `sample`) | NOT NULL | |
| `language` | `enum` (`id`, `en`) | NOT NULL | Detected material language |
| `source_text` | `text` | NOT NULL | Cleaned extracted text (500–25,000 chars) |
| `source_meta` | `jsonb` | NOT NULL, default `{}` | Filename, page count, char count, or sample key |
| `created_at` | `timestamptz` | NOT NULL, defaultNow | |

### 5.3 `concepts`
| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `uuid` | PK, defaultRandom | |
| `study_set_id` | `uuid` | FK → `study_sets.id` ON DELETE CASCADE, indexed | |
| `name` | `text` | NOT NULL | Concise concept label |
| `summary` | `text` | NOT NULL | 1–2 sentence grounded summary |
| `order_index` | `integer` | NOT NULL | Stable display ordering |
| `mastery_score` | `integer` | NOT NULL, default `0` | Clamped `0..100` |
| `mastery_status` | `enum` (`untested`, `misconception`, `weak`, `developing`, `mastered`) | NOT NULL, default `untested` | Deterministic status |
| `attempts_count` | `integer` | NOT NULL, default `0` | Total submitted attempts |
| `misconception_count` | `integer` | NOT NULL, default `0` | Count of `wrong + sure` attempts |
| `updated_at` | `timestamptz` | NOT NULL, defaultNow | |

### 5.4 `quiz_rounds`
| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `uuid` | PK, defaultRandom | |
| `study_set_id` | `uuid` | FK → `study_sets.id` ON DELETE CASCADE, indexed | |
| `round_number` | `integer` | NOT NULL | 1-indexed per study set |
| `round_type` | `enum` (`diagnostic`, `retest`) | NOT NULL | |
| `status` | `enum` (`in_progress`, `completed`) | NOT NULL, default `in_progress` | |
| `created_at` | `timestamptz` | NOT NULL, defaultNow | |
| `completed_at` | `timestamptz` | NULLABLE | Set when all questions in round are resolved |

### 5.5 `questions`
| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `uuid` | PK, defaultRandom | |
| `round_id` | `uuid` | FK → `quiz_rounds.id` ON DELETE CASCADE, indexed | |
| `concept_id` | `uuid` | FK → `concepts.id` ON DELETE CASCADE, indexed | |
| `order_index` | `integer` | NOT NULL | |
| `prompt` | `text` | NOT NULL | Diagnostic question stem |
| `options` | `jsonb` | NOT NULL | `string[]` (strictly length 4, unique options) |
| `correct_index` | `integer` | NOT NULL | `0..3` (never exposed before resolution) |
| `explanation` | `text` | NOT NULL | Grounded rationale for why the correct option holds |
| `source_quote` | `text` | NOT NULL | Verbatim excerpt from `study_sets.source_text` |
| `quote_verified` | `boolean` | NOT NULL, default `false` | Result of programmatic quote verification |
| `created_at` | `timestamptz` | NOT NULL, defaultNow | |

### 5.6 `attempts`
| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `uuid` | PK, defaultRandom | |
| `question_id` | `uuid` | FK → `questions.id` ON DELETE CASCADE, indexed | |
| `concept_id` | `uuid` | FK → `concepts.id` ON DELETE CASCADE, indexed | |
| `session_id` | `uuid` | FK → `guest_sessions.id` ON DELETE CASCADE, indexed | |
| `selected_index` | `integer` | NOT NULL | `0..3` (or `-1` if user chose Reveal without answering) |
| `confidence` | `enum` (`sure`, `unsure`) | NOT NULL | |
| `is_correct` | `boolean` | NOT NULL | |
| `hints_used` | `integer` | NOT NULL, default `0` | `0..2` |
| `revealed` | `boolean` | NOT NULL, default `false` | True if answer was revealed without solving |
| `created_at` | `timestamptz` | NOT NULL, defaultNow | |

### 5.7 `hint_logs`
| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `uuid` | PK, defaultRandom | |
| `question_id` | `uuid` | FK → `questions.id` ON DELETE CASCADE, indexed | |
| `session_id` | `uuid` | FK → `guest_sessions.id` ON DELETE CASCADE, indexed | |
| `stage` | `integer` | NOT NULL | `1` or `2` |
| `selected_wrong_index` | `integer` | NOT NULL | Wrong option chosen by student (`0..3`) |
| `hint_text` | `text` | NOT NULL | Completed streamed hint text |
| `created_at` | `timestamptz` | NOT NULL, defaultNow | |

**Transactional Integrity Rule:** Every attempt submission (`POST /api/questions/[id]/attempt`) MUST insert into `attempts`, recalculate and update `concepts`, and (when all round questions are resolved) update `quiz_rounds.status = 'completed'` inside a single `db.transaction(...)`.

---

## 6. Deterministic Concept Mastery Algorithm

Implemented as a pure, side-effect-free TypeScript module (`src/lib/domain/mastery.ts`) with 100% unit test coverage.

### 6.1 Attempt Quality Score (`0..100`)
| Outcome | Confidence | Hints Used | Revealed | Attempt Score | Misconception? |
|---|---|---|---|---|---|
| Correct | `sure` | `0` | `false` | `100` | No |
| Correct | `unsure` | `0` | `false` | `70` | No |
| Correct | any | `1` | `false` | `55` | No |
| Correct | any | `2` | `false` | `35` | No |
| Wrong / Revealed | `unsure` | any | any | `15` | No |
| Wrong | `sure` | any | `false` | `0` | **Yes** (`+1`) |

### 6.2 Concept Score Update Rule
- If `previousAttemptsCount === 0`: `nextScore = attemptScore`.
- Otherwise (recency-weighted EMA so recent improvement is rewarded without erasing history):
  - `nextScore = Math.round(clamp(attemptScore * 0.65 + previousScore * 0.35, 0, 100))`
- Special guard: if a question is retried within the same question after a wrong attempt (`hintsUsed > 0`), the mastery update reflects the assisted score (capped at `55` for 1 hint, `35` for 2 hints) so a user cannot artificially jump to `100` on a question they only solved after hints.

### 6.3 Mastery Status Classification
Evaluated in strict priority order:
1. `untested` — `attemptsCount === 0`
2. `misconception` — latest attempt is `wrong + sure` OR (`nextScore < 50` AND `misconceptionCount > 0`)
3. `weak` — `nextScore < 50`
4. `developing` — `50 <= nextScore < 80` OR (`nextScore >= 80` AND latest attempt was incorrect or revealed)
5. `mastered` — `nextScore >= 80` AND latest attempt was correct without reveal

### 6.4 Retest Concept Prioritization
Sort candidate non-mastered concepts by:
1. Status urgency: `misconception` (0) → `weak` (1) → `developing` (2) → `untested` (3)
2. Lowest `mastery_score` ascending
3. Highest `misconception_count` descending

---

## 7. LLM Architecture, Models & Guardrails

### 7.1 Provider Configuration (OpenAI-Compatible Gateway)
Configured exclusively via environment variables:
- `LLM_BASE_URL` — OpenAI-compatible gateway endpoint
- `LLM_API_KEY` — Secret API key (never committed or logged)
- `LLM_MODEL` — Primary model: `hive/deepseek-ai/deepseek-v4.1-flash-1214`
- `LLM_FALLBACK_MODEL` — Fallback model: `hive/zai-org/glm-5.3-flash`
- `LLM_TERTIARY_MODEL` — Optional backup: `hive/deepseek-ai/deepseek-v4.1-flash-1017`
- `LLM_MOCK_MODE` — When `"true"`, serves deterministic mock quizzes and streamed hints for automated tests without hitting external APIs.

### 7.2 Structured Output Guardrail Pipeline (Quiz & Concept Generation)
1. **Prompt Contract:** Instructs the model to return raw JSON matching the target schema, match the source note's language (`id` or `en`), produce 4 distinct options, and include a verbatim `sourceQuote` from the input text.
2. **Sanitization & Extraction:** Strip markdown fences (` ```json ... ``` `) and extract the outermost valid JSON payload.
3. **Strict Zod Schema Validation:**
   - 3–6 concepts (unique non-empty names).
   - 5–8 questions (diagnostic) or 3–6 questions (retest).
   - Exactly 4 distinct options per question (case/whitespace normalized).
   - Valid `correctIndex` (`0..3`) and valid `conceptIndex`.
   - Non-empty `explanation` and `sourceQuote`.
4. **Source-Quote Grounding Verification (`src/lib/domain/grounding.ts`):**
   - Normalize whitespace/punctuation and check whether `sourceQuote` matches a substring in `source_text` (or passes high n-gram/token containment ≥ 80%).
   - Set `quote_verified` per question; if more than 50% of questions fail grounding on first attempt, trigger repair retry.
5. **1x Automatic Repair Retry:** If JSON parsing, Zod validation, or grounding threshold fails, send one structured repair request containing the exact validation error summary back to the primary model.
6. **Automatic Model Fallback:** If the primary model still fails validation, times out (>25s), or returns HTTP 5xx/429, automatically retry once using `LLM_FALLBACK_MODEL`.
7. **Graceful Failure:** If both primary and fallback fail, return an actionable `502` JSON error without leaving half-written orphan records in PostgreSQL.

### 7.3 Streaming Socratic Hint Pipeline
- Endpoint streams Server-Sent Events (`text/event-stream`) chunks to the browser as tokens arrive.
- System prompt enforces strict Socratic constraints:
  - **Stage 1:** Acknowledge the misconception behind the chosen wrong option and ask 1–2 concise guiding questions. MUST NOT state the correct option letter (A/B/C/D) or paste the correct option text.
  - **Stage 2:** Point directly toward the relevant concept relationship from the study material to narrow down the reasoning, still encouraging the student to pick the right option themselves.
- Completed hint text is saved to `hint_logs` once the stream finishes.

### 7.4 Ingestion & Abuse Guardrails
- **Text bounds:** Min 500 characters, Max 25,000 characters (truncate/reject cleanly with descriptive `400` error).
- **PDF bounds:** Max 5 MB, `.pdf` MIME + magic bytes (`%PDF-`) validation. Server-side extraction via pure-JS Node-compatible extractor (`unpdf`). If extracted text has `< 300` meaningful characters, reject with a clear `"Scanned or image-only PDFs are not supported yet — please paste the text or upload a text-based PDF."` message.
- **Rate Limiting:** Lightweight sliding-window rate limiter keyed by `session_id` + client IP (e.g., max 15 quiz generations / hour and 60 hint requests / hour) returning HTTP `429` with `Retry-After`.

---

## 8. API Contract

All endpoints enforce session ownership checks: a guest session can only read or mutate its own `study_sets`, `questions`, and `attempts`.

| Method | Endpoint | Purpose | Key Behavior |
|---|---|---|---|
| `GET` | `/api/health` | Health check | Verifies DB connectivity + required env presence (never leaks secret values) |
| `GET` | `/api/study-sets` | List session sets | Returns user's study sets with concept count & overall mastery % |
| `POST` | `/api/study-sets` | Ingest & generate Round 1 | Accepts `application/json` (`paste` or `sampleId`) or `multipart/form-data` (`pdf`); creates session cookie if missing; runs LLM guardrail pipeline; persists atomically |
| `GET` | `/api/study-sets/[id]` | Fetch study set state | Returns study set, concepts, rounds, questions, attempts, hints. Strips `correctIndex` & `explanation` for unresolved questions! |
| `POST` | `/api/questions/[id]/attempt` | Submit answer or reveal | Validates ownership & payload; executes transactional attempt insert + mastery recalculation + round completion check |
| `POST` | `/api/questions/[id]/hint` | Stream Socratic hint | Validates `stage` (`1` or `2`) and `selectedWrongIndex`; streams SSE tokens; persists to `hint_logs` |
| `POST` | `/api/study-sets/[id]/retest` | Generate targeted retest | Picks weakest non-mastered concepts, passes prior stems to prevent duplicates, generates & persists new `retest` round |

---

## 9. UI / UX Design Specification

- **Aesthetic:** Crisp, high-clarity modern academic workspace (light-first neutral canvas, deep slate typography, semantic mastery accents: emerald for `mastered`, amber for `developing`, rose/crimson for `weak` & `misconception`, crisp indigo primary action). No dark neon AI cliché gradients.
- **Pages:**
  1. **`/` — Ingestion Hub & Recent Library**
     - Clean hero explaining the active-recall loop in 1 sentence.
     - 3-tab ingestion panel: **Try a Sample** (3 clickable sample cards with topic & language tags), **Paste Notes** (live char counter 500–25,000), **Upload PDF** (drag-and-drop ≤5 MB).
     - Loading state showing real step progress (`Extracting text → Identifying core concepts → Generating grounded questions...`).
     - Below: Session's recent study sets with mastery progress bars.
  2. **`/study/[id]` — Active-Recall Quiz Runner**
     - Top bar: Study set title, round badge (`Diagnostic Round 1` / `Weak-Spot Retest #2`), progress indicator, link to Dashboard.
     - Question card: Concept pill, question prompt, 4 selectable options (`1`–`4` keyboard shortcuts), Confidence selector (`Sure` / `Unsure`), Submit CTA (`Enter`).
     - Streaming Socratic Tutor panel (when wrong): progressive Stage 1 → Stage 2 streamed output with typing cursor, Retry button, and Reveal Answer button.
     - Grounded Source Citation box (shown upon correct answer or reveal): displays the exact `sourceQuote` + verified badge (`Verified in notes` / `Paraphrased`).
  3. **`/study/[id]/dashboard` — Concept Mastery Dashboard**
     - Overall Readiness score + breakdown counts (`Mastered`, `Developing`, `Weak`, `Misconceptions`).
     - Prioritized Concept Cards highlighting high-confidence misconceptions clearly.
     - Primary CTA: **"Retest Weak Concepts"** (disabled with congratulatory state if all concepts are `mastered`, plus optional "Practice Again").
     - Expandable **Original Notes** panel + round-by-round attempt history.

---

## 10. Verification, Testing & Acceptance Criteria

### Automated Gates
1. **Type Safety:** `npm run typecheck` passes with 0 errors (`strict: true`).
2. **Linting:** `npm run lint` passes with 0 errors.
3. **Unit Tests (`Vitest`):**
   - Mastery scoring matrix across all confidence/hint/reveal combinations.
   - Misconception flagging & retest prioritization ordering.
   - LLM JSON fence stripping, Zod validation, 1x repair retry, and fallback model switching.
   - Source-quote verification logic (exact match, whitespace/case variance, hallucinated quote rejection).
   - Input & PDF validation guards.
4. **End-to-End Tests (`Playwright` with `LLM_MOCK_MODE=true`):**
   - Click 1-click sample note → lands on `/study/[id]`.
   - Submit wrong answer with `Sure` confidence → receive streamed Stage 1 & Stage 2 Socratic hints → reveal answer + see grounded citation.
   - Complete remaining questions → navigate to `/study/[id]/dashboard` → verify misconception/weak concept badge persists after page reload.
   - Click **"Retest Weak Concepts"** → complete targeted retest correctly → verify concept mastery score increases on dashboard.
5. **CI Pipeline:** GitHub Actions runs `typecheck`, `lint`, `vitest`, and `playwright` on every push/PR.

### Definition of Done (MVP Ready to Share with Pintarly)
- Deployed live on Vercel with production PostgreSQL (Neon/Supabase) and live Deploy LLM gateway env vars.
- Full 10-second guest tryout works smoothly on both desktop and mobile viewports.
- `ENGINEERING.md` contains real, concrete notes on architecture decisions, real root-cause bugs encountered & solved, and real examples of reviewing/overriding coding-agent outputs.
- `README.md` features the live URL, concise architecture diagram, local setup steps, and engineering highlights.

---

## 11. Phased Execution Plan

- **Phase 1 — Foundation & Schema:** Initialize Next.js App Router + Tailwind + TypeScript strict + Drizzle ORM + PostgreSQL schema + Vitest + Playwright + GitHub Actions CI.
- **Phase 2 — Domain Core & LLM Guardrails:** Build `mastery.ts`, `grounding.ts`, `samples.ts`, `llm/client.ts` (OpenAI-compatible + Zod + repair + fallback + streaming + mock mode), and complete Vitest suite.
- **Phase 3 — Backend APIs & Ingestion:** Build signed guest sessions, PDF extractor (`unpdf`), rate limiter, and all REST + SSE endpoints with transactional DB writes.
- **Phase 4 — Frontend Experience:** Build `/`, `/study/[id]`, and `/study/[id]/dashboard` with streaming SSE reader, keyboard shortcuts, and polished responsive UI.
- **Phase 5 — E2E Verification, Engineering Docs & Deployment:** Pass Playwright E2E suite, verify production build, finalize `ENGINEERING.md` and `README.md`, and deploy live to Vercel.
