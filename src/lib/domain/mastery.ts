export type Confidence = "sure" | "unsure";

export type MasteryStatus =
  | "untested"
  | "misconception"
  | "weak"
  | "developing"
  | "mastered";

export interface AttemptOutcomeInput {
  isCorrect: boolean;
  confidence: Confidence;
  hintsUsed: number;
  revealed: boolean;
}

export interface AttemptScoreResult {
  attemptScore: number;
  isMisconception: boolean;
}

export interface ConceptMasteryState {
  masteryScore: number;
  attemptsCount: number;
  misconceptionCount: number;
}

export interface ConceptMasteryUpdate {
  masteryScore: number;
  masteryStatus: MasteryStatus;
  attemptsCount: number;
  misconceptionCount: number;
  attemptScore: number;
  isMisconception: boolean;
}

export interface ConceptForPrioritization {
  id: string;
  orderIndex: number;
  masteryScore: number;
  masteryStatus: MasteryStatus;
  misconceptionCount: number;
}

export interface MasterySummaryCounts {
  mastered: number;
  developing: number;
  weak: number;
  misconception: number;
  untested: number;
}

const STATUS_URGENCY: Record<MasteryStatus, number> = {
  misconception: 0,
  weak: 1,
  developing: 2,
  untested: 3,
  mastered: 4,
};

function clampScore(value: number): number {
  return Math.min(100, Math.max(0, value));
}

/**
 * Computes the deterministic quality score (0..100) and misconception flag
 * for a single attempt per PRD Section 6.1.
 *
 * When a student explicitly reveals the answer (without solving), the reveal
 * itself scores 15 and does not increment misconception_count a second time
 * (any prior wrong + sure attempt already recorded the misconception).
 */
export function calculateAttemptScore(
  input: AttemptOutcomeInput,
): AttemptScoreResult {
  const hintsUsed = Math.min(2, Math.max(0, Math.floor(input.hintsUsed)));

  if (input.revealed) {
    return { attemptScore: 15, isMisconception: false };
  }

  if (input.isCorrect) {
    if (hintsUsed === 1) {
      return { attemptScore: 55, isMisconception: false };
    }
    if (hintsUsed >= 2) {
      return { attemptScore: 35, isMisconception: false };
    }
    return {
      attemptScore: input.confidence === "sure" ? 100 : 70,
      isMisconception: false,
    };
  }

  if (input.confidence === "sure") {
    return { attemptScore: 0, isMisconception: true };
  }

  return { attemptScore: 15, isMisconception: false };
}

/**
 * Classifies concept mastery status in strict priority order per PRD Section 6.3.
 */
export function classifyMasteryStatus(params: {
  masteryScore: number;
  attemptsCount: number;
  misconceptionCount: number;
  latestIsCorrect: boolean;
  latestIsMisconception: boolean;
  latestRevealed: boolean;
}): MasteryStatus {
  if (params.attemptsCount === 0) {
    return "untested";
  }

  if (
    params.latestIsMisconception ||
    (params.masteryScore < 50 && params.misconceptionCount > 0)
  ) {
    return "misconception";
  }

  if (params.masteryScore < 50) {
    return "weak";
  }

  if (
    params.masteryScore < 80 ||
    !params.latestIsCorrect ||
    params.latestRevealed
  ) {
    return "developing";
  }

  return "mastered";
}

/**
 * Applies the recency-weighted EMA update (65% current attempt, 35% history)
 * and recomputes status per PRD Section 6.2 & 6.3.
 */
export function calculateNextMastery(
  previous: ConceptMasteryState,
  attempt: AttemptOutcomeInput,
): ConceptMasteryUpdate {
  const { attemptScore, isMisconception } = calculateAttemptScore(attempt);

  const rawNextScore =
    previous.attemptsCount === 0
      ? attemptScore
      : attemptScore * 0.65 + previous.masteryScore * 0.35;

  const masteryScore = Math.round(clampScore(rawNextScore));
  const attemptsCount = previous.attemptsCount + 1;
  const misconceptionCount =
    previous.misconceptionCount + (isMisconception ? 1 : 0);

  const masteryStatus = classifyMasteryStatus({
    masteryScore,
    attemptsCount,
    misconceptionCount,
    latestIsCorrect: attempt.isCorrect && !attempt.revealed,
    latestIsMisconception: isMisconception,
    latestRevealed: attempt.revealed,
  });

  return {
    masteryScore,
    masteryStatus,
    attemptsCount,
    misconceptionCount,
    attemptScore,
    isMisconception,
  };
}

/**
 * Filters to non-mastered concepts and sorts by retest urgency per PRD Section 6.4:
 * misconception -> weak -> developing -> untested, then lowest score, then highest misconception count.
 */
export function sortConceptsForRetest<T extends ConceptForPrioritization>(
  concepts: readonly T[],
): T[] {
  return concepts
    .filter((concept) => concept.masteryStatus !== "mastered")
    .sort((a, b) => {
      const urgencyDiff =
        STATUS_URGENCY[a.masteryStatus] - STATUS_URGENCY[b.masteryStatus];
      if (urgencyDiff !== 0) return urgencyDiff;

      const scoreDiff = a.masteryScore - b.masteryScore;
      if (scoreDiff !== 0) return scoreDiff;

      const misconceptionDiff = b.misconceptionCount - a.misconceptionCount;
      if (misconceptionDiff !== 0) return misconceptionDiff;

      return a.orderIndex - b.orderIndex;
    });
}

/**
 * Orders all concepts for dashboard display (most urgent first, mastered last).
 */
export function sortConceptsByUrgency<T extends ConceptForPrioritization>(
  concepts: readonly T[],
): T[] {
  return [...concepts].sort((a, b) => {
    const urgencyDiff =
      STATUS_URGENCY[a.masteryStatus] - STATUS_URGENCY[b.masteryStatus];
    if (urgencyDiff !== 0) return urgencyDiff;

    const scoreDiff = a.masteryScore - b.masteryScore;
    if (scoreDiff !== 0) return scoreDiff;

    const misconceptionDiff = b.misconceptionCount - a.misconceptionCount;
    if (misconceptionDiff !== 0) return misconceptionDiff;

    return a.orderIndex - b.orderIndex;
  });
}

export function computeOverallMastery(
  concepts: readonly Pick<ConceptForPrioritization, "masteryScore">[],
): number {
  if (concepts.length === 0) return 0;
  const total = concepts.reduce((sum, item) => sum + item.masteryScore, 0);
  return Math.round(clampScore(total / concepts.length));
}

export function summarizeConceptStatuses(
  concepts: readonly Pick<ConceptForPrioritization, "masteryStatus">[],
): MasterySummaryCounts {
  const counts: MasterySummaryCounts = {
    mastered: 0,
    developing: 0,
    weak: 0,
    misconception: 0,
    untested: 0,
  };

  for (const concept of concepts) {
    counts[concept.masteryStatus] += 1;
  }

  return counts;
}