"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Award,
  ChevronDown,
  ChevronUp,
  FileText,
  Loader2,
  RotateCw,
} from "lucide-react";
import { getMasteryBarClass, MasteryBadge } from "@/components/MasteryBadge";
import { WorkspaceShell } from "@/components/WorkspaceShell";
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
  const uniqueQuotes = [
    ...new Set(quotes.filter((q) => q.trim().length >= 15)),
  ];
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
  const notesRef = useRef<HTMLElement | null>(null);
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

  const totalConcepts = Math.max(1, studySet.concepts.length);
  const segMastered = (studySet.statusCounts.mastered / totalConcepts) * 100;
  const segDeveloping =
    (studySet.statusCounts.developing / totalConcepts) * 100;
  const segWeak = (studySet.statusCounts.weak / totalConcepts) * 100;
  const segMisconception =
    (studySet.statusCounts.misconception / totalConcepts) * 100;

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

  function handleFocusNotes() {
    setNotesOpen(true);
    setTimeout(() => {
      notesRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 50);
  }

  const topBarRight = (
    <Link
      href={`/study/${studySet.id}`}
      className="btn-press inline-flex h-8 items-center gap-1.5 rounded-full border border-[#e5dfd5] bg-white px-3.5 text-xs font-semibold text-[#111113] hover:border-[#111113]"
    >
      <span>Return to Quiz</span>
      <ArrowRight className="h-3.5 w-3.5" />
    </Link>
  );

  return (
    <WorkspaceShell
      studySetId={studySet.id}
      studySetTitle={studySet.title}
      activeSection={notesOpen ? "notes" : "mastery"}
      rightSlot={topBarRight}
      onSelectNotes={handleFocusNotes}
    >
      <div className="mx-auto max-w-4xl space-y-8 px-4 pt-7 pb-20 sm:px-8 sm:pt-10">
        {/* Page Heading */}
        <div>
          <p className="font-mono text-[11px] font-medium tracking-[0.08em] text-[#6b7280] uppercase">
            Concept Mastery Report · {studySet.concepts.length} concepts ·{" "}
            {studySet.rounds.length}{" "}
            {studySet.rounds.length === 1 ? "round" : "rounds"}
          </p>
          <h1 className="font-display mt-1.5 text-2xl font-bold tracking-tight text-[#111113] sm:text-3xl">
            {studySet.title}
          </h1>
        </div>

        {/* Diagnostic Readiness Card (NO pastel pill soup, NO top color bar) */}
        <section className="rounded-2xl border border-[#e5dfd5] bg-white p-5 sm:p-7">
          <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div className="min-w-0 flex-1">
              <p className="font-mono text-[10px] font-semibold tracking-[0.1em] text-[#6b7280] uppercase">
                Diagnostic Readiness
              </p>

              <div className="mt-2 flex items-baseline gap-3">
                <span
                  className="font-display text-5xl font-extrabold tracking-tight tabular-nums text-[#111113]"
                  data-testid="overall-mastery-score"
                >
                  {studySet.overallMastery}%
                </span>
                <span className="font-mono text-xs text-[#6b7280]">
                  across {studySet.concepts.length} concepts
                </span>
              </div>

              {/* Clean Segmented Status Bar */}
              <div className="mt-4 flex h-1.5 w-full max-w-md overflow-hidden rounded-full bg-[#efece6]">
                {segMastered > 0 ? (
                  <div
                    className="h-full bg-[#0e9f6e]"
                    style={{ width: `${segMastered}%` }}
                  />
                ) : null}
                {segDeveloping > 0 ? (
                  <div
                    className="h-full bg-[#d97706]"
                    style={{ width: `${segDeveloping}%` }}
                  />
                ) : null}
                {segWeak > 0 ? (
                  <div
                    className="h-full bg-[#e11d48]"
                    style={{ width: `${segWeak}%` }}
                  />
                ) : null}
                {segMisconception > 0 ? (
                  <div
                    className="h-full bg-[#dc2626]"
                    style={{ width: `${segMisconception}%` }}
                  />
                ) : null}
              </div>

              {/* Plain Typographic Breakdown (ZERO pastel rounded pills) */}
              <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1.5 font-mono text-xs text-[#4b5563]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#0e9f6e]" />
                  <strong className="font-semibold text-[#111113]">
                    {studySet.statusCounts.mastered}
                  </strong>{" "}
                  Mastered
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#d97706]" />
                  <strong className="font-semibold text-[#111113]">
                    {studySet.statusCounts.developing}
                  </strong>{" "}
                  Developing
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#e11d48]" />
                  <strong className="font-semibold text-[#111113]">
                    {studySet.statusCounts.weak}
                  </strong>{" "}
                  Weak
                </span>
                <span className="inline-flex items-center gap-1.5 text-[#b91c1c]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#dc2626]" />
                  <strong className="font-semibold">
                    {studySet.statusCounts.misconception}
                  </strong>{" "}
                  Misconception
                </span>
              </div>
            </div>

            <div className="flex flex-col items-stretch gap-2 md:items-end">
              {allMastered ? (
                <div className="rounded-xl border border-[#bbf7d0] bg-[#f2fbf7] px-4 py-3 text-sm text-[#065f46]">
                  <div className="flex items-center gap-2 font-semibold">
                    <Award className="h-4 w-4 text-[#0e9f6e]" />
                    All concepts mastered
                  </div>
                  <p className="mt-0.5 text-xs text-[#047857]">
                    Every concept reached &ge;80% mastery with clean recall.
                  </p>
                  <Link
                    href={`/study/${studySet.id}?round=${studySet.rounds[0]?.id ?? ""}`}
                    className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#065f46] underline underline-offset-2"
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
                    className="btn-press inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-full bg-[#111113] px-6 text-sm font-semibold text-white hover:bg-[#232327] disabled:cursor-not-allowed disabled:opacity-55"
                  >
                    {isGeneratingRetest ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Generating targeted round...
                      </>
                    ) : (
                      <>
                        <RotateCw className="h-4 w-4" />
                        <span>Retest Weak Concepts ({nonMasteredCount})</span>
                      </>
                    )}
                  </button>
                  <p className="font-mono text-[11px] text-[#6b7280]">
                    Fresh stems targeting misconceptions &amp; weak spots
                  </p>
                </>
              )}

              {retestError ? (
                <p
                  role="alert"
                  className="rounded-lg border border-[#fecdd3] bg-[#fff5f5] px-3 py-2 text-xs text-[#b91c1c]"
                >
                  {retestError}
                </p>
              ) : null}
            </div>
          </div>
        </section>

        {/* Concept Breakdown — Clean Editorial Cards (NO top color bar, NO pastel pills) */}
        <section>
          <div className="mb-3.5 flex items-baseline justify-between gap-2">
            <h2 className="font-display text-lg font-bold tracking-tight text-[#111113]">
              Concept Breakdown
            </h2>
            <span className="font-mono text-[11px] text-[#6b7280]">
              Ordered by urgency
            </span>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2">
            {studySet.concepts.map((concept) => (
              <div
                key={concept.id}
                data-testid={`concept-card-${concept.masteryStatus}`}
                className={cn(
                  "flex flex-col justify-between rounded-2xl border bg-white p-5",
                  concept.masteryStatus === "misconception"
                    ? "border-[#fecdd3]"
                    : "border-[#e5dfd5]",
                )}
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <MasteryBadge status={concept.masteryStatus} />
                    <span className="font-mono text-[11px] text-[#6b7280]">
                      {concept.attemptsCount}{" "}
                      {concept.attemptsCount === 1 ? "attempt" : "attempts"}
                    </span>
                  </div>

                  <h3 className="font-display mt-2.5 text-base font-bold text-[#111113]">
                    {concept.name}
                  </h3>
                  <p className="mt-1 text-xs leading-5 text-[#4b5563]">
                    {concept.summary}
                  </p>
                </div>

                <div className="mt-4">
                  <div className="flex items-center justify-between font-mono text-[11px]">
                    <span className="text-[#6b7280]">Mastery</span>
                    <span className="font-semibold tabular-nums text-[#111113]">
                      {concept.masteryScore}%
                    </span>
                  </div>
                  <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-[#efece6]">
                    <div
                      className={cn(
                        "h-full rounded-full transition-[width] duration-300",
                        getMasteryBarClass(concept.masteryStatus),
                      )}
                      style={{ width: `${concept.masteryScore}%` }}
                    />
                  </div>

                  {concept.misconceptionCount > 0 && (
                    <p className="mt-3 flex items-center gap-1.5 font-mono text-[11px] font-medium text-[#b91c1c]">
                      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#dc2626]" />
                      {concept.misconceptionCount} high-confidence misconception
                      {concept.misconceptionCount === 1 ? "" : "s"}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Round History — Clean Hairline Rows (NO pastel status pills) */}
        <section>
          <div className="mb-3 flex items-baseline justify-between">
            <h2 className="font-display text-lg font-bold tracking-tight text-[#111113]">
              Round History
            </h2>
            <span className="font-mono text-[11px] text-[#6b7280]">
              {studySet.rounds.length}{" "}
              {studySet.rounds.length === 1 ? "session" : "sessions"}
            </span>
          </div>

          <div className="overflow-hidden rounded-2xl border border-[#e5dfd5] bg-white">
            <ul className="divide-y divide-[#f1ece4]">
              {studySet.rounds.map((round) => {
                const resolved = round.questions.filter(
                  (q) => q.resolved,
                ).length;
                const solvedCorrect = round.questions.filter((q) =>
                  q.attempts.some((a) => a.isCorrect),
                ).length;
                return (
                  <li
                    key={round.id}
                    className="flex flex-col gap-2 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="text-sm font-semibold text-[#111113]">
                          {round.roundType === "diagnostic"
                            ? `Diagnostic Round ${round.roundNumber}`
                            : `Weak-Spot Retest #${round.roundNumber}`}
                        </span>
                        <span
                          className={cn(
                            "inline-flex items-center gap-1.5 font-mono text-[11px] font-medium",
                            round.status === "completed"
                              ? "text-[#0e9f6e]"
                              : "text-[#ff5a1f]",
                          )}
                        >
                          <span
                            className={cn(
                              "h-1.5 w-1.5 rounded-full",
                              round.status === "completed"
                                ? "bg-[#0e9f6e]"
                                : "bg-[#ff5a1f]",
                            )}
                          />
                          {round.status === "completed"
                            ? "Completed"
                            : "In progress"}
                        </span>
                      </div>
                      <p className="mt-0.5 font-mono text-[11px] text-[#6b7280]">
                        {resolved}/{round.questions.length} resolved ·{" "}
                        {solvedCorrect} solved correctly
                      </p>
                    </div>
                    <Link
                      href={`/study/${studySet.id}?round=${round.id}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#111113] hover:text-[#ff5a1f]"
                    >
                      {round.status === "completed"
                        ? "Review round"
                        : "Continue"}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>

        {/* Collapsible Original Notes Drawer — Ruled Paper + Warm Highlighter */}
        <section
          id="original-notes"
          ref={notesRef}
          className="scroll-mt-20 overflow-hidden rounded-2xl border border-[#e5dfd5] bg-white"
        >
          <button
            type="button"
            onClick={() => setNotesOpen((prev) => !prev)}
            aria-expanded={notesOpen}
            className="flex w-full cursor-pointer items-center justify-between gap-3 px-5 py-4 text-left transition-colors hover:bg-[#fcfaf7]"
          >
            <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#111113]">
              <FileText className="h-4 w-4 text-[#6b7280]" />
              <span>Original Study Notes</span>
            </span>

            <span className="inline-flex items-center gap-3">
              {verifiedResolvedQuotes.length > 0 && (
                <span className="font-mono text-[11px] text-[#0e9f6e]">
                  {verifiedResolvedQuotes.length} verified excerpt
                  {verifiedResolvedQuotes.length === 1 ? "" : "s"}
                </span>
              )}
              {notesOpen ? (
                <ChevronUp className="h-4 w-4 text-[#6b7280]" />
              ) : (
                <ChevronDown className="h-4 w-4 text-[#6b7280]" />
              )}
            </span>
          </button>

          {notesOpen && (
            <div className="paper-ruled border-t border-[#eae6df] px-5 py-5">
              <p className="whitespace-pre-wrap text-sm leading-7 text-[#27272a]">
                {noteSegments.map((segment, idx) =>
                  segment.highlighted ? (
                    <mark
                      key={idx}
                      className="rounded-xs bg-[#ffe169]/80 px-0.5 text-[#111113]"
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
    </WorkspaceShell>
  );
}
