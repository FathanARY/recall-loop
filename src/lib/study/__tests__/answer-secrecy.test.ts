import { describe, expect, it } from "vitest";
import { buildQuestionDto, type RawQuestionRecord } from "../queries";

const RAW_QUESTION: RawQuestionRecord = {
  id: "11111111-1111-4111-8111-111111111111",
  roundId: "22222222-2222-4222-8222-222222222222",
  conceptId: "33333333-3333-4333-8333-333333333333",
  orderIndex: 0,
  prompt: "Which complexity does binary search achieve?",
  options: ["O(1)", "O(log n)", "O(n)", "O(n^2)"],
  correctIndex: 1,
  explanation: "Binary search halves the remaining search space every step.",
  sourceQuote: "O(log n) halves the search space each step as in binary search",
  quoteVerified: true,
};

describe("buildQuestionDto answer secrecy", () => {
  it("strips correctIndex, explanation, and sourceQuote when unanswered or only wrong", () => {
    const unanswered = buildQuestionDto({
      question: RAW_QUESTION,
      conceptName: "Big-O",
      questionAttempts: [],
      questionHints: [],
    });
    expect(unanswered.resolved).toBe(false);
    expect("correctIndex" in unanswered).toBe(false);
    expect("explanation" in unanswered).toBe(false);
    expect("sourceQuote" in unanswered).toBe(false);

    const wrongOnly = buildQuestionDto({
      question: RAW_QUESTION,
      conceptName: "Big-O",
      questionAttempts: [
        {
          id: "a1",
          questionId: RAW_QUESTION.id,
          conceptId: RAW_QUESTION.conceptId,
          selectedIndex: 2,
          confidence: "sure",
          isCorrect: false,
          hintsUsed: 0,
          revealed: false,
          createdAt: "2026-12-28T00:00:00.000Z",
        },
      ],
      questionHints: [
        {
          id: "h1",
          questionId: RAW_QUESTION.id,
          stage: 1,
          selectedWrongIndex: 2,
          hintText: "Think about halving.",
          createdAt: "2026-12-28T00:00:05.000Z",
        },
        {
          id: "h2",
          questionId: RAW_QUESTION.id,
          stage: 1,
          selectedWrongIndex: 2,
          hintText: "Duplicate stage 1 should still count as 1 stage.",
          createdAt: "2026-12-28T00:00:06.000Z",
        },
      ],
    });
    expect(wrongOnly.resolved).toBe(false);
    expect(wrongOnly.hintsUsedCount).toBe(1);
    expect(wrongOnly.lastWrongIndex).toBe(2);
    expect("correctIndex" in wrongOnly).toBe(false);
    expect("explanation" in wrongOnly).toBe(false);
    expect("sourceQuote" in wrongOnly).toBe(false);
  });

  it("exposes answer, explanation, and citation once solved or explicitly revealed", () => {
    const revealed = buildQuestionDto({
      question: RAW_QUESTION,
      conceptName: "Big-O",
      questionAttempts: [
        {
          id: "a2",
          questionId: RAW_QUESTION.id,
          conceptId: RAW_QUESTION.conceptId,
          selectedIndex: -1,
          confidence: "unsure",
          isCorrect: false,
          hintsUsed: 1,
          revealed: true,
          createdAt: "2026-12-28T00:00:10.000Z",
        },
      ],
      questionHints: [],
    });
    expect(revealed.resolved).toBe(true);
    if (revealed.resolved) {
      expect(revealed.correctIndex).toBe(1);
      expect(revealed.explanation).toBe(RAW_QUESTION.explanation);
      expect(revealed.sourceQuote).toBe(RAW_QUESTION.sourceQuote);
      expect(revealed.quoteVerified).toBe(true);
    }
  });
});