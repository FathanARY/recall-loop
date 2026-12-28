import { and, asc, eq, inArray, sql } from "drizzle-orm";
import { getDb } from "@/db";
import {
  attempts,
  concepts,
  hintLogs,
  questions,
  quizRounds,
  studySets,
  type SourceMeta,
} from "@/db/schema";
import type { StudyLanguage } from "@/lib/domain/language";
import {
  calculateNextMastery,
  sortConceptsForRetest,
  type Confidence,
} from "@/lib/domain/mastery";
import {
  generateDiagnosticQuiz,
  generateRetestQuiz,
} from "@/lib/llm/client";
import type { AttemptResponseDto, SourceType } from "@/types/study";

export class StudyServiceError extends Error {
  public readonly statusCode: number;

  constructor(message: string, statusCode: number) {
    super(message);
    this.name = "StudyServiceError";
    this.statusCode = statusCode;
  }
}

export async function createStudySetWithDiagnosticRound(params: {
  sessionId: string;
  sourceType: SourceType;
  language: StudyLanguage;
  sourceText: string;
  sourceMeta: SourceMeta;
  titleHint?: string;
}): Promise<{ studySetId: string; roundId: string }> {
  const generated = await generateDiagnosticQuiz({
    sourceText: params.sourceText,
    language: params.language,
    titleHint: params.titleHint,
  });

  const finalTitle =
    params.titleHint?.trim() || generated.data.title || "Untitled Study Set";

  const db = getDb();
  return db.transaction(async (tx) => {
    const [studySet] = await tx
      .insert(studySets)
      .values({
        sessionId: params.sessionId,
        title: finalTitle.slice(0, 140),
        sourceType: params.sourceType,
        language: params.language,
        sourceText: params.sourceText,
        sourceMeta: {
          ...params.sourceMeta,
          charCount: params.sourceText.length,
        },
      })
      .returning({ id: studySets.id });

    if (!studySet) {
      throw new Error("Failed to insert study_sets record.");
    }

    const insertedConcepts = await tx
      .insert(concepts)
      .values(
        generated.data.concepts.map((concept, idx) => ({
          studySetId: studySet.id,
          name: concept.name,
          summary: concept.summary,
          orderIndex: idx,
        })),
      )
      .returning({ id: concepts.id, orderIndex: concepts.orderIndex });

    const conceptIdByOrder = new Map<number, string>(
      insertedConcepts.map((row) => [row.orderIndex, row.id]),
    );

    const [round] = await tx
      .insert(quizRounds)
      .values({
        studySetId: studySet.id,
        roundNumber: 1,
        roundType: "diagnostic",
        status: "in_progress",
      })
      .returning({ id: quizRounds.id });

    if (!round) {
      throw new Error("Failed to insert initial quiz_rounds record.");
    }

    await tx.insert(questions).values(
      generated.data.questions.map((question, idx) => {
        const conceptId = conceptIdByOrder.get(question.conceptIndex);
        if (!conceptId) {
          throw new Error(
            `Concept index ${question.conceptIndex} missing after insert.`,
          );
        }
        return {
          roundId: round.id,
          conceptId,
          orderIndex: idx,
          prompt: question.prompt,
          options: question.options,
          correctIndex: question.correctIndex,
          explanation: question.explanation,
          sourceQuote: question.sourceQuote,
          quoteVerified: generated.quoteVerifications[idx] ?? false,
        };
      }),
    );

    return { studySetId: studySet.id, roundId: round.id };
  });
}

