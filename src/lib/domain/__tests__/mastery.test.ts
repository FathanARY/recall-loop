import { describe, expect, it } from "vitest";
import {
  calculateAttemptScore,
  calculateNextMastery,
  classifyMasteryStatus,
  computeOverallMastery,
  sortConceptsByUrgency,
  sortConceptsForRetest,
  summarizeConceptStatuses,
} from "../mastery";

describe("calculateAttemptScore", () => {
  it("scores every outcome/confidence/hint/reveal combination per PRD Section 6.1", () => {
    expect(
      calculateAttemptScore({
        isCorrect: true,
        confidence: "sure",
        hintsUsed: 0,
        revealed: false,
      }),
    ).toEqual({ attemptScore: 100, isMisconception: false });

    expect(
      calculateAttemptScore({
        isCorrect: true,
        confidence: "unsure",
        hintsUsed: 0,
        revealed: false,
      }),
    ).toEqual({ attemptScore: 70, isMisconception: false });

    expect(
      calculateAttemptScore({
        isCorrect: true,
        confidence: "sure",
        hintsUsed: 1,
        revealed: false,
      }),
    ).toEqual({ attemptScore: 55, isMisconception: false });

    expect(
      calculateAttemptScore({
        isCorrect: true,
        confidence: "unsure",
        hintsUsed: 2,
        revealed: false,
      }),
    ).toEqual({ attemptScore: 35, isMisconception: false });

    expect(
      calculateAttemptScore({
        isCorrect: false,
        confidence: "unsure",
        hintsUsed: 0,
        revealed: false,
      }),
    ).toEqual({ attemptScore: 15, isMisconception: false });

    expect(
      calculateAttemptScore({
        isCorrect: false,
        confidence: "sure",
        hintsUsed: 0,
        revealed: false,
      }),
    ).toEqual({ attemptScore: 0, isMisconception: true });

    expect(
      calculateAttemptScore({
        isCorrect: false,
        confidence: "sure",
        hintsUsed: 2,
        revealed: true,
      }),
    ).toEqual({ attemptScore: 15, isMisconception: false });
  });
});

describe("calculateNextMastery", () => {
  it("uses exact attempt score on the first attempt", () => {
    const first = calculateNextMastery(
      { masteryScore: 0, attemptsCount: 0, misconceptionCount: 0 },
      { isCorrect: true, confidence: "sure", hintsUsed: 0, revealed: false },
    );
    expect(first).toMatchObject({
      masteryScore: 100,
      masteryStatus: "mastered",
      attemptsCount: 1,
      misconceptionCount: 0,
    });
  });

  it("flags high-confidence misconception and applies recency-weighted EMA", () => {
    const wrongSure = calculateNextMastery(
      { masteryScore: 0, attemptsCount: 0, misconceptionCount: 0 },
      { isCorrect: false, confidence: "sure", hintsUsed: 0, revealed: false },
    );
    expect(wrongSure).toMatchObject({
      masteryScore: 0,
      masteryStatus: "misconception",
      attemptsCount: 1,
      misconceptionCount: 1,
      isMisconception: true,
    });

    // Assisted retry after 1 hint cannot jump straight to 100
    const assistedRetry = calculateNextMastery(wrongSure, {
      isCorrect: true,
      confidence: "sure",
      hintsUsed: 1,
      revealed: false,
    });
    expect(assistedRetry.masteryScore).toBe(36);
    expect(assistedRetry.masteryStatus).toBe("misconception");

    // Clean correct + sure retry pulls score up significantly
    const cleanRetest = calculateNextMastery(assistedRetry, {
      isCorrect: true,
      confidence: "sure",
      hintsUsed: 0,
      revealed: false,
    });
    expect(cleanRetest.masteryScore).toBe(78);
    expect(cleanRetest.masteryStatus).toBe("developing");

    const masteredRetest = calculateNextMastery(cleanRetest, {
      isCorrect: true,
      confidence: "sure",
      hintsUsed: 0,
      revealed: false,
    });
    expect(masteredRetest.masteryScore).toBe(92);
    expect(masteredRetest.masteryStatus).toBe("mastered");
  });

  it("keeps status developing if score >= 80 but latest attempt was wrong/unsure", () => {
    const status = classifyMasteryStatus({
      masteryScore: 82,
      attemptsCount: 3,
      misconceptionCount: 0,
      latestIsCorrect: false,
      latestIsMisconception: false,
      latestRevealed: false,
    });
    expect(status).toBe("developing");
  });

  it("returns untested when attemptsCount is 0", () => {
    expect(
      classifyMasteryStatus({
        masteryScore: 0,
        attemptsCount: 0,
        misconceptionCount: 0,
        latestIsCorrect: false,
        latestIsMisconception: false,
        latestRevealed: false,
      }),
    ).toBe("untested");
  });
});

describe("retest prioritization and dashboard summaries", () => {
  const sample = [
    { id: "m1", orderIndex: 0, masteryScore: 95, masteryStatus: "mastered" as const, misconceptionCount: 0 },
    { id: "d1", orderIndex: 1, masteryScore: 65, masteryStatus: "developing" as const, misconceptionCount: 0 },
    { id: "w1", orderIndex: 2, masteryScore: 30, masteryStatus: "weak" as const, misconceptionCount: 0 },
    { id: "mc1", orderIndex: 3, masteryScore: 20, masteryStatus: "misconception" as const, misconceptionCount: 1 },
    { id: "mc2", orderIndex: 4, masteryScore: 20, masteryStatus: "misconception" as const, misconceptionCount: 2 },
    { id: "u1", orderIndex: 5, masteryScore: 0, masteryStatus: "untested" as const, misconceptionCount: 0 },
  ];

  it("excludes mastered concepts and orders by urgency, score, then misconception count", () => {
    expect(sortConceptsForRetest(sample).map((c) => c.id)).toEqual([
      "mc2",
      "mc1",
      "w1",
      "d1",
      "u1",
    ]);
  });

  it("orders all concepts for dashboard display with mastered last", () => {
    expect(sortConceptsByUrgency(sample).map((c) => c.id)).toEqual([
      "mc2",
      "mc1",
      "w1",
      "d1",
      "u1",
      "m1",
    ]);
  });

  it("computes overall mastery average and status counts", () => {
    expect(computeOverallMastery([])).toBe(0);
    expect(computeOverallMastery(sample)).toBe(38);
    expect(summarizeConceptStatuses(sample)).toEqual({
      mastered: 1,
      developing: 1,
      weak: 1,
      misconception: 2,
      untested: 1,
    });
  });
});