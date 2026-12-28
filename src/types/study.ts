import type { StudyLanguage } from "@/lib/domain/language";
import type {
  Confidence,
  MasteryStatus,
  MasterySummaryCounts,
} from "@/lib/domain/mastery";
import type { SourceMeta } from "@/db/schema";

export type SourceType = "paste" | "pdf" | "sample";
export type RoundType = "diagnostic" | "retest";
export type RoundStatus = "in_progress" | "completed";

export interface StudySetSummaryDto {
  id: string;
  title: string;
  sourceType: SourceType;
  language: StudyLanguage;
  conceptCount: number;
  overallMastery: number;
  misconceptionCount: number;
  roundCount: number;
  latestRoundId: string | null;
  latestRoundStatus: RoundStatus | null;
  createdAt: string;
}

export interface ConceptDto {
  id: string;
  name: string;
  summary: string;
  orderIndex: number;
  masteryScore: number;
  masteryStatus: MasteryStatus;
  attemptsCount: number;
  misconceptionCount: number;
  updatedAt: string;
}

export interface AttemptDto {
  id: string;
  questionId: string;
  conceptId: string;
  selectedIndex: number;
  confidence: Confidence;
  isCorrect: boolean;
  hintsUsed: number;
  revealed: boolean;
  createdAt: string;
}

export interface HintLogDto {
  id: string;
  questionId: string;
  stage: 1 | 2;
  selectedWrongIndex: number;
  hintText: string;
  createdAt: string;
}

interface QuestionBaseDto {
  id: string;
  roundId: string;
  conceptId: string;
  conceptName: string;
  orderIndex: number;
  prompt: string;
  options: string[];
  attempts: AttemptDto[];
  hints: HintLogDto[];
  hintsUsedCount: number;
  lastWrongIndex: number | null;
}

export interface UnresolvedQuestionDto extends QuestionBaseDto {
  resolved: false;
}

export interface ResolvedQuestionDto extends QuestionBaseDto {
  resolved: true;
  correctIndex: number;
  explanation: string;
  sourceQuote: string;
  quoteVerified: boolean;
}

export type QuestionDto = UnresolvedQuestionDto | ResolvedQuestionDto;

export interface QuizRoundDto {
  id: string;
  roundNumber: number;
  roundType: RoundType;
  status: RoundStatus;
  createdAt: string;
  completedAt: string | null;
  questions: QuestionDto[];
}

export interface StudySetDetailDto {
  id: string;
  title: string;
  sourceType: SourceType;
  language: StudyLanguage;
  sourceText: string;
  sourceMeta: SourceMeta;
  createdAt: string;
  overallMastery: number;
  statusCounts: MasterySummaryCounts;
  concepts: ConceptDto[];
  rounds: QuizRoundDto[];
}

export interface AttemptResponseDto {
  attempt: AttemptDto;
  concept: ConceptDto;
  isMisconception: boolean;
  attemptScore: number;
  roundCompleted: boolean;
  roundId: string;
  resolved: boolean;
  correctIndex?: number;
  explanation?: string;
  sourceQuote?: string;
  quoteVerified?: boolean;
}