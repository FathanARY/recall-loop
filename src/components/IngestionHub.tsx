"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardPaste,
  FileText,
  FileUp,
  Loader2,
  Sparkles,
  Upload,
} from "lucide-react";
import { SampleNotebookRail } from "@/components/SampleNotebookRail";
import {
  MAX_PDF_BYTES,
  MAX_SOURCE_CHARS,
  MIN_SOURCE_CHARS,
} from "@/lib/domain/language";
import type { SampleStudyMaterial } from "@/lib/domain/samples";
import { cn } from "@/lib/utils";
import type { StudySetSummaryDto } from "@/types/study";

type TabId = "sample" | "paste" | "pdf";

const PROGRESS_STEPS = [
  "Extracting & cleaning study material",
  "Identifying core testable concepts",
  "Generating source-cited diagnostic questions",
] as const;

interface IngestionHubProps {
  samples: readonly Omit<SampleStudyMaterial, "content">[];
  recentSets: StudySetSummaryDto[];
}

export function IngestionHub({ samples, recentSets }: IngestionHubProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [activeTab, setActiveTab] = useState<TabId>("sample");
  const [title, setTitle] = useState("");
  const [pasteText, setPasteText] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [progressStep, setProgressStep] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isSubmitting) return;

    const t1 = setTimeout(() => setProgressStep(1), 650);
    const t2 = setTimeout(() => setProgressStep(2), 1800);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [isSubmitting]);

  const trimmedPasteLen = pasteText.trim().length;
  const pasteValid =
    trimmedPasteLen >= MIN_SOURCE_CHARS && trimmedPasteLen <= MAX_SOURCE_CHARS;

  async function submitSample(sampleKey: string) {
    if (isSubmitting) return;
    setError(null);
    setProgressStep(0);
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/study-sets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sourceType: "sample", sampleKey }),
      });
      const payload = (await response.json()) as {
        studySetId?: string;
        error?: string;
      };
      if (!response.ok || !payload.studySetId) {
        setError(payload.error ?? "Failed to create sample study set.");
        setIsSubmitting(false);
        return;
      }
      router.push(`/study/${payload.studySetId}`);
    } catch {
      setError("Network error while creating study set. Please try again.");
      setIsSubmitting(false);
    }
  }

  async function submitPaste(event: React.FormEvent) {
    event.preventDefault();
    if (isSubmitting || !pasteValid) return;

    setError(null);
    setProgressStep(0);
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/study-sets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sourceType: "paste",
          title: title.trim() || undefined,
          sourceText: pasteText.trim(),
        }),
      });
      const payload = (await response.json()) as {
        studySetId?: string;
        error?: string;
      };
      if (!response.ok || !payload.studySetId) {
        setError(payload.error ?? "Failed to generate quiz from notes.");
        setIsSubmitting(false);
        return;
      }
      router.push(`/study/${payload.studySetId}`);
    } catch {
      setError("Network error while generating quiz. Please try again.");
      setIsSubmitting(false);
    }
  }

  function validateAndPickFile(file: File | null) {
    setError(null);
    if (!file) {
      setSelectedFile(null);
      return;
    }
    if (!file.name.toLowerCase().endsWith(".pdf")) {
      setError("Only standard .pdf files are supported.");
      return;
    }
    if (file.size > MAX_PDF_BYTES) {
      setError("PDF exceeds the 5 MB limit. Please upload a smaller file.");
      return;
    }
    setSelectedFile(file);
  }

  async function submitPdf(event: React.FormEvent) {
    event.preventDefault();
    if (isSubmitting || !selectedFile) return;

    setError(null);
    setProgressStep(0);
    setIsSubmitting(true);

    try {
      const formData = new FormData();
      formData.append("file", selectedFile);
      if (title.trim()) {
        formData.append("title", title.trim());
      }

      const response = await fetch("/api/study-sets", {
        method: "POST",
        body: formData,
      });
      const payload = (await response.json()) as {
        studySetId?: string;
        error?: string;
      };
      if (!response.ok || !payload.studySetId) {
        setError(payload.error ?? "Failed to process PDF document.");
        setIsSubmitting(false);
        return;
      }
      router.push(`/study/${payload.studySetId}`);
    } catch {
      setError("Network error while uploading PDF. Please try again.");
      setIsSubmitting(false);
    }
  }

  return (
    <div className="space-y-16">
      <section id="start-session" className="scroll-mt-24">
        <div className="mx-auto max-w-xl text-center">
          <h2 className="font-display text-2xl font-bold tracking-tight text-[#111113] sm:text-3xl">
            Start a Diagnostic Session
          </h2>
          <p className="mt-2 text-sm leading-6 text-[#4b5563]">
            Browse a curated sample notebook on the rail below, paste your own
            lecture notes, or drop in a text-based PDF.
          </p>

          {/* Clean Tactile Segmented Tab Switcher */}
          <div
            role="tablist"
            aria-label="Study material input mode"
            className="mt-6 inline-flex rounded-full border border-[#e5dfd5] bg-[#f3eee5] p-1"
          >
            {(
              [
                { id: "sample", label: "Try a Sample", Icon: Sparkles },
                { id: "paste", label: "Paste Notes", Icon: ClipboardPaste },
                { id: "pdf", label: "Upload PDF", Icon: FileUp },
              ] as const
            ).map(({ id, label, Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  disabled={isSubmitting}
                  onClick={() => {
                    setActiveTab(id);
                    setError(null);
                  }}
                  className={cn(
                    "btn-press inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-colors duration-150 disabled:cursor-not-allowed sm:text-sm",
                    active
                      ? "bg-[#111113] text-white"
                      : "text-[#57534e] hover:text-[#111113]",
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-8">
          {isSubmitting ? (
            <div
              className="mx-auto max-w-md rounded-2xl border border-[#e5dfd5] bg-white p-7"
              data-testid="generation-progress"
              aria-live="polite"
            >
              <div className="mb-4 flex items-center justify-center">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#fff4ee] text-[#ff5a1f]">
                  <Loader2 className="h-5 w-5 animate-spin" />
                </span>
              </div>
              <h3 className="font-display text-center text-lg font-bold text-[#111113]">
                Building your diagnostic session
              </h3>
              <ol className="mt-5 space-y-2.5">
                {PROGRESS_STEPS.map((step, idx) => {
                  const done = idx < progressStep;
                  const current = idx === progressStep;
                  return (
                    <li
                      key={step}
                      className={cn(
                        "flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm",
                        done
                          ? "border-[#c7ebd9] bg-[#f2fbf7] text-[#0e9f6e]"
                          : current
                            ? "border-[#111113] bg-[#fcfaf7] font-medium text-[#111113]"
                            : "border-[#eae6df] bg-white text-[#9ca3af]",
                      )}
                    >
                      {done ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0e9f6e]" />
                      ) : current ? (
                        <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[#ff5a1f]" />
                      ) : (
                        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#d4cdc2]" />
                      )}
                      <span>{step}</span>
                    </li>
                  );
                })}
              </ol>
            </div>
          ) : (
            <>
              {error ? (
                <div
                  role="alert"
                  className="mx-auto mb-6 flex max-w-2xl items-start gap-2.5 rounded-xl border border-[#fecdd3] bg-[#fff5f5] px-4 py-3 text-sm text-[#b91c1c]"
                >
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#dc2626]" />
                  <span>{error}</span>
                </div>
              ) : null}

              {activeTab === "sample" && (
                <SampleNotebookRail
                  samples={samples}
                  onSelectSample={(key) => void submitSample(key)}
                  disabled={isSubmitting}
                />
              )}

              {activeTab === "paste" && (
                <form
                  onSubmit={(e) => void submitPaste(e)}
                  className="mx-auto max-w-2xl space-y-4 rounded-2xl border border-[#e5dfd5] bg-white p-5 sm:p-7"
                >
                  <div>
                    <label
                      htmlFor="paste-title"
                      className="mb-1.5 block font-mono text-[11px] font-medium tracking-wider text-[#57534e] uppercase"
                    >
                      Study set title{" "}
                      <span className="text-[#9ca3af]">(optional)</span>
                    </label>
                    <input
                      id="paste-title"
                      type="text"
                      maxLength={120}
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g. Termodinamika Bab 3 or Operating Systems Deadlocks"
                      className="w-full rounded-xl border border-[#e5dfd5] bg-[#fcfaf7] px-3.5 py-2.5 text-sm text-[#111113] placeholder:text-[#9ca3af] focus:border-[#111113] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <label
                        htmlFor="paste-content"
                        className="font-mono text-[11px] font-medium tracking-wider text-[#57534e] uppercase"
                      >
                        Study notes (Indonesian or English)
                      </label>
                      <span
                        className={cn(
                          "font-mono text-xs tabular-nums",
                          pasteValid
                            ? "text-[#0e9f6e]"
                            : trimmedPasteLen > MAX_SOURCE_CHARS
                              ? "text-[#b91c1c]"
                              : "text-[#6b7280]",
                        )}
                      >
                        {trimmedPasteLen.toLocaleString()} /{" "}
                        {MAX_SOURCE_CHARS.toLocaleString()} chars
                      </span>
                    </div>
                    <textarea
                      id="paste-content"
                      rows={8}
                      value={pasteText}
                      onChange={(e) => setPasteText(e.target.value)}
                      placeholder="Paste at least 500 characters of lecture notes, textbook summary, or exam review sheet..."
                      className="w-full resize-y rounded-xl border border-[#e5dfd5] bg-[#fcfaf7] px-3.5 py-3 text-sm leading-6 text-[#111113] placeholder:text-[#9ca3af] focus:border-[#111113] focus:bg-white focus:outline-none"
                    />
                    <p className="mt-1.5 text-xs text-[#6b7280]">
                      {trimmedPasteLen < MIN_SOURCE_CHARS
                        ? `Add ${(MIN_SOURCE_CHARS - trimmedPasteLen).toLocaleString()} more characters to generate a grounded diagnostic quiz.`
                        : "Ready — quiz language will automatically match your notes."}
                    </p>
                  </div>

                  <div className="flex justify-end pt-1">
                    <button
                      type="submit"
                      disabled={!pasteValid}
                      className="btn-press inline-flex h-11 cursor-pointer items-center gap-2 rounded-full bg-[#111113] px-6 text-sm font-semibold text-white hover:bg-[#232327] disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      <span>Generate Diagnostic Quiz</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </form>
              )}

              {activeTab === "pdf" && (
                <form
                  onSubmit={(e) => void submitPdf(e)}
                  className="mx-auto max-w-2xl space-y-4 rounded-2xl border border-[#e5dfd5] bg-white p-5 sm:p-7"
                >
                  <div>
                    <label
                      htmlFor="pdf-title"
                      className="mb-1.5 block font-mono text-[11px] font-medium tracking-wider text-[#57534e] uppercase"
                    >
                      Study set title{" "}
                      <span className="text-[#9ca3af]">
                        (optional, defaults to filename)
                      </span>
                    </label>
                    <input
                      id="pdf-title"
                      type="text"
                      maxLength={120}
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g. Lecture 4 — Monetary Policy"
                      className="w-full rounded-xl border border-[#e5dfd5] bg-[#fcfaf7] px-3.5 py-2.5 text-sm text-[#111113] placeholder:text-[#9ca3af] focus:border-[#111113] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDragging(true);
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setIsDragging(false);
                      validateAndPickFile(e.dataTransfer.files[0] ?? null);
                    }}
                    className={cn(
                      "flex flex-col items-center justify-center rounded-2xl border border-dashed px-6 py-10 text-center transition-colors duration-150",
                      isDragging
                        ? "border-[#ff5a1f] bg-[#fff4ee]"
                        : "border-[#d4cdc2] bg-[#fcfaf7] hover:border-[#111113]",
                    )}
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="application/pdf,.pdf"
                      className="hidden"
                      onChange={(e) =>
                        validateAndPickFile(e.target.files?.[0] ?? null)
                      }
                    />
                    <span className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl border border-[#e5dfd5] bg-white text-[#111113]">
                      {selectedFile ? (
                        <FileText className="h-5 w-5" />
                      ) : (
                        <Upload className="h-5 w-5" />
                      )}
                    </span>
                    {selectedFile ? (
                      <>
                        <p className="text-sm font-semibold text-[#111113]">
                          {selectedFile.name}
                        </p>
                        <p className="mt-1 font-mono text-xs text-[#6b7280]">
                          {(selectedFile.size / 1024).toFixed(0)} KB · PDF ready
                        </p>
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="mt-3 cursor-pointer text-xs font-semibold text-[#ff5a1f] hover:underline"
                        >
                          Choose a different file
                        </button>
                      </>
                    ) : (
                      <>
                        <p className="text-sm font-medium text-[#111113]">
                          Drop a text-based PDF here, or{" "}
                          <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="cursor-pointer font-semibold text-[#ff5a1f] underline-offset-2 hover:underline"
                          >
                            browse files
                          </button>
                        </p>
                        <p className="mt-1 font-mono text-[11px] text-[#6b7280]">
                          Max 5 MB · Scanned/image-only PDFs are rejected clearly
                        </p>
                      </>
                    )}
                  </div>

                  <div className="flex justify-end pt-1">
                    <button
                      type="submit"
                      disabled={!selectedFile}
                      className="btn-press inline-flex h-11 cursor-pointer items-center gap-2 rounded-full bg-[#111113] px-6 text-sm font-semibold text-white hover:bg-[#232327] disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      <span>Extract &amp; Generate Quiz</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </form>
              )}
            </>
          )}
        </div>
      </section>

      {/* Clean Anti-Slop Recent Study Notebooks Shelf (NO pastel pills, NO top stripes) */}
      {recentSets.length > 0 && (
        <section id="recent-library" className="scroll-mt-24">
          <div className="mb-4 flex items-baseline justify-between border-b border-[#eae6df] pb-3">
            <h2 className="font-display text-xl font-bold tracking-tight text-[#111113]">
              Your Recent Study Notebooks
            </h2>
            <span className="font-mono text-[11px] text-[#6b7280]">
              Saved to this browser session
            </span>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2">
            {recentSets.map((set) => (
              <div
                key={set.id}
                className="flex flex-col justify-between rounded-2xl border border-[#e5dfd5] bg-white p-5 transition-colors duration-150 hover:border-[#111113]"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <Link
                      href={`/study/${set.id}/dashboard`}
                      className="font-display line-clamp-1 text-base font-bold text-[#111113] hover:text-[#ff5a1f]"
                    >
                      {set.title}
                    </Link>
                    {set.misconceptionCount > 0 ? (
                      <span className="inline-flex shrink-0 items-center gap-1.5 font-mono text-[11px] font-medium text-[#b91c1c]">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#dc2626]" />
                        {set.misconceptionCount} misconception
                        {set.misconceptionCount === 1 ? "" : "s"}
                      </span>
                    ) : null}
                  </div>

                  <p className="mt-1 font-mono text-[11px] text-[#6b7280]">
                    {set.conceptCount} concepts · {set.roundCount}{" "}
                    {set.roundCount === 1 ? "round" : "rounds"} ·{" "}
                    {set.language.toUpperCase()}
                  </p>

                  <div className="mt-4">
                    <div className="flex items-center justify-between font-mono text-[11px]">
                      <span className="text-[#6b7280]">Mastery</span>
                      <span className="font-semibold tabular-nums text-[#111113]">
                        {set.overallMastery}%
                      </span>
                    </div>
                    <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-[#efece6]">
                      <div
                        className={cn(
                          "h-full rounded-full transition-[width] duration-300",
                          set.overallMastery >= 80
                            ? "bg-[#0e9f6e]"
                            : set.overallMastery >= 50
                              ? "bg-[#d97706]"
                              : "bg-[#dc2626]",
                        )}
                        style={{ width: `${set.overallMastery}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[#f1ece4] pt-3 text-xs font-semibold">
                  <Link
                    href={
                      set.latestRoundStatus === "in_progress" &&
                      set.latestRoundId
                        ? `/study/${set.id}?round=${set.latestRoundId}`
                        : `/study/${set.id}`
                    }
                    className="inline-flex items-center gap-1 text-[#111113] hover:text-[#ff5a1f]"
                  >
                    {set.latestRoundStatus === "in_progress"
                      ? "Continue quiz"
                      : "Open quiz"}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                  <Link
                    href={`/study/${set.id}/dashboard`}
                    className="text-[#6b7280] hover:text-[#111113]"
                  >
                    Mastery dashboard
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
