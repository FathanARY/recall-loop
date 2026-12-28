"use client";

import { useEffect, useRef, useState } from "react";
import { Eye, Lightbulb, Loader2, Sparkles } from "lucide-react";
import type { HintLogDto } from "@/types/study";

interface SocraticTutorPanelProps {
  questionId: string;
  wrongOptionIndex: number;
  existingHints: HintLogDto[];
  isMisconceptionFeedback: boolean;
  onHintCompleted: (hint: HintLogDto) => void;
  onRevealAnswer: () => void;
  isRevealing: boolean;
}

interface SseHintEvent {
  type: "delta" | "done" | "error";
  text?: string;
  hintText?: string;
  message?: string;
}

export function SocraticTutorPanel({
  questionId,
  wrongOptionIndex,
  existingHints,
  isMisconceptionFeedback,
  onHintCompleted,
  onRevealAnswer,
  isRevealing,
}: SocraticTutorPanelProps) {
  const [streamingStage, setStreamingStage] = useState<1 | 2 | null>(null);
  const [streamingText, setStreamingText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, [questionId]);

  const stage1Hint = existingHints.find((hint) => hint.stage === 1);
  const stage2Hint = existingHints.find((hint) => hint.stage === 2);
  const isStreaming = streamingStage !== null;

  async function requestHint(stage: 1 | 2) {
    if (isStreaming || isRevealing) return;
    setError(null);
    setStreamingStage(stage);
    setStreamingText("");

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const response = await fetch(`/api/questions/${questionId}/hint`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          stage,
          selectedWrongIndex: wrongOptionIndex,
        }),
        signal: controller.signal,
      });

      if (!response.ok || !response.body) {
        let message = "Unable to stream Socratic hint.";
        try {
          const payload = (await response.json()) as { error?: string };
          if (payload.error) message = payload.error;
        } catch {
          // Keep default fallback error message
        }
        setError(message);
        setStreamingStage(null);
        return;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let accumulated = "";

      const processFrame = (frame: string) => {
        const lines = frame.split(/\r?\n/);
        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed.startsWith("data:")) continue;
          const jsonStr = trimmed.slice(5).trim();
          if (!jsonStr) continue;

          try {
            const event = JSON.parse(jsonStr) as SseHintEvent;
            if (event.type === "delta" && typeof event.text === "string") {
              accumulated += event.text;
              setStreamingText(accumulated);
            } else if (event.type === "done") {
              const finalText = (event.hintText ?? accumulated).trim();
              if (finalText.length > 0) {
                onHintCompleted({
                  id: `local-${stage}-${Date.now()}`,
                  questionId,
                  stage,
                  selectedWrongIndex: wrongOptionIndex,
                  hintText: finalText,
                  createdAt: new Date().toISOString(),
                });
              }
            } else if (event.type === "error") {
              setError(event.message ?? "Hint stream interrupted.");
            }
          } catch {
            // Ignore malformed SSE frame
          }
        }
      };

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const frames = buffer.split("\n\n");
        buffer = frames.pop() ?? "";
        for (const frame of frames) {
          processFrame(frame);
        }
      }

      if (buffer.trim()) {
        processFrame(buffer);
      }
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        return;
      }
      setError("Network error while streaming Socratic hint. Please retry.");
    } finally {
      setStreamingStage(null);
      setStreamingText("");
    }
  }

  const wrongLetter = ["A", "B", "C", "D"][wrongOptionIndex] ?? "A";

  return (
    <div
      className="mt-5 rounded-xl border border-indigo-200/80 bg-indigo-50/45 p-4"
      data-testid="socratic-tutor-panel"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-start gap-2.5">
          <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-indigo-100 text-indigo-700">
            <Lightbulb className="h-4 w-4" />
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-900">
              {isMisconceptionFeedback
                ? `High-confidence misconception caught (Option ${wrongLetter})`
                : `Not quite right yet (Option ${wrongLetter})`}
            </p>
            <p className="mt-0.5 text-xs leading-5 text-slate-600">
              Reason it through with a progressive Socratic hint, pick another
              option to retry, or reveal the grounded answer.
            </p>
          </div>
        </div>
      </div>

      {(stage1Hint || streamingStage === 1) && (
        <div
          className="mt-3.5 rounded-lg border border-indigo-200 bg-white p-3.5 shadow-xs"
          data-testid="hint-stage-1"
        >
          <p className="mb-1 text-[11px] font-semibold tracking-wide text-indigo-700 uppercase">
            Socratic Hint · Stage 1
          </p>
          <p className="text-sm leading-6 text-slate-800">
            {stage1Hint ? stage1Hint.hintText : streamingText}
            {streamingStage === 1 ? (
              <span className="streaming-cursor" aria-hidden="true" />
            ) : null}
          </p>
        </div>
      )}

      {(stage2Hint || streamingStage === 2) && (
        <div
          className="mt-3 rounded-lg border border-indigo-200 bg-white p-3.5 shadow-xs"
          data-testid="hint-stage-2"
        >
          <p className="mb-1 text-[11px] font-semibold tracking-wide text-indigo-700 uppercase">
            Deeper Clue · Stage 2
          </p>
          <p className="text-sm leading-6 text-slate-800">
            {stage2Hint ? stage2Hint.hintText : streamingText}
            {streamingStage === 2 ? (
              <span className="streaming-cursor" aria-hidden="true" />
            ) : null}
          </p>
        </div>
      )}

      {error ? (
        <p className="mt-3 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
          {error}
        </p>
      ) : null}

      <div className="mt-4 flex flex-wrap items-center gap-2.5">
        {!stage1Hint ? (
          <button
            type="button"
            onClick={() => void requestHint(1)}
            disabled={isStreaming || isRevealing}
            data-testid="btn-hint-stage-1"
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-indigo-700 px-3.5 py-2 text-xs font-medium text-white shadow-xs transition hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {streamingStage === 1 ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            Get Socratic Hint (Stage 1)
          </button>
        ) : !stage2Hint ? (
          <button
            type="button"
            onClick={() => void requestHint(2)}
            disabled={isStreaming || isRevealing}
            data-testid="btn-hint-stage-2"
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-indigo-700 px-3.5 py-2 text-xs font-medium text-white shadow-xs transition hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {streamingStage === 2 ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            Get Deeper Hint (Stage 2)
          </button>
        ) : null}

        <button
          type="button"
          onClick={onRevealAnswer}
          disabled={isStreaming || isRevealing}
          data-testid="btn-reveal-answer"
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isRevealing ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Eye className="h-3.5 w-3.5" />
          )}
          Reveal Answer &amp; Citation
        </button>
      </div>
    </div>
  );
}