export async function submitQuestionAttempt(params: {
  sessionId: string;
  questionId: string;
  selectedIndex: number;
  confidence: Confidence;
  hintsUsed: number;
  revealed: boolean;
}): Promise<AttemptResponseDto> {
  const db = getDb();

  return db.transaction(async (tx) => {
    const [row] = await tx
      .select({
        question: questions,
        roundStatus: quizRounds.status,
        studySetId: quizRounds.studySetId,
        ownerSessionId: studySets.sessionId,
      })
      .from(questions)
      .innerJoin(quizRounds, eq(questions.roundId, quizRounds.id))
      .innerJoin(studySets, eq(quizRounds.studySetId, studySets.id))
      .where(
        and(
          eq(questions.id, params.questionId),
          eq(studySets.sessionId, params.sessionId),
        ),
      )
      .limit(1);

    if (!row) {
      throw new StudyServiceError("Question not found.", 404);
    }

    const existingAttempts = await tx
      .select({
        isCorrect: attempts.isCorrect,
        revealed: attempts.revealed,
      })
      .from(attempts)
      .where(
        and(
          eq(attempts.questionId, row.question.id),
          eq(attempts.sessionId, params.sessionId),
        ),
      );

    const alreadyResolved = existingAttempts.some(
      (attempt) => attempt.isCorrect || attempt.revealed,
    );
    if (alreadyResolved) {
      throw new StudyServiceError(
        "This question has already been resolved.",
        409,
      );
    }

    // Lock the concept row for serialized mastery updates across concurrent requests
    const [concept] = await tx
      .select()
      .from(concepts)
      .where(eq(concepts.id, row.question.conceptId))
      .for("update")
      .limit(1);

    if (!concept) {
      throw new StudyServiceError("Concept record missing.", 500);
    }

    // Enforce server-side hint count so clients cannot spoof hintsUsed: 0 after receiving hints
    const existingHints = await tx
      .select({ stage: hintLogs.stage })
      .from(hintLogs)
      .where(
        and(
          eq(hintLogs.questionId, row.question.id),
          eq(hintLogs.sessionId, params.sessionId),
        ),
      );
    const serverHintsCount = Math.min(
      2,
      new Set(existingHints.map((hint) => hint.stage)).size,
    );
    const effectiveHintsUsed = Math.min(
      2,
      Math.max(params.hintsUsed, serverHintsCount),
    );

    const isCorrect =
      !params.revealed && params.selectedIndex === row.question.correctIndex;

    const masteryUpdate = calculateNextMastery(
      {
        masteryScore: concept.masteryScore,
        attemptsCount: concept.attemptsCount,
        misconceptionCount: concept.misconceptionCount,
      },
      {
        isCorrect,
        confidence: params.confidence,
        hintsUsed: effectiveHintsUsed,
        revealed: params.revealed,
      },
    );

    const [insertedAttempt] = await tx
      .insert(attempts)
      .values({
        questionId: row.question.id,
        conceptId: concept.id,
        sessionId: params.sessionId,
        selectedIndex: params.selectedIndex,
        confidence: params.confidence,
        isCorrect,
        hintsUsed: effectiveHintsUsed,
        revealed: params.revealed,
      })
      .returning();

    if (!insertedAttempt) {
      throw new Error("Failed to persist attempt.");
    }

    const now = new Date();
    const [updatedConcept] = await tx
      .update(concepts)
      .set({
        masteryScore: masteryUpdate.masteryScore,
        masteryStatus: masteryUpdate.masteryStatus,
        attemptsCount: masteryUpdate.attemptsCount,
        misconceptionCount: masteryUpdate.misconceptionCount,
        updatedAt: now,
      })
      .where(eq(concepts.id, concept.id))
      .returning();

    if (!updatedConcept) {
      throw new Error("Failed to update concept mastery.");
    }

    const resolvedNow = isCorrect || params.revealed;
    let roundCompleted = row.roundStatus === "completed";

    if (resolvedNow && !roundCompleted) {
      const roundQuestionRows = await tx
        .select({ id: questions.id })
        .from(questions)
        .where(eq(questions.roundId, row.question.roundId));

      const roundQuestionIds = roundQuestionRows.map((q) => q.id);
      const resolvedAttempts = await tx
        .select({ questionId: attempts.questionId })
        .from(attempts)
        .where(
          and(
            inArray(attempts.questionId, roundQuestionIds),
            eq(attempts.sessionId, params.sessionId),
            sql`(${attempts.isCorrect} = true OR ${attempts.revealed} = true)`,
          ),
        );

      const resolvedIds = new Set(resolvedAttempts.map((a) => a.questionId));
      if (
        roundQuestionIds.length > 0 &&
        roundQuestionIds.every((id) => resolvedIds.has(id))
      ) {
        await tx
          .update(quizRounds)
          .set({ status: "completed", completedAt: now })
          .where(eq(quizRounds.id, row.question.roundId));
        roundCompleted = true;
      }
    }

    const responseBase: AttemptResponseDto = {
      attempt: {
        id: insertedAttempt.id,
        questionId: insertedAttempt.questionId,
        conceptId: insertedAttempt.conceptId,
        selectedIndex: insertedAttempt.selectedIndex,
        confidence: insertedAttempt.confidence,
        isCorrect: insertedAttempt.isCorrect,
        hintsUsed: insertedAttempt.hintsUsed,
        revealed: insertedAttempt.revealed,
        createdAt: insertedAttempt.createdAt.toISOString(),
      },
      concept: {
        id: updatedConcept.id,
        name: updatedConcept.name,
        summary: updatedConcept.summary,
        orderIndex: updatedConcept.orderIndex,
        masteryScore: updatedConcept.masteryScore,
        masteryStatus: updatedConcept.masteryStatus,
        attemptsCount: updatedConcept.attemptsCount,
        misconceptionCount: updatedConcept.misconceptionCount,
        updatedAt: updatedConcept.updatedAt.toISOString(),
      },
      isMisconception: masteryUpdate.isMisconception,
      attemptScore: masteryUpdate.attemptScore,
      roundCompleted,
      roundId: row.question.roundId,
      resolved: resolvedNow,
    };

    // Preserve Answer Secrecy: only attach answer/explanation/sourceQuote when resolved
    if (!resolvedNow) {
      return responseBase;
    }

    return {
      ...responseBase,
      correctIndex: row.question.correctIndex,
      explanation: row.question.explanation,
      sourceQuote: row.question.sourceQuote,
      quoteVerified: row.question.quoteVerified,
    };
  });
}

export async function createRetestRound(params: {
  sessionId: string;
  studySetId: string;
}): Promise<{ roundId: string; roundNumber: number; targetedConcepts: number }> {
  const db = getDb();

  const [studySet] = await db
    .select()
    .from(studySets)
    .where(
      and(
        eq(studySets.id, params.studySetId),
        eq(studySets.sessionId, params.sessionId),
      ),
    )
    .limit(1);

  if (!studySet) {
    throw new StudyServiceError("Study set not found.", 404);
  }

  const allConcepts = await db
    .select()
    .from(concepts)
    .where(eq(concepts.studySetId, studySet.id))
    .orderBy(asc(concepts.orderIndex));

  const targetConcepts = sortConceptsForRetest(allConcepts);
  if (targetConcepts.length === 0) {
    throw new StudyServiceError(
      "All concepts in this study set are already mastered.",
      409,
    );
  }

  const existingRounds = await db
    .select({ id: quizRounds.id, roundNumber: quizRounds.roundNumber })
    .from(quizRounds)
    .where(eq(quizRounds.studySetId, studySet.id));

  const roundIds = existingRounds.map((r) => r.id);
  const priorQuestions =
    roundIds.length > 0
      ? await db
          .select({ prompt: questions.prompt })
          .from(questions)
          .where(inArray(questions.roundId, roundIds))
      : [];

  const generated = await generateRetestQuiz({
    sourceText: studySet.sourceText,
    language: studySet.language,
    targetConcepts: targetConcepts.map((c) => ({
      name: c.name,
      summary: c.summary,
      status: c.masteryStatus,
    })),
    priorStems: priorQuestions.map((q) => q.prompt),
  });

  return db.transaction(async (tx) => {
    const [maxRow] = await tx
      .select({
        maxRound: sql<number>`COALESCE(MAX(${quizRounds.roundNumber}), 0)`,
      })
      .from(quizRounds)
      .where(eq(quizRounds.studySetId, studySet.id));

    const nextRoundNumber = Number(maxRow?.maxRound ?? 0) + 1;

    const [newRound] = await tx
      .insert(quizRounds)
      .values({
        studySetId: studySet.id,
        roundNumber: nextRoundNumber,
        roundType: "retest",
        status: "in_progress",
      })
      .returning({ id: quizRounds.id });

    if (!newRound) {
      throw new Error("Failed to insert retest round.");
    }

    await tx.insert(questions).values(
      generated.data.questions.map((question, idx) => {
        const targetConcept = targetConcepts[question.conceptIndex];
        if (!targetConcept) {
          throw new Error(
            `Target concept index ${question.conceptIndex} out of range.`,
          );
        }
        return {
          roundId: newRound.id,
          conceptId: targetConcept.id,
          orderIndex: idx,
          prompt: question.prompt,
          options: question.options,
          correctIndex: question.correctIndex,
          explanation: question.explanation,
          sourceQuote: question.sourceQuote,
          quoteVerified: generated.quoteVerifications[idx] ?? false,
        };
      }),
    );

    return {
      roundId: newRound.id,
      roundNumber: nextRoundNumber,
      targetedConcepts: targetConcepts.length,
    };
  });
}

export async function getOwnedQuestionForHint(params: {
  sessionId: string;
  questionId: string;
}) {
  const db = getDb();
  const [row] = await db
    .select({
      questionId: questions.id,
      prompt: questions.prompt,
      options: questions.options,
      correctIndex: questions.correctIndex,
      sourceQuote: questions.sourceQuote,
      conceptName: concepts.name,
      language: studySets.language,
    })
    .from(questions)
    .innerJoin(concepts, eq(questions.conceptId, concepts.id))
    .innerJoin(quizRounds, eq(questions.roundId, quizRounds.id))
    .innerJoin(studySets, eq(quizRounds.studySetId, studySets.id))
    .where(
      and(
        eq(questions.id, params.questionId),
        eq(studySets.sessionId, params.sessionId),
      ),
    )
    .limit(1);

  if (!row) return null;

  const wrongAttempts = await db
    .select({ selectedIndex: attempts.selectedIndex })
    .from(attempts)
    .where(
      and(
        eq(attempts.questionId, row.questionId),
        eq(attempts.sessionId, params.sessionId),
        eq(attempts.isCorrect, false),
        eq(attempts.revealed, false),
      ),
    );

  return {
    ...row,
    wrongAttemptIndices: new Set(wrongAttempts.map((a) => a.selectedIndex)),
  };
}

export async function saveHintLog(params: {
  questionId: string;
  sessionId: string;
  stage: 1 | 2;
  selectedWrongIndex: number;
  hintText: string;
}): Promise<void> {
  const db = getDb();
  await db.insert(hintLogs).values({
    questionId: params.questionId,
    sessionId: params.sessionId,
    stage: params.stage,
    selectedWrongIndex: params.selectedWrongIndex,
    hintText: params.hintText,
  });
}