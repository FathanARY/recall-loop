"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardPaste,
  FileText,
  FileUp,
  Loader2,
  Sparkles,
  Upload,
} from "lucide-react";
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
  const [activeSampleKey, setActiveSampleKey] = useState<string | null>(null);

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
    setActiveSampleKey(sampleKey);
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
        setActiveSampleKey(null);
        return;
      }
      router.push(`/study/${payload.studySetId}`);
    } catch {
      setError("Network error while creating study set. Please try again.");
      setIsSubmitting(false);
      setActiveSampleKey(null);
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
    <div className="space-y-10">
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div
          role="tablist"
          aria-label="Study material input mode"
          className="flex border-b border-slate-200 bg-slate-50/70 px-3 pt-2.5 sm:px-5"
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
                  "relative inline-flex cursor-pointer items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition disabled:cursor-not-allowed",
                  active
                    ? "border-indigo-700 text-indigo-800"
                    : "border-transparent text-slate-600 hover:text-slate-900",
                )}
              >
                <Icon className="h-4 w-4" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        <div className="p-5 sm:p-6">
          {isSubmitting ? (
            <div
              className="mx-auto max-w-md py-8"
              data-testid="generation-progress"
              aria-live="polite"
            >
              <div className="mb-4 flex items-center justify-center">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
                  <Loader2 className="h-5 w-5 animate-spin" />
                </span>
              </div>
              <h2 className="text-center text-base font-semibold text-slate-900">
                Building your diagnostic session
              </h2>
              <ol className="mt-5 space-y-2.5">
                {PROGRESS_STEPS.map((step, idx) => {
                  const done = idx < progressStep;
                  const current = idx === progressStep;
                  return (
                    <li
                      key={step}
                      className={cn(
                        "flex items-center gap-2.5 rounded-lg border px-3.5 py-2.5 text-sm transition",
                        done
                          ? "border-emerald-200 bg-emerald-50/60 text-emerald-800"
                          : current
                            ? "border-indigo-200 bg-indigo-50/60 font-medium text-indigo-900"
                            : "border-slate-200 bg-slate-50 text-slate-500",
                      )}
                    >
                      {done ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                      ) : current ? (
                        <Loader2 className="h-4 w-4 shrink-0 animate-spin text-indigo-600" />
                      ) : (
                        <span className="h-2 w-2 shrink-0 rounded-full bg-slate-300" />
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
                  className="mb-5 flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-800"
                >
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                  <span>{error}</span>
                </div>
              ) : null}

              {activeTab === "sample" && (
                <div>
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm text-slate-600">
                      Jump straight into a complete diagnostic loop in under 10
                      seconds — no signup required.
                    </p>
                  </div>
                  <div className="grid gap-3.5 sm:grid-cols-3">
                    {samples.map((sample) => (
                      <button
                        key={sample.key}
                        type="button"
                        onClick={() => void submitSample(sample.key)}
                        data-testid={`sample-card-${sample.key}`}
                        className={cn(
                          "group flex cursor-pointer flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/40 p-4 text-left transition hover:border-indigo-300 hover:bg-indigo-50/30 hover:shadow-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600",
                          activeSampleKey === sample.key &&
                            "border-indigo-400 bg-indigo-50/40",
                        )}
                      >
                        <div>
                          <div className="mb-2.5 flex items-center justify-between gap-2">
                            <span className="inline-flex items-center rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700">
                              {sample.category}
                            </span>
                            <span className="font-mono text-[11px] font-medium text-slate-500 uppercase">
                              {sample.language}
                            </span>
                          </div>
                          <h3 className="text-sm font-semibold leading-snug text-slate-900 group-hover:text-indigo-900">
                            {sample.title}
                          </h3>
                          <p className="mt-1.5 text-xs leading-5 text-slate-600">
                            {sample.description}
                          </p>
                        </div>
                        <div className="mt-4 flex items-center justify-between border-t border-slate-200/70 pt-3 text-xs font-medium text-indigo-700">
                          <span>Start quiz · ~{sample.estimatedMinutes} min</span>
                          <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === "paste" && (
                <form onSubmit={(e) => void submitPaste(e)} className="space-y-4">
                  <div>
                    <label
                      htmlFor="paste-title"
                      className="mb-1.5 block text-xs font-medium text-slate-700"
                    >
                      Study set title{" "}
                      <span className="font-normal text-slate-400">
                        (optional)
                      </span>
                    </label>
                    <input
                      id="paste-title"
                      type="text"
                      maxLength={120}
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g. Termodinamika Bab 3 or Operating Systems Deadlocks"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                    />
                  </div>
                  <div>
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <label
                        htmlFor="paste-content"
                        className="text-xs font-medium text-slate-700"
                      >
                        Study notes (Indonesian or English)
                      </label>
                      <span
                        className={cn(
                          "font-mono text-xs tabular-nums",
                          pasteValid
                            ? "text-emerald-700"
                            : trimmedPasteLen > MAX_SOURCE_CHARS
                              ? "text-rose-700"
                              : "text-slate-500",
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
                      className="w-full resize-y rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm leading-6 text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                    />
                    <p className="mt-1.5 text-xs text-slate-500">
                      {trimmedPasteLen < MIN_SOURCE_CHARS
                        ? `Add ${(MIN_SOURCE_CHARS - trimmedPasteLen).toLocaleString()} more characters to generate a grounded diagnostic quiz.`
                        : "Ready — quiz language will automatically match your notes."}
                    </p>
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={!pasteValid}
                      className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-indigo-700 px-4 py-2.5 text-sm font-medium text-white shadow-xs transition hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Generate Diagnostic Quiz
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </form>
              )}

              {activeTab === "pdf" && (
                <form onSubmit={(e) => void submitPdf(e)} className="space-y-4">
                  <div>
                    <label
                      htmlFor="pdf-title"
                      className="mb-1.5 block text-xs font-medium text-slate-700"
                    >
                      Study set title{" "}
                      <span className="font-normal text-slate-400">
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
                      className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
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
                      "flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-10 text-center transition",
                      isDragging
                        ? "border-indigo-500 bg-indigo-50/50"
                        : "border-slate-300 bg-slate-50/50 hover:border-slate-400",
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
                    <span className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-indigo-700 shadow-xs">
                      {selectedFile ? (
                        <FileText className="h-5 w-5" />
                      ) : (
                        <Upload className="h-5 w-5" />
                      )}
                    </span>
                    {selectedFile ? (
                      <>
                        <p className="text-sm font-medium text-slate-900">
                          {selectedFile.name}
                        </p>
                        <p className="mt-1 font-mono text-xs text-slate-500">
                          {(selectedFile.size / 1024).toFixed(0)} KB · PDF ready
                        </p>
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="mt-3 cursor-pointer text-xs font-medium text-indigo-700 hover:underline"
                        >
                          Choose a different file
                        </button>
                      </>
                    ) : (
                      <>
                        <p className="text-sm font-medium text-slate-800">
                          Drop a text-based PDF here, or{" "}
                          <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="cursor-pointer text-indigo-700 underline-offset-2 hover:underline"
                          >
                            browse files
                          </button>
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          Max 5 MB · Scanned/image-only PDFs are rejected with a
                          clear message.
                        </p>
                      </>
                    )}
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={!selectedFile}
                      className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-indigo-700 px-4 py-2.5 text-sm font-medium text-white shadow-xs transition hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Extract &amp; Generate Quiz
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </form>
              )}
            </>
          )}
        </div>
      </section>

      {recentSets.length > 0 && (
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold tracking-tight text-slate-900">
              Your Recent Study Sets
            </h2>
            <span className="text-xs text-slate-500">
              Saved to this browser session
            </span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {recentSets.map((set) => (
              <div
                key={set.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-xs transition hover:border-slate-300"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      href={`/study/${set.id}/dashboard`}
                      className="line-clamp-1 text-sm font-semibold text-slate-900 hover:text-indigo-700"
                    >
                      {set.title}
                    </Link>
                    <span className="shrink-0 font-mono text-xs font-semibold tabular-nums text-slate-700">
                      {set.overallMastery}%
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={cn(
                        "h-full rounded-full transition-all",
                        set.overallMastery >= 80
                          ? "bg-emerald-600"
                          : set.overallMastery >= 50
                            ? "bg-amber-500"
                            : "bg-rose-500",
                      )}
                      style={{ width: `${set.overallMastery}%` }}
                    />
                  </div>
                  <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <BookOpen className="h-3.5 w-3.5" />
                      {set.conceptCount} concepts
                    </span>
                    <span>·</span>
                    <span>
                      {set.roundCount}{" "}
                      {set.roundCount === 1 ? "round" : "rounds"}
                    </span>
                    {set.misconceptionCount > 0 && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-medium text-rose-800">
                        <AlertTriangle className="h-3 w-3" />
                        {set.misconceptionCount} misconception
                        {set.misconceptionCount === 1 ? "" : "s"}
                      </span>
                    )}
                  </div>
                </div>
                <div className="mt-3.5 flex items-center gap-2 border-t border-slate-100 pt-3">
                  <Link
                    href={
                      set.latestRoundStatus === "in_progress" && set.latestRoundId
                        ? `/study/${set.id}?round=${set.latestRoundId}`
                        : `/study/${set.id}`
                    }
                    className="inline-flex items-center gap-1 text-xs font-medium text-indigo-700 hover:text-indigo-900"
                  >
                    {set.latestRoundStatus === "in_progress"
                      ? "Continue quiz"
                      : "Open quiz"}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                  <span className="text-slate-300">·</span>
                  <Link
                    href={`/study/${set.id}/dashboard`}
                    className="text-xs font-medium text-slate-600 hover:text-slate-900"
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
