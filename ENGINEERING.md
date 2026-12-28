# Engineering Notes & AI-Assisted Build Log

This document records real architectural trade-offs, root-cause bug investigations, and concrete lessons from building **RecallLoop** with coding agents. Entries are written live as issues occur—never fabricated retroactively.

---

## 1. Key Architectural Decisions

### ADR-001: Guest-First Signed Session Cookies Over OAuth Login Wall
- **Context:** Reviewers and first-time students drop off when forced through account signup before experiencing core product value, yet concept mastery tracking requires durable per-user persistence.
- **Decision:** Issue a signed `httpOnly` anonymous session cookie backed by a PostgreSQL `guest_sessions` table on first ingestion.
- **Trade-off:** Cross-device sync is deferred to v2, in exchange for <10-second onboarding with genuine relational persistence and session ownership isolation.

### ADR-002: Provider-Agnostic OpenAI-Compatible LLM Layer + Guardrail Pipeline
- **Context:** Hosted fast-tier flash models (e.g., `hive/deepseek-ai/deepseek-v4.1-flash-1214`, `hive/zai-org/glm-5.3-flash`) occasionally wrap JSON in markdown fences, emit duplicate distractors, or hallucinate quotes.
- **Decision:** Build an isolated LLM guardrail pipeline combining fence stripping, strict Zod validation, programmatic source-quote verification, 1x error-aware repair retry, and automatic fallback model switching—plus a deterministic `LLM_MOCK_MODE` adapter for CI/E2E.
- **Trade-off:** Adds one structured abstraction layer early, preventing silent runtime failures and flaky E2E tests.

### ADR-003: Pure Deterministic Mastery Engine + Transactional Updates
- **Context:** Letting an LLM judge mastery scores introduces nondeterminism, latency, and untestable behavior.
- **Decision:** Compute concept mastery scores, misconception flags (`wrong + sure`), and retest priorities in a pure TypeScript module (`src/lib/domain/mastery.ts`) executed inside a PostgreSQL transaction alongside attempt insertion.

---

## 2. Root-Cause Bug Log

*(Updated live during implementation as real bugs are discovered, traced to root cause, and permanently fixed.)*

---

## 3. Coding Agent Review & Override Log

*(Updated live during implementation whenever generated code contains subtle bugs, edge-case flaws, or over-engineering that must be rejected, rewritten, and locked down with automated tests.)*
