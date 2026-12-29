"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import { CitationBox } from "@/components/CitationBox";
import { useLocale } from "@/components/LocaleProvider";
import { SocraticTutorPanel } from "@/components/SocraticTutorPanel";
import { WorkspaceShell } from "@/components/WorkspaceShell";
import type { Confidence } from "@/lib/domain/mastery";
import { cn } from "@/lib/utils";
import type {
  AttemptResponseDto,
  HintLogDto,
  QuestionDto,
  QuizRoundDto,
} from "@/types/study";

interface QuizRunnerProps {
  studySetId: string;
  studySetTitle: string;
  initialRound: QuizRoundDto;
}

const OPTION_LETTERS = ["A", "B", "C", "D"] as const;

export function QuizRunner({
  studySetId,
  studySetTitle,
  initialRound,
}: QuizRunnerProps) {
  const router = useRouter();
  const { t } = useLocale();
  const [questions, setQuestions] = useState<QuestionDto[]>(
    initialRound.questions,
  );
  const [roundCompleted, setRoundCompleted] = useState(
    initialRound.status === "completed",
  );

  const [currentIndex, setCurrentIndex] = useState(() => {
    const firstOpen = initialRound.questions.findIndex((q) => !q.resolved);
    return firstOpen >= 0 ? firstOpen : 0;
  });

  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [confidence, setConfidence] = useState<Confidence | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRevealing, setIsRevealing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const currentQuestion = questions[currentIndex];
  const resolvedCount = questions.filter((q) => q.resolved).length;
  const totalCount = questions.length;
  const isLastQuestion = currentIndex === totalCount - 1;
  const allResolved = totalCount > 0 && resolvedCount === totalCount;

  const wrongIndicesForCurrent = useMemo(
    () =>
      new Set<number>(
        currentQuestion
          ? currentQuestion.attempts
              .filter((a) => !a.isCorrect && !a.revealed && a.selectedIndex >= 0)
              .map((a) => a.selectedIndex)
          : [],
      ),
    [currentQuestion],
  );

  const latestAttempt =
    currentQuestion && currentQuestion.attempts.length > 0
      ? currentQuestion.attempts[currentQuestion.attempts.length - 1]
      : null;

  const latestWrongAttempt = currentQuestion
    ? [...currentQuestion.attempts]
        .reverse()
        .find((a) => !a.isCorrect && !a.revealed && a.selectedIndex >= 0)
    : undefined;

  const goToQuestion = useCallback(
    (nextIndex: number) => {
      if (nextIndex < 0 || nextIndex >= questions.length) return;
      setCurrentIndex(nextIndex);
      setSelectedIndex(null);
      setConfidence(null);
      setError(null);
    },
    [questions.length],
  );

  const handleSubmit = useCallback(async () => {
    if (
      !currentQuestion ||
      currentQuestion.resolved ||
      selectedIndex === null ||
      confidence === null ||
      isSubmitting ||
      isRevealing
    ) {
      return;
    }

    setError(null);
    setIsSubmitting(true);

    try {
      const response = await fetch(
        `/api/questions/${currentQuestion.id}/attempt`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            revealed: false,
            selectedIndex,
            confidence,
            hintsUsed: currentQuestion.hintsUsedCount,
          }),
        },
      );

      const payload = (await response.json()) as AttemptResponseDto & {
        error?: string;
      };

      if (!response.ok || !payload.attempt) {
        setError(payload.error ?? "Failed to submit answer. Please retry.");
        return;
      }

      setQuestions((prev) =>
        prev.map((q) => {
          if (q.id !== currentQuestion.id) return q;
          const updatedAttempts = [...q.attempts, payload.attempt];
          if (
            payload.resolved &&
            typeof payload.correctIndex === "number" &&
            typeof payload.explanation === "string" &&
            typeof payload.sourceQuote === "string"
          ) {
            return {
              ...q,
              attempts: updatedAttempts,
              resolved: true,
              correctIndex: payload.correctIndex,
              explanation: payload.explanation,
              sourceQuote: payload.sourceQuote,
              quoteVerified: Boolean(payload.quoteVerified),
            };
          }
          return {
            ...q,
            resolved: false,
            attempts: updatedAttempts,
            lastWrongIndex: payload.attempt.selectedIndex,
          };
        }),
      );

      if (payload.roundCompleted) {
        setRoundCompleted(true);
      }

      if (!payload.resolved) {
        setSelectedIndex(null);
      }
    } catch {
      setError("Network error while submitting answer. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }, [confidence, currentQuestion, isRevealing, isSubmitting, selectedIndex]);

  const handleReveal = useCallback(async () => {
    if (
      !currentQuestion ||
      currentQuestion.resolved ||
      isSubmitting ||
      isRevealing
    ) {
      return;
    }

    setError(null);
    setIsRevealing(true);

    try {
      const response = await fetch(
        `/api/questions/${currentQuestion.id}/attempt`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            revealed: true,
            selectedIndex: -1,
            confidence: latestWrongAttempt?.confidence ?? "unsure",
            hintsUsed: currentQuestion.hintsUsedCount,
          }),
        },
      );

      const payload = (await response.json()) as AttemptResponseDto & {
        error?: string;
      };

      if (!response.ok || !payload.attempt) {
        setError(payload.error ?? "Unable to reveal answer right now.");
        return;
      }

      setQuestions((prev) =>
        prev.map((q) => {
          if (q.id !== currentQuestion.id) return q;
          const updatedAttempts = [...q.attempts, payload.attempt];
          if (
            typeof payload.correctIndex === "number" &&
            typeof payload.explanation === "string" &&
            typeof payload.sourceQuote === "string"
          ) {
            return {
              ...q,
              attempts: updatedAttempts,
              resolved: true,
              correctIndex: payload.correctIndex,
              explanation: payload.explanation,
              sourceQuote: payload.sourceQuote,
              quoteVerified: Boolean(payload.quoteVerified),
            };
          }
          return q;
        }),
      );

      if (payload.roundCompleted) {
        setRoundCompleted(true);
      }
    } catch {
      setError("Network error while revealing answer. Please retry.");
    } finally {
      setIsRevealing(false);
    }
  }, [currentQuestion, isRevealing, isSubmitting, latestWrongAttempt]);

  const handleHintCompleted = useCallback((hint: HintLogDto) => {
    setQuestions((prev) =>
      prev.map((q) => {
        if (q.id !== hint.questionId) return q;
        const alreadyHasStage = q.hints.some((h) => h.stage === hint.stage);
        const updatedHints = alreadyHasStage ? q.hints : [...q.hints, hint];
        const distinctStages = new Set(updatedHints.map((h) => h.stage)).size;
        return {
          ...q,
          hints: updatedHints,
          hintsUsedCount: Math.min(2, distinctStages),
        };
      }),
    );
  }, []);

  const handleAdvance = useCallback(() => {
    if (allResolved || roundCompleted) {
      router.push(`/study/${studySetId}/dashboard`);
      return;
    }
    const nextUnresolved = questions.findIndex(
      (q, idx) => idx > currentIndex && !q.resolved,
    );
    if (nextUnresolved >= 0) {
      goToQuestion(nextUnresolved);
      return;
    }
    if (!isLastQuestion) {
      goToQuestion(currentIndex + 1);
      return;
    }
    const wrapUnresolved = questions.findIndex((q) => !q.resolved);
    if (wrapUnresolved >= 0) {
      goToQuestion(wrapUnresolved);
    } else {
      router.push(`/study/${studySetId}/dashboard`);
    }
  }, [
    allResolved,
    currentIndex,
    goToQuestion,
    isLastQuestion,
    questions,
    roundCompleted,
    router,
    studySetId,
  ]);

  // Keyboard shortcuts: 1-4 select options instantly, Enter submits or advances
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select") return;

      if (!currentQuestion) return;

      if (
        !currentQuestion.resolved &&
        ["1", "2", "3", "4"].includes(event.key)
      ) {
        const optionIdx = Number(event.key) - 1;
        if (!wrongIndicesForCurrent.has(optionIdx)) {
          setSelectedIndex(optionIdx);
        }
        return;
      }

      if (event.key === "Enter" && tag !== "button" && tag !== "a") {
        if (currentQuestion.resolved) {
          event.preventDefault();
          handleAdvance();
        } else if (selectedIndex !== null && confidence !== null) {
          event.preventDefault();
          void handleSubmit();
        }
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    confidence,
    currentQuestion,
    handleAdvance,
    handleSubmit,
    selectedIndex,
    wrongIndicesForCurrent,
  ]);

  const progressPercent =
    totalCount > 0 ? Math.round((resolvedCount / totalCount) * 100) : 0;

  const roundLabel =
    initialRound.roundType === "diagnostic"
      ? t.quiz.diagnosticRound(initialRound.roundNumber)
      : t.quiz.retestRound(initialRound.roundNumber);

  const topBarCenter = (
    <span
      className="font-mono text-sm font-medium tabular-nums text-[#4b5563]"
      data-testid="question-progress-label"
    >
      {t.quiz.questionOf(currentIndex + 1, totalCount)}
    </span>
  );

  const topBarRight = (
    <>
      <span
        className="font-mono text-xs font-medium text-[#6b7280]"
        data-testid="round-badge"
      >
        {roundLabel}
      </span>
      <Link
        href={`/study/${studySetId}/dashboard`}
        className="hidden rounded-full border border-[#e5dfd5] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#111113] transition-colors hover:border-[#111113] sm:inline-flex"
      >
        {t.workspace.mastery}
      </Link>
    </>
  );

  if (!currentQuestion) {
    return (
      <WorkspaceShell
        studySetId={studySetId}
        studySetTitle={studySetTitle}
        activeSection="quiz"
        rightSlot={topBarRight}
      >
        <div className="mx-auto max-w-xl px-4 py-16 text-center">
          <p className="text-base text-[#4b5563]">{t.quiz.noQuestions}</p>
          <Link
            href={`/study/${studySetId}/dashboard`}
            className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#111113] hover:text-[#ff5a1f]"
          >
            {t.quiz.goToDashboard}
          </Link>
        </div>
      </WorkspaceShell>
    );
  }

  return (
    <WorkspaceShell
      studySetId={studySetId}
      studySetTitle={studySetTitle}
      activeSection="quiz"
      centerSlot={topBarCenter}
      rightSlot={topBarRight}
      progressPercent={progressPercent}
    >
      <div className="mx-auto max-w-[840px] px-4 pt-9 pb-24 sm:px-8 sm:pt-14">
        {/* Compact Question Stepper Strip */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {questions.map((q, idx) => {
              const active = idx === currentIndex;
              const solvedClean =
                q.resolved && q.attempts.some((a) => a.isCorrect);
              const revealed = q.resolved && !solvedClean;
              const hasWrong =
                !q.resolved &&
                q.attempts.some((a) => !a.isCorrect && !a.revealed);
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => goToQuestion(idx)}
                  aria-label={`Jump to question ${idx + 1}`}
                  className={cn(
                    "flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border font-mono text-xs font-semibold",
                    active
                      ? "border-[#111113] bg-[#111113] text-white"
                      : solvedClean
                        ? "border-[#bbf7d0] bg-[#f2fbf7] text-[#0e9f6e]"
                        : revealed
                          ? "border-[#fde68a] bg-[#fffbeb] text-[#b45309]"
                          : hasWrong
                            ? "border-[#fecdd3] bg-[#fff5f5] text-[#b91c1c]"
                            : "border-[#e5dfd5] bg-white text-[#6b7280] hover:border-[#111113] hover:text-[#111113]",
                  )}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          <span className="font-mono text-xs text-[#6b7280] md:hidden">
            {currentIndex + 1}/{totalCount}
          </span>
        </div>

        {/* Distraction-Free Question Header (Plain Mono Kicker — ZERO pastel pill) */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span
            className="font-mono text-xs font-semibold tracking-[0.09em] text-[#57534e] uppercase"
            data-testid="active-concept-pill"
          >
            {currentQuestion.conceptName}
          </span>
          <span className="hidden font-mono text-xs text-[#9ca3af] sm:inline">
            {t.quiz.shortcutsHint}
          </span>
        </div>

        <h1
          className="font-display mt-3.5 text-2xl leading-[1.28] font-bold tracking-tight text-[#111113] sm:text-[30px]"
          data-testid="question-prompt"
        >
          {currentQuestion.prompt}
        </h1>

        {/* 4 Clean Answer Rows (Pelajarin.ai Ergonomics, instant keyboard feedback) */}
        <div
          className="mt-8 space-y-3"
          role="radiogroup"
          aria-label="Answer choices"
        >
          {currentQuestion.options.map((option, idx) => {
            const letter = OPTION_LETTERS[idx] ?? String(idx + 1);
            const isSelected = selectedIndex === idx;
            const wasTriedWrong = wrongIndicesForCurrent.has(idx);
            const isCorrectOption =
              currentQuestion.resolved && currentQuestion.correctIndex === idx;
            const isUserWrongFinal =
              !currentQuestion.resolved && wasTriedWrong;

            return (
              <button
                key={`${currentQuestion.id}-opt-${idx}`}
                type="button"
                role="radio"
                aria-checked={isSelected}
                disabled={
                  currentQuestion.resolved || wasTriedWrong || isSubmitting
                }
                data-testid={`option-${idx}`}
                onClick={() => setSelectedIndex(idx)}
                className={cn(
                  "flex w-full cursor-pointer items-start gap-4 rounded-xl border px-5 py-4 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111113] disabled:cursor-default",
                  isCorrectOption
                    ? "border-[#0e9f6e] bg-[#f2fbf7] text-[#064e3b]"
                    : isUserWrongFinal
                      ? "border-[#fecdd3] bg-[#fff7f7] text-[#6b7280]"
                      : isSelected
                        ? "border-[1.5px] border-[#111113] bg-[#faf7f2] text-[#111113]"
                        : "border-[#e5dfd5] bg-white text-[#111113] hover:border-[#b8b0a3]",
                )}
              >
                <span
                  className={cn(
                    "mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md border font-mono text-xs font-semibold",
                    isCorrectOption
                      ? "border-[#0e9f6e] bg-[#0e9f6e] text-white"
                      : isUserWrongFinal
                        ? "border-[#fecdd3] bg-white text-[#b91c1c]"
                        : isSelected
                          ? "border-[#111113] bg-[#111113] text-white"
                          : "border-[#e5dfd5] bg-[#fcfaf7] text-[#57534e]",
                  )}
                >
                  {letter}
                </span>
                <span className="flex-1 text-base leading-7">{option}</span>
                {isCorrectOption ? (
                  <CheckCircle2 className="mt-1 h-5 w-5 shrink-0 text-[#0e9f6e]" />
                ) : isUserWrongFinal ? (
                  <span className="mt-1.5 shrink-0 font-mono text-xs font-medium text-[#b91c1c]">
                    {t.quiz.tried}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>

        {/* Minimalist Confidence Self-Check + Ink Pill Submit */}
        {!currentQuestion.resolved && (
          <div className="mt-8 flex flex-col gap-4 border-t border-[#eae6df] pt-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3.5">
              <span className="font-mono text-xs font-medium tracking-wider text-[#6b7280] uppercase">
                {t.quiz.confidenceLabel}
              </span>
              <div
                className="inline-flex rounded-full border border-[#e5dfd5] bg-[#f3eee5] p-1"
                role="group"
                aria-label="Confidence self-check"
              >
                <button
                  type="button"
                  data-testid="confidence-sure"
                  onClick={() => setConfidence("sure")}
                  className={cn(
                    "cursor-pointer rounded-full px-4 py-1.5 text-sm font-semibold",
                    confidence === "sure"
                      ? "bg-white text-[#111113] ring-1 ring-[#111113]"
                      : "text-[#57534e] hover:text-[#111113]",
                  )}
                >
                  {t.quiz.sure}
                </button>
                <button
                  type="button"
                  data-testid="confidence-unsure"
                  onClick={() => setConfidence("unsure")}
                  className={cn(
                    "cursor-pointer rounded-full px-4 py-1.5 text-sm font-semibold",
                    confidence === "unsure"
                      ? "bg-white text-[#111113] ring-1 ring-[#111113]"
                      : "text-[#57534e] hover:text-[#111113]",
                  )}
                >
                  {t.quiz.unsure}
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => void handleSubmit()}
              disabled={
                selectedIndex === null || confidence === null || isSubmitting
              }
              data-testid="btn-submit-answer"
              className="btn-press inline-flex h-12 cursor-pointer items-center justify-center gap-2 rounded-full bg-[#111113] px-7 text-sm font-semibold text-white hover:bg-[#232327] disabled:cursor-not-allowed disabled:opacity-40"
            >
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : null}
              <span>{t.quiz.submitAnswer}</span>
              <span className="font-mono text-xs text-white/70">↵</span>
            </button>
          </div>
        )}

        {error ? (
          <p
            role="alert"
            className="mt-5 rounded-xl border border-[#fecdd3] bg-[#fff5f5] px-4 py-3 text-sm text-[#b91c1c]"
          >
            {error}
          </p>
        ) : null}

        {/* Progressive Socratic Tutor on wrong attempt (unresolved) */}
        {!currentQuestion.resolved && latestWrongAttempt ? (
          <SocraticTutorPanel
            questionId={currentQuestion.id}
            wrongOptionIndex={latestWrongAttempt.selectedIndex}
            existingHints={currentQuestion.hints}
            isMisconceptionFeedback={latestWrongAttempt.confidence === "sure"}
            onHintCompleted={handleHintCompleted}
            onRevealAnswer={() => void handleReveal()}
            isRevealing={isRevealing}
          />
        ) : null}

        {/* Resolved feedback + grounded source citation */}
        {currentQuestion.resolved && (
          <div
            className="mt-8 space-y-5 border-t border-[#eae6df] pt-6"
            data-testid="resolved-feedback"
          >
            <div
              className={cn(
                "flex items-start gap-3.5 rounded-xl border p-5",
                latestAttempt?.isCorrect
                  ? "border-[#bbf7d0] bg-[#f2fbf7]"
                  : "border-[#fde68a] bg-[#fffbeb]",
              )}
            >
              {latestAttempt?.isCorrect ? (
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#0e9f6e]" />
              ) : (
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#b45309]" />
              )}
              <div>
                <p
                  className={cn(
                    "text-base font-semibold",
                    latestAttempt?.isCorrect
                      ? "text-[#065f46]"
                      : "text-[#92400e]",
                  )}
                >
                  {latestAttempt?.isCorrect
                    ? currentQuestion.hintsUsedCount > 0
                      ? t.quiz.correctAfterHints(currentQuestion.hintsUsedCount)
                      : t.quiz.correct
                    : t.quiz.answerRevealed(
                        OPTION_LETTERS[currentQuestion.correctIndex] ?? "A",
                      )}
                </p>
                <p className="mt-1.5 text-[15px] leading-7 text-[#27272a]">
                  {currentQuestion.explanation}
                </p>
              </div>
            </div>

            <CitationBox
              sourceQuote={currentQuestion.sourceQuote}
              quoteVerified={currentQuestion.quoteVerified}
            />

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={handleAdvance}
                data-testid="btn-next-question"
                className="btn-press inline-flex h-12 cursor-pointer items-center gap-2 rounded-full bg-[#111113] px-7 text-sm font-semibold text-white hover:bg-[#232327]"
              >
                <span>
                  {allResolved || roundCompleted
                    ? t.quiz.viewDashboard
                    : t.quiz.nextQuestion}
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </WorkspaceShell>
  );
}
