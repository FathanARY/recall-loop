"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileText,
  Loader2,
  RotateCw,
} from "lucide-react";
import { getMasteryBarClass, MasteryBadge } from "@/components/MasteryBadge";
import { cn } from "@/lib/utils";
import type { StudySetDetailDto } from "@/types/study";

interface DashboardViewProps {
  studySet: StudySetDetailDto;
}

interface TextSegment {
  text: string;
  highlighted: boolean;
}

/**
 * Splits study notes into plain and highlighted segments using verified quotes
 * from resolved questions only — completely free of dangerouslySetInnerHTML.
 */
function buildHighlightedSegments(
  sourceText: string,
  quotes: readonly string[],
): TextSegment[] {
  const uniqueQuotes = [...new Set(quotes.filter((q) => q.trim().length >= 15))];
  if (uniqueQuotes.length === 0) {
    return [{ text: sourceText, highlighted: false }];
  }

  const lowerSource = sourceText.toLowerCase();
  const ranges: Array<{ start: number; end: number }> = [];

  for (const quote of uniqueQuotes) {
    const idx = lowerSource.indexOf(quote.toLowerCase());
    if (idx >= 0) {
      ranges.push({ start: idx, end: idx + quote.length });
    }
  }

  if (ranges.length === 0) {
    return [{ text: sourceText, highlighted: false }];
  }

  ranges.sort((a, b) => a.start - b.start);
  const merged: Array<{ start: number; end: number }> = [];
  for (const range of ranges) {
    const prev = merged[merged.length - 1];
    if (prev && range.start <= prev.end) {
      prev.end = Math.max(prev.end, range.end);
    } else {
      merged.push({ ...range });
    }
  }

  const segments: TextSegment[] = [];
  let cursor = 0;
  for (const range of merged) {
    if (range.start > cursor) {
      segments.push({
        text: sourceText.slice(cursor, range.start),
        highlighted: false,
      });
    }
    segments.push({
      text: sourceText.slice(range.start, range.end),
      highlighted: true,
    });
    cursor = range.end;
  }
  if (cursor < sourceText.length) {
    segments.push({
      text: sourceText.slice(cursor),
      highlighted: false,
    });
  }
  return segments;
}

export function DashboardView({ studySet }: DashboardViewProps) {
  const router = useRouter();
  const [isGeneratingRetest, setIsGeneratingRetest] = useState(false);
  const [retestError, setRetestError] = useState<string | null>(null);
  const [notesOpen, setNotesOpen] = useState(false);

  const nonMasteredCount = studySet.concepts.filter(
    (c) => c.masteryStatus !== "mastered",
  ).length;
  const allMastered =
    studySet.concepts.length > 0 && nonMasteredCount === 0;

  const verifiedResolvedQuotes = useMemo(() => {
    const list: string[] = [];
    for (const round of studySet.rounds) {
      for (const question of round.questions) {
        if (question.resolved && question.quoteVerified) {
          list.push(question.sourceQuote);
        }
      }
    }
    return list;
  }, [studySet.rounds]);

  const noteSegments = useMemo(
    () => buildHighlightedSegments(studySet.sourceText, verifiedResolvedQuotes),
    [studySet.sourceText, verifiedResolvedQuotes],
  );

  async function handleRetestWeakConcepts() {
    if (isGeneratingRetest || allMastered) return;
    setRetestError(null);
    setIsGeneratingRetest(true);

    try {
      const response = await fetch(`/api/study-sets/${studySet.id}/retest`, {
        method: "POST",
      });
      const payload = (await response.json()) as {
        roundId?: string;
        error?: string;
      };
      if (!response.ok || !payload.roundId) {
        setRetestError(
          payload.error ?? "Unable to generate targeted retest right now.",
        );
        setIsGeneratingRetest(false);
        return;
      }
      router.push(`/study/${studySet.id}?round=${payload.roundId}`);
    } catch {
      setRetestError("Network error while creating retest round.");
      setIsGeneratingRetest(false);
    }
  }

  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const dashOffset =
    circumference - (studySet.overallMastery / 100) * circumference;

  const ringStroke =
    studySet.overallMastery >= 80
      ? "stroke-emerald-600"
      : studySet.overallMastery >= 50
        ? "stroke-amber-500"
        : "stroke-rose-600";

  return (
    <div className="space-y-8">
      {/* Header & breadcrumbs */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <Link
            href="/"
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-800"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            All study sets
          </Link>
          <h1 className="mt-1.5 text-2xl font-semibold tracking-tight text-slate-900">
            {studySet.title}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Concept Mastery Dashboard · {studySet.concepts.length} concepts ·{" "}
            {studySet.rounds.length}{" "}
            {studySet.rounds.length === 1 ? "round" : "rounds"}
          </p>
        </div>

        <Link
          href={`/study/${studySet.id}`}
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 shadow-xs transition hover:bg-slate-50"
        >
          Return to Quiz
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* Overall Readiness Card + Primary Retest Action */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-5">
            <div className="relative flex h-24 w-24 shrink-0 items-center justify-center">
              <svg className="h-24 w-24 -rotate-90" viewBox="0 0 96 96">
                <circle
                  cx="48"
                  cy="48"
                  r={radius}
                  fill="none"
                  stroke="#e2e8f0"
                  strokeWidth="8"
                />
                <circle
                  cx="48"
                  cy="48"
                  r={radius}
                  fill="none"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                  className={cn("transition-all duration-500", ringStroke)}
                />
              </svg>
              <span
                className="absolute font-mono text-xl font-semibold tabular-nums text-slate-900"
                data-testid="overall-mastery-score"
              >
                {studySet.overallMastery}%
              </span>
            </div>

            <div>
              <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                Overall Readiness
              </p>
              <div className="mt-2.5 grid grid-cols-2 gap-x-5 gap-y-2 text-xs sm:grid-cols-4">
                <div>
                  <span className="font-mono text-base font-semibold tabular-nums text-emerald-700">
                    {studySet.statusCounts.mastered}
                  </span>
                  <p className="text-slate-500">Mastered</p>
                </div>
                <div>
                  <span className="font-mono text-base font-semibold tabular-nums text-amber-600">
                    {studySet.statusCounts.developing}
                  </span>
                  <p className="text-slate-500">Developing</p>
                </div>
                <div>
                  <span className="font-mono text-base font-semibold tabular-nums text-rose-600">
                    {studySet.statusCounts.weak}
                  </span>
                  <p className="text-slate-500">Weak</p>
                </div>
                <div>
                  <span className="font-mono text-base font-semibold tabular-nums text-rose-800">
                    {studySet.statusCounts.misconception}
                  </span>
                  <p className="text-slate-500">Misconceptions</p>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col items-stretch gap-2 md:items-end">
            {allMastered ? (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
                <div className="flex items-center gap-2 font-semibold">
                  <Award className="h-4 w-4 text-emerald-700" />
                  All concepts mastered!
                </div>
                <p className="mt-0.5 text-xs text-emerald-800">
                  Every concept reached &ge;80% mastery with a clean correct
                  recall.
                </p>
                <Link
                  href={`/study/${studySet.id}?round=${studySet.rounds[0]?.id ?? ""}`}
                  className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-emerald-800 underline underline-offset-2"
                >
                  Practice Round 1 Again
                </Link>
              </div>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => void handleRetestWeakConcepts()}
                  disabled={isGeneratingRetest}
                  data-testid="btn-retest-weak"
                  className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-indigo-700 px-5 py-2.5 text-sm font-medium text-white shadow-xs transition hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isGeneratingRetest ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Generating targeted round...
                    </>
                  ) : (
                    <>
                      <RotateCw className="h-4 w-4" />
                      Retest Weak Concepts ({nonMasteredCount})
                    </>
                  )}
                </button>
                <p className="text-xs text-slate-500">
                  Targets misconceptions &amp; weak concepts with fresh stems.
                </p>
              </>
            )}

            {retestError ? (
              <p
                role="alert"
                className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800"
              >
                {retestError}
              </p>
            ) : null}
          </div>
        </div>
      </section>

      {/* Concept Mastery Breakdown */}
      <section>
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold tracking-tight text-slate-900">
            Concept Breakdown
          </h2>
          <span className="text-xs text-slate-500">
            Ordered by urgency (misconceptions first)
          </span>
        </div>

        <div className="grid gap-3.5 sm:grid-cols-2">
          {studySet.concepts.map((concept) => (
            <div
              key={concept.id}
              data-testid={`concept-card-${concept.masteryStatus}`}
              className={cn(
                "rounded-xl border bg-white p-4 shadow-xs transition",
                concept.masteryStatus === "misconception"
                  ? "border-rose-300 ring-1 ring-rose-100"
                  : "border-slate-200",
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-sm font-semibold text-slate-900">
                  {concept.name}
                </h3>
                <MasteryBadge status={concept.masteryStatus} />
              </div>
              <p className="mt-1.5 text-xs leading-5 text-slate-600">
                {concept.summary}
              </p>

              <div className="mt-3.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono font-semibold tabular-nums text-slate-800">
                    {concept.masteryScore}% mastery
                  </span>
                  <span className="text-slate-500">
                    {concept.attemptsCount}{" "}
                    {concept.attemptsCount === 1 ? "attempt" : "attempts"}
                  </span>
                </div>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all duration-300",
                      getMasteryBarClass(concept.masteryStatus),
                    )}
                    style={{ width: `${concept.masteryScore}%` }}
                  />
                </div>
              </div>

              {concept.misconceptionCount > 0 && (
                <div className="mt-3 inline-flex items-center gap-1.5 rounded-md bg-rose-50 px-2.5 py-1 text-[11px] font-medium text-rose-800">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  {concept.misconceptionCount} high-confidence misconception
                  {concept.misconceptionCount === 1 ? "" : "s"}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Round History */}
      <section>
        <h2 className="mb-3 text-base font-semibold tracking-tight text-slate-900">
          Round History
        </h2>
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          <ul className="divide-y divide-slate-100">
            {studySet.rounds.map((round) => {
              const resolved = round.questions.filter((q) => q.resolved).length;
              const solvedCorrect = round.questions.filter((q) =>
                q.attempts.some((a) => a.isCorrect),
              ).length;
              return (
                <li
                  key={round.id}
                  className="flex flex-col gap-2 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-slate-900">
                        {round.roundType === "diagnostic"
                          ? `Diagnostic Round ${round.roundNumber}`
                          : `Weak-Spot Retest #${round.roundNumber}`}
                      </span>
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium",
                          round.status === "completed"
                            ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                            : "border-indigo-200 bg-indigo-50 text-indigo-800",
                        )}
                      >
                        {round.status === "completed" ? (
                          <CheckCircle2 className="h-3 w-3" />
                        ) : null}
                        {round.status === "completed"
                          ? "Completed"
                          : "In progress"}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {resolved}/{round.questions.length} resolved ·{" "}
                      {solvedCorrect} solved correctly
                    </p>
                  </div>
                  <Link
                    href={`/study/${studySet.id}?round=${round.id}`}
                    className="inline-flex items-center gap-1 text-xs font-medium text-indigo-700 hover:text-indigo-900"
                  >
                    {round.status === "completed" ? "Review round" : "Continue"}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* Collapsible Original Notes Drawer */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <button
          type="button"
          onClick={() => setNotesOpen((prev) => !prev)}
          aria-expanded={notesOpen}
          className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3.5 text-left transition hover:bg-slate-50"
        >
          <span className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900">
            <FileText className="h-4 w-4 text-slate-500" />
            Original Study Notes
            {verifiedResolvedQuotes.length > 0 && (
              <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700">
                {verifiedResolvedQuotes.length} cited excerpts highlighted
              </span>
            )}
          </span>
          {notesOpen ? (
            <ChevronUp className="h-4 w-4 text-slate-500" />
          ) : (
            <ChevronDown className="h-4 w-4 text-slate-500" />
          )}
        </button>

        {notesOpen && (
          <div className="border-t border-slate-200 bg-slate-50/50 px-5 py-4">
            <p className="whitespace-pre-wrap text-sm leading-7 text-slate-700">
              {noteSegments.map((segment, idx) =>
                segment.highlighted ? (
                  <mark
                    key={idx}
                    className="rounded bg-amber-100/90 px-0.5 text-slate-900"
                  >
                    {segment.text}
                  </mark>
                ) : (
                  <span key={idx}>{segment.text}</span>
                ),
              )}
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
