"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Loader2,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { CitationBox } from "@/components/CitationBox";
import { SocraticTutorPanel } from "@/components/SocraticTutorPanel";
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
  const [questions, setQuestions] = useState<QuestionDto[]>(
    initialRound.questions,
  );
  const [roundCompleted, setRoundCompleted] = useState(
    initialRound.status === "completed",
  );

  // Start on the first unresolved question when resuming an in-progress round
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

  // Keyboard navigation: 1-4 select options, Enter submits or advances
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

  if (!currentQuestion) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
        <p className="text-sm text-slate-600">
          No questions found in this round.
        </p>
        <Link
          href={`/study/${studySetId}/dashboard`}
          className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-indigo-700 hover:underline"
        >
          Go to dashboard
        </Link>
      </div>
    );
  }

  const progressPercent =
    totalCount > 0 ? Math.round((resolvedCount / totalCount) * 100) : 0;

  const roundLabel =
    initialRound.roundType === "diagnostic"
      ? `Diagnostic Round ${initialRound.roundNumber}`
      : `Weak-Spot Retest #${initialRound.roundNumber}`;

  return (
    <div className="space-y-5">
      {/* Top context & progress bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/"
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-800"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Home
            </Link>
            <span className="text-slate-300">/</span>
            <span
              className={cn(
                "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium",
                initialRound.roundType === "retest"
                  ? "border-amber-200 bg-amber-50 text-amber-800"
                  : "border-indigo-200 bg-indigo-50 text-indigo-800",
              )}
              data-testid="round-badge"
            >
              {roundLabel}
            </span>
          </div>
          <h1 className="mt-1 truncate text-lg font-semibold tracking-tight text-slate-900">
            {studySetTitle}
          </h1>
        </div>

        <Link
          href={`/study/${studySetId}/dashboard`}
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 shadow-xs transition hover:bg-slate-50"
        >
          <BarChart3 className="h-3.5 w-3.5" />
          Mastery Dashboard
        </Link>
      </div>

      {/* Progress strip + question stepper */}
      <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-xs">
        <div className="flex items-center justify-between gap-3 text-xs">
          <span
            className="font-medium text-slate-700"
            data-testid="question-progress-label"
          >
            Question {currentIndex + 1} of {totalCount}
          </span>
          <span className="font-mono tabular-nums text-slate-500">
            {resolvedCount}/{totalCount} resolved ({progressPercent}%)
          </span>
        </div>
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-indigo-600 transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
        <div className="mt-2.5 flex flex-wrap gap-1.5">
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
                  "flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border font-mono text-xs font-medium transition",
                  active
                    ? "border-indigo-700 bg-indigo-700 text-white"
                    : solvedClean
                      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                      : revealed
                        ? "border-amber-200 bg-amber-50 text-amber-800"
                        : hasWrong
                          ? "border-rose-200 bg-rose-50 text-rose-800"
                          : "border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300",
                )}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Question Card */}
      <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-7">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span
            className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-700"
            data-testid="active-concept-pill"
          >
            {currentQuestion.conceptName}
          </span>
          <span className="hidden text-[11px] text-slate-400 sm:inline">
            Shortcuts: 1–4 select · Enter submit/next
          </span>
        </div>

        <h2
          className="text-lg leading-7 font-semibold text-slate-900 sm:text-xl sm:leading-8"
          data-testid="question-prompt"
        >
          {currentQuestion.prompt}
        </h2>

        <div className="mt-5 space-y-2.5" role="radiogroup" aria-label="Answer choices">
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
                disabled={currentQuestion.resolved || wasTriedWrong || isSubmitting}
                data-testid={`option-${idx}`}
                onClick={() => setSelectedIndex(idx)}
                className={cn(
                  "flex w-full cursor-pointer items-start gap-3 rounded-xl border p-3.5 text-left transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:cursor-default",
                  isCorrectOption
                    ? "border-emerald-400 bg-emerald-50/70 text-emerald-950"
                    : isUserWrongFinal
                      ? "border-rose-200 bg-rose-50/60 text-slate-500"
                      : isSelected
                        ? "border-indigo-600 bg-indigo-50/60 text-slate-900 ring-1 ring-indigo-600/20"
                        : "border-slate-200 bg-white text-slate-800 hover:border-slate-300 hover:bg-slate-50/70",
                )}
              >
                <span
                  className={cn(
                    "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border font-mono text-xs font-semibold",
                    isCorrectOption
                      ? "border-emerald-500 bg-emerald-600 text-white"
                      : isUserWrongFinal
                        ? "border-rose-300 bg-rose-100 text-rose-700"
                        : isSelected
                          ? "border-indigo-700 bg-indigo-700 text-white"
                          : "border-slate-300 bg-slate-50 text-slate-600",
                  )}
                >
                  {letter}
                </span>
                <span className="flex-1 text-sm leading-6">{option}</span>
                {isCorrectOption ? (
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                ) : isUserWrongFinal ? (
                  <span className="mt-0.5 inline-flex shrink-0 items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-medium text-rose-700">
                    <XCircle className="h-3 w-3" />
                    Tried
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>

        {/* Confidence Self-Check & Submit */}
        {!currentQuestion.resolved && (
          <div className="mt-6 flex flex-col gap-4 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="mb-1.5 text-xs font-medium text-slate-600">
                Confidence self-check{" "}
                <span className="font-normal text-slate-400">
                  (required)
                </span>
              </p>
              <div
                className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1"
                role="group"
                aria-label="Confidence self-check"
              >
                <button
                  type="button"
                  data-testid="confidence-sure"
                  onClick={() => setConfidence("sure")}
                  className={cn(
                    "cursor-pointer rounded-md px-3.5 py-1.5 text-xs font-medium transition",
                    confidence === "sure"
                      ? "bg-white text-indigo-800 shadow-xs ring-1 ring-slate-200"
                      : "text-slate-600 hover:text-slate-900",
                  )}
                >
                  Sure
                </button>
                <button
                  type="button"
                  data-testid="confidence-unsure"
                  onClick={() => setConfidence("unsure")}
                  className={cn(
                    "cursor-pointer rounded-md px-3.5 py-1.5 text-xs font-medium transition",
                    confidence === "unsure"
                      ? "bg-white text-amber-800 shadow-xs ring-1 ring-slate-200"
                      : "text-slate-600 hover:text-slate-900",
                  )}
                >
                  Unsure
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
              className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-indigo-700 px-5 py-2.5 text-sm font-medium text-white shadow-xs transition hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : null}
              Submit Answer
            </button>
          </div>
        )}

        {error ? (
          <p
            role="alert"
            className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800"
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

        {/* Resolved explanation + grounded source citation */}
        {currentQuestion.resolved && (
          <div
            className="mt-6 space-y-4 border-t border-slate-100 pt-5"
            data-testid="resolved-feedback"
          >
            <div
              className={cn(
                "flex items-start gap-2.5 rounded-xl border p-4",
                latestAttempt?.isCorrect
                  ? "border-emerald-200 bg-emerald-50/70"
                  : "border-amber-200 bg-amber-50/70",
              )}
            >
              {latestAttempt?.isCorrect ? (
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
              ) : (
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
              )}
              <div>
                <p
                  className={cn(
                    "text-sm font-semibold",
                    latestAttempt?.isCorrect
                      ? "text-emerald-950"
                      : "text-amber-950",
                  )}
                >
                  {latestAttempt?.isCorrect
                    ? currentQuestion.hintsUsedCount > 0
                      ? `Correct after ${currentQuestion.hintsUsedCount} hint${currentQuestion.hintsUsedCount === 1 ? "" : "s"}`
                      : "Correct!"
                    : `Answer revealed: Option ${OPTION_LETTERS[currentQuestion.correctIndex]}`}
                </p>
                <p className="mt-1 text-sm leading-6 text-slate-700">
                  {currentQuestion.explanation}
                </p>
              </div>
            </div>

            <CitationBox
              sourceQuote={currentQuestion.sourceQuote}
              quoteVerified={currentQuestion.quoteVerified}
            />

            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleAdvance}
                data-testid="btn-next-question"
                className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-indigo-700 px-5 py-2.5 text-sm font-medium text-white shadow-xs transition hover:bg-indigo-800"
              >
                {allResolved || roundCompleted
                  ? "View Mastery Dashboard"
                  : "Next Question"}
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </article>
    </div>
  );
}
