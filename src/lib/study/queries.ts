import { asc, desc, eq, inArray, and } from "drizzle-orm";
import { getDb } from "@/db";
import {
  attempts,
  concepts,
  hintLogs,
  questions,
  quizRounds,
  studySets,
} from "@/db/schema";
import {
  computeOverallMastery,
  sortConceptsByUrgency,
  summarizeConceptStatuses,
} from "@/lib/domain/mastery";
import type {
  AttemptDto,
  ConceptDto,
  HintLogDto,
  QuestionDto,
  QuizRoundDto,
  StudySetDetailDto,
  StudySetSummaryDto,
} from "@/types/study";

export interface RawQuestionRecord {
  id: string;
  roundId: string;
  conceptId: string;
  orderIndex: number;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  sourceQuote: string;
  quoteVerified: boolean;
}

/**
 * Pure DTO mapper enforcing Answer Secrecy (AGENTS.md Section 3):
 * Unresolved questions (neither solved correctly nor explicitly revealed)
 * MUST NEVER include correctIndex, explanation, sourceQuote, or quoteVerified.
 */
export function buildQuestionDto(params: {
  question: RawQuestionRecord;
  conceptName: string;
  questionAttempts: AttemptDto[];
  questionHints: HintLogDto[];
}): QuestionDto {
  const { question, conceptName, questionAttempts, questionHints } = params;

  const isResolved = questionAttempts.some(
    (attempt) => attempt.isCorrect || attempt.revealed,
  );

  const distinctHintStages = new Set(questionHints.map((hint) => hint.stage));
  const hintsUsedCount = Math.min(2, distinctHintStages.size);

  const wrongAttempts = questionAttempts.filter(
    (attempt) => !attempt.isCorrect && !attempt.revealed && attempt.selectedIndex >= 0,
  );
  const lastWrongIndex =
    wrongAttempts.length > 0
      ? (wrongAttempts[wrongAttempts.length - 1]?.selectedIndex ?? null)
      : null;

  const base = {
    id: question.id,
    roundId: question.roundId,
    conceptId: question.conceptId,
    conceptName,
    orderIndex: question.orderIndex,
    prompt: question.prompt,
    options: question.options,
    attempts: questionAttempts,
    hints: questionHints,
    hintsUsedCount,
    lastWrongIndex,
  };

  if (!isResolved) {
    return {
      ...base,
      resolved: false,
    };
  }

  return {
    ...base,
    resolved: true,
    correctIndex: question.correctIndex,
    explanation: question.explanation,
    sourceQuote: question.sourceQuote,
    quoteVerified: question.quoteVerified,
  };
}

export async function listSessionStudySets(
  sessionId: string,
): Promise<StudySetSummaryDto[]> {
  const db = getDb();
  const sets = await db
    .select({
      id: studySets.id,
      title: studySets.title,
      sourceType: studySets.sourceType,
      language: studySets.language,
      createdAt: studySets.createdAt,
    })
    .from(studySets)
    .where(eq(studySets.sessionId, sessionId))
    .orderBy(desc(studySets.createdAt))
    .limit(20);

  if (sets.length === 0) return [];

  const setIds = sets.map((s) => s.id);
  const [conceptRows, roundRows] = await Promise.all([
    db
      .select({
        studySetId: concepts.studySetId,
        masteryScore: concepts.masteryScore,
        masteryStatus: concepts.masteryStatus,
      })
      .from(concepts)
      .where(inArray(concepts.studySetId, setIds)),
    db
      .select({
        id: quizRounds.id,
        studySetId: quizRounds.studySetId,
        roundNumber: quizRounds.roundNumber,
        status: quizRounds.status,
      })
      .from(quizRounds)
      .where(inArray(quizRounds.studySetId, setIds))
      .orderBy(desc(quizRounds.roundNumber)),
  ]);

  const conceptsBySet = new Map<string, typeof conceptRows>();
  for (const row of conceptRows) {
    const list = conceptsBySet.get(row.studySetId) ?? [];
    list.push(row);
    conceptsBySet.set(row.studySetId, list);
  }

  const roundsBySet = new Map<string, typeof roundRows>();
  for (const row of roundRows) {
    const list = roundsBySet.get(row.studySetId) ?? [];
    list.push(row);
    roundsBySet.set(row.studySetId, list);
  }

  return sets.map((set) => {
    const setConcepts = conceptsBySet.get(set.id) ?? [];
    const setRounds = roundsBySet.get(set.id) ?? [];
    const latestRound = setRounds[0];
    const misconceptionCount = setConcepts.filter(
      (c) => c.masteryStatus === "misconception",
    ).length;

    return {
      id: set.id,
      title: set.title,
      sourceType: set.sourceType,
      language: set.language,
      conceptCount: setConcepts.length,
      overallMastery: computeOverallMastery(setConcepts),
      misconceptionCount,
      roundCount: setRounds.length,
      latestRoundId: latestRound?.id ?? null,
      latestRoundStatus: latestRound?.status ?? null,
      createdAt: set.createdAt.toISOString(),
    };
  });
}

export async function getStudySetDetail(
  studySetId: string,
  sessionId: string,
): Promise<StudySetDetailDto | null> {
  const db = getDb();

  const [studySet] = await db
    .select()
    .from(studySets)
    .where(and(eq(studySets.id, studySetId), eq(studySets.sessionId, sessionId)))
    .limit(1);

  if (!studySet) return null;

  const [conceptRows, roundRows] = await Promise.all([
    db
      .select()
      .from(concepts)
      .where(eq(concepts.studySetId, studySet.id))
      .orderBy(asc(concepts.orderIndex)),
    db
      .select()
      .from(quizRounds)
      .where(eq(quizRounds.studySetId, studySet.id))
      .orderBy(asc(quizRounds.roundNumber)),
  ]);

  const roundIds = roundRows.map((r) => r.id);
  const questionRows =
    roundIds.length > 0
      ? await db
          .select()
          .from(questions)
          .where(inArray(questions.roundId, roundIds))
          .orderBy(asc(questions.orderIndex))
      : [];

  const questionIds = questionRows.map((q) => q.id);
  const [attemptRows, hintRows] =
    questionIds.length > 0
      ? await Promise.all([
          db
            .select()
            .from(attempts)
            .where(
              and(
                inArray(attempts.questionId, questionIds),
                eq(attempts.sessionId, sessionId),
              ),
            )
            .orderBy(asc(attempts.createdAt)),
          db
            .select()
            .from(hintLogs)
            .where(
              and(
                inArray(hintLogs.questionId, questionIds),
                eq(hintLogs.sessionId, sessionId),
              ),
            )
            .orderBy(asc(hintLogs.stage), asc(hintLogs.createdAt)),
        ])
      : [[], []];

  const conceptNameById = new Map<string, string>(
    conceptRows.map((c) => [c.id, c.name]),
  );

  const attemptsByQuestion = new Map<string, AttemptDto[]>();
  for (const row of attemptRows) {
    const list = attemptsByQuestion.get(row.questionId) ?? [];
    list.push({
      id: row.id,
      questionId: row.questionId,
      conceptId: row.conceptId,
      selectedIndex: row.selectedIndex,
      confidence: row.confidence,
      isCorrect: row.isCorrect,
      hintsUsed: row.hintsUsed,
      revealed: row.revealed,
      createdAt: row.createdAt.toISOString(),
    });
    attemptsByQuestion.set(row.questionId, list);
  }

  const hintsByQuestion = new Map<string, HintLogDto[]>();
  for (const row of hintRows) {
    const list = hintsByQuestion.get(row.questionId) ?? [];
    list.push({
      id: row.id,
      questionId: row.questionId,
      stage: row.stage === 2 ? 2 : 1,
      selectedWrongIndex: row.selectedWrongIndex,
      hintText: row.hintText,
      createdAt: row.createdAt.toISOString(),
    });
    hintsByQuestion.set(row.questionId, list);
  }

  const questionsByRound = new Map<string, QuestionDto[]>();
  for (const q of questionRows) {
    const list = questionsByRound.get(q.roundId) ?? [];
    list.push(
      buildQuestionDto({
        question: q,
        conceptName: conceptNameById.get(q.conceptId) ?? "Concept",
        questionAttempts: attemptsByQuestion.get(q.id) ?? [],
        questionHints: hintsByQuestion.get(q.id) ?? [],
      }),
    );
    questionsByRound.set(q.roundId, list);
  }

  const conceptDtos: ConceptDto[] = sortConceptsByUrgency(conceptRows).map(
    (c) => ({
      id: c.id,
      name: c.name,
      summary: c.summary,
      orderIndex: c.orderIndex,
      masteryScore: c.masteryScore,
      masteryStatus: c.masteryStatus,
      attemptsCount: c.attemptsCount,
      misconceptionCount: c.misconceptionCount,
      updatedAt: c.updatedAt.toISOString(),
    }),
  );

  const roundDtos: QuizRoundDto[] = roundRows.map((round) => ({
    id: round.id,
    roundNumber: round.roundNumber,
    roundType: round.roundType,
    status: round.status,
    createdAt: round.createdAt.toISOString(),
    completedAt: round.completedAt ? round.completedAt.toISOString() : null,
    questions: questionsByRound.get(round.id) ?? [],
  }));

  return {
    id: studySet.id,
    title: studySet.title,
    sourceType: studySet.sourceType,
    language: studySet.language,
    sourceText: studySet.sourceText,
    sourceMeta: studySet.sourceMeta,
    createdAt: studySet.createdAt.toISOString(),
    overallMastery: computeOverallMastery(conceptDtos),
    statusCounts: summarizeConceptStatuses(conceptDtos),
    concepts: conceptDtos,
    rounds: roundDtos,
  };
}