"use client";

import { useMemo, useRef, useState } from "react";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { useLocale } from "@/components/LocaleProvider";
import type { SampleStudyMaterial } from "@/lib/domain/samples";
import { cn } from "@/lib/utils";

type SampleCardItem = Omit<SampleStudyMaterial, "content">;

interface SampleNotebookRailProps {
  samples: readonly SampleCardItem[];
  onSelectSample: (sampleKey: string) => void;
  disabled?: boolean;
}

interface CoverVisualMeta {
  indexLabel: string;
  discipline: string;
  shortTitle: string;
  topics: readonly string[];
  theme: "linen" | "sand" | "carbon";
  motif: "bio" | "econ" | "cs";
}

const COVER_META: Record<string, CoverVisualMeta> = {
  "utbk-biologi-fotosintesis": {
    indexLabel: "01",
    discipline: "BIOLOGI · UTBK",
    shortTitle: "Fotosintesis & Respirasi Seluler",
    topics: ["Reaksi terang", "Siklus Calvin", "Glikolisis"],
    theme: "linen",
    motif: "bio",
  },
  "utbk-ekonomi-makro": {
    indexLabel: "02",
    discipline: "MAKROEKONOMI",
    shortTitle: "Inflasi, Moneter & Fiskal",
    topics: ["Demand-pull", "OPT & GWM", "APBN"],
    theme: "sand",
    motif: "econ",
  },
  "cs-algorithms-structures": {
    indexLabel: "03",
    discipline: "COMPUTER SCIENCE",
    shortTitle: "Algorithms & Data Structures",
    topics: ["Big-O", "Hash Tables", "BST & BFS"],
    theme: "carbon",
    motif: "cs",
  },
};

function CoverMotif({
  motif,
  isDark,
}: {
  motif: CoverVisualMeta["motif"];
  isDark: boolean;
}) {
  const stroke = isDark ? "rgba(255,255,255,0.24)" : "rgba(17,17,19,0.17)";
  const accent = isDark ? "rgba(255,90,31,0.8)" : "rgba(255,90,31,0.6)";

  if (motif === "bio") {
    return (
      <svg
        viewBox="0 0 120 56"
        className="h-14 w-32"
        fill="none"
        aria-hidden="true"
      >
        <ellipse
          cx="42"
          cy="28"
          rx="34"
          ry="18"
          stroke={stroke}
          strokeWidth="1.25"
        />
        <ellipse
          cx="42"
          cy="28"
          rx="22"
          ry="10"
          stroke={stroke}
          strokeWidth="1"
          strokeDasharray="3 3"
        />
        <circle cx="42" cy="28" r="4" fill={accent} />
        <path
          d="M78 28H110M102 22L110 28L102 34"
          stroke={stroke}
          strokeWidth="1.25"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (motif === "econ") {
    return (
      <svg
        viewBox="0 0 120 56"
        className="h-14 w-32"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M12 46V10M12 46H108"
          stroke={stroke}
          strokeWidth="1.25"
          strokeLinecap="round"
        />
        <path
          d="M22 16L94 42"
          stroke={stroke}
          strokeWidth="1.25"
          strokeLinecap="round"
        />
        <path
          d="M24 42L96 14"
          stroke={stroke}
          strokeWidth="1.25"
          strokeLinecap="round"
        />
        <circle cx="59" cy="29" r="3.5" fill={accent} />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 120 56"
      className="h-14 w-32"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M24 28L56 14L88 24L56 42L24 28ZM56 14V42"
        stroke={stroke}
        strokeWidth="1.25"
        strokeLinejoin="round"
      />
      <circle cx="24" cy="28" r="3.5" fill={stroke} />
      <circle cx="56" cy="14" r="3.5" fill={accent} />
      <circle cx="88" cy="24" r="3.5" fill={stroke} />
      <circle cx="56" cy="42" r="3.5" fill={stroke} />
    </svg>
  );
}

const DRAG_ACTIVATION_PX = 8;
const SNAP_DISTANCE_PX = 48;
const SNAP_VELOCITY_PX_MS = 0.25;

export function SampleNotebookRail({
  samples,
  onSelectSample,
  disabled = false,
}: SampleNotebookRailProps) {
  const { t } = useLocale();

  // Place UTBK Biology in the symmetrical center slot (index 1) so the rail starts balanced
  // AND 1-clicking the primary sample launches immediately without an extra focus click.
  const orderedSamples = useMemo(() => {
    if (samples.length !== 3) return [...samples];
    return [samples[1]!, samples[0]!, samples[2]!];
  }, [samples]);

  const [activeIndex, setActiveIndex] = useState(() =>
    orderedSamples.length === 3 ? 1 : 0,
  );
  const [centerHovered, setCenterHovered] = useState(false);
  const [dragOffsetX, setDragOffsetX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const dragStateRef = useRef<{
    pointerId: number | null;
    startX: number;
    startTime: number;
    didDrag: boolean;
  }>({ pointerId: null, startX: 0, startTime: 0, didDrag: false });
  const suppressClickUntilRef = useRef(0);
  const lastWheelSnapRef = useRef(0);

  const activeSample = orderedSamples[activeIndex] ?? orderedSamples[0];
  const activeMeta = activeSample
    ? (COVER_META[activeSample.key] ?? {
        indexLabel: "01",
        discipline: activeSample.category.toUpperCase(),
        shortTitle: activeSample.title,
        topics: [],
        theme: "linen" as const,
        motif: "bio" as const,
      })
    : null;

  function stepFocus(delta: -1 | 1, wrap = true) {
    setCenterHovered(false);
    setActiveIndex((prev) => {
      if (wrap) {
        return (prev + delta + orderedSamples.length) % orderedSamples.length;
      }
      return Math.min(orderedSamples.length - 1, Math.max(0, prev + delta));
    });
  }

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (disabled || (e.pointerType === "mouse" && e.button !== 0)) return;
    if (dragStateRef.current.pointerId !== null) return;

    dragStateRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startTime: Date.now(),
      didDrag: false,
    };
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const state = dragStateRef.current;
    if (state.pointerId !== e.pointerId) return;

    const rawDelta = e.clientX - state.startX;
    if (!state.didDrag && Math.abs(rawDelta) >= DRAG_ACTIVATION_PX) {
      state.didDrag = true;
      setIsDragging(true);
      setCenterHovered(false);
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture is unsupported on synthetic pointer events
      }
    }

    if (state.didDrag) {
      const pullingPastLeft = activeIndex === 0 && rawDelta > 0;
      const pullingPastRight =
        activeIndex === orderedSamples.length - 1 && rawDelta < 0;
      const damped =
        pullingPastLeft || pullingPastRight ? rawDelta * 0.28 : rawDelta * 0.85;
      setDragOffsetX(damped);
    }
  }

  function finishDrag(e: React.PointerEvent<HTMLDivElement>) {
    const state = dragStateRef.current;
    if (state.pointerId !== e.pointerId) return;

    const rawDelta = e.clientX - state.startX;
    const elapsed = Math.max(16, Date.now() - state.startTime);
    const velocity = rawDelta / elapsed;

    if (state.didDrag) {
      suppressClickUntilRef.current = Date.now() + 160;
      if (
        (rawDelta <= -SNAP_DISTANCE_PX || velocity <= -SNAP_VELOCITY_PX_MS) &&
        activeIndex < orderedSamples.length - 1
      ) {
        stepFocus(1, false);
      } else if (
        (rawDelta >= SNAP_DISTANCE_PX || velocity >= SNAP_VELOCITY_PX_MS) &&
        activeIndex > 0
      ) {
        stepFocus(-1, false);
      }
      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore release errors
      }
    }

    dragStateRef.current = {
      pointerId: null,
      startX: 0,
      startTime: 0,
      didDrag: false,
    };
    setIsDragging(false);
    setDragOffsetX(0);
  }

  function handleWheel(e: React.WheelEvent<HTMLDivElement>) {
    if (disabled) return;
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || Math.abs(e.deltaX) < 22) {
      return;
    }
    const now = Date.now();
    if (now - lastWheelSnapRef.current < 320) return;
    lastWheelSnapRef.current = now;
    if (e.deltaX > 0 && activeIndex < orderedSamples.length - 1) {
      stepFocus(1, false);
    } else if (e.deltaX < 0 && activeIndex > 0) {
      stepFocus(-1, false);
    }
  }

  return (
    <div
      className="flex flex-col items-center"
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          stepFocus(-1);
        } else if (e.key === "ArrowRight") {
          e.preventDefault();
          stepFocus(1);
        }
      }}
    >
      {/* Slide-able 3D Fanned Coverflow Notebook Rail (Album Rail Card Behavior) */}
      <div
        data-testid="sample-rail-viewport"
        data-active-key={activeSample?.key ?? ""}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        onWheel={handleWheel}
        className={cn(
          "relative flex h-[352px] w-full touch-pan-y items-center justify-center overflow-x-clip py-4 select-none sm:h-[404px]",
          isDragging ? "cursor-grabbing" : "cursor-grab",
        )}
        style={{ perspective: "1200px" }}
      >
        {orderedSamples.map((sample, idx) => {
          const offset = idx - activeIndex;
          const isFocused = offset === 0;
          const isRightNeighbor = offset > 0;
          const meta = COVER_META[sample.key] ?? {
            indexLabel: String(idx + 1).padStart(2, "0"),
            discipline: sample.category.toUpperCase(),
            shortTitle: sample.title,
            topics: [],
            theme: "linen" as const,
            motif: "bio" as const,
          };
          const isDark = meta.theme === "carbon";

          const baseShiftX = offset * 220;
          const clearanceShiftX =
            !isDragging && isFocused && centerHovered
              ? -16
              : !isDragging && isRightNeighbor && centerHovered
                ? 34
                : 0;
          const translateX = baseShiftX + clearanceShiftX + dragOffsetX;
          const translateZ = isFocused ? 0 : -72;
          const rotateY = offset * -20 + (isDragging ? dragOffsetX * 0.04 : 0);
          const rotateZ = offset * 6;
          const scale = isFocused ? 1 : 0.87;
          const zIndex = isFocused ? 30 : 20 - Math.abs(offset);

          const coverThemeClass =
            meta.theme === "carbon"
              ? "bg-[#161619] text-[#faf8f4] border-white/12"
              : meta.theme === "sand"
                ? "bg-[#f3eee5] text-[#111113] border-[#ddd5c7]"
                : "bg-[#fffdf9] text-[#111113] border-[#e5dfd5]";

          return (
            <div
              key={sample.key}
              className="rail-card-motion absolute flex items-center justify-center"
              style={{
                zIndex,
                transform: `translate3d(${translateX}px, 0px, ${translateZ}px) rotateY(${rotateY}deg) rotateZ(${rotateZ}deg) scale(${scale})`,
                opacity: isFocused ? 1 : 0.68,
                transition: isDragging
                  ? "none"
                  : "transform 340ms cubic-bezier(0.23, 1, 0.32, 1), opacity 240ms ease",
              }}
            >
              {/* Peeking Ruled Diagnostic Slip behind the Focused Sleeve */}
              {isFocused ? (
                <div
                  aria-hidden="true"
                  className="paper-ruled pointer-events-none absolute top-3.5 right-0 bottom-3.5 flex w-[104px] flex-col items-end justify-between rounded-r-2xl border border-l-0 border-[#dfd7ca] py-4 pr-3.5 pl-2 shadow-[0_12px_28px_rgba(17,17,19,0.09)]"
                  style={{
                    zIndex: 0,
                    transform:
                      !isDragging && centerHovered
                        ? "translateX(44px)"
                        : "translateX(10px)",
                    opacity: !isDragging && centerHovered ? 1 : 0.72,
                    transition:
                      "transform 280ms cubic-bezier(0.23, 1, 0.32, 1), opacity 220ms ease",
                  }}
                >
                  <span className="h-2 w-2 rounded-full bg-[#ff5a1f]" />
                  <span className="font-mono text-[11px] font-medium tracking-wider text-[#57534e] [writing-mode:vertical-rl]">
                    5–6 Qs · CITED
                  </span>
                  <ArrowRight className="h-4 w-4 text-[#111113]" />
                </div>
              ) : null}

              {/* Notebook Cover Sleeve (NO top color bar, NO pastel pills) */}
              <button
                type="button"
                disabled={disabled}
                draggable={false}
                data-testid={`sample-card-${sample.key}`}
                aria-label={
                  isFocused
                    ? `Start diagnostic quiz: ${sample.title}`
                    : `Focus sample notebook: ${sample.title}`
                }
                aria-pressed={isFocused}
                onPointerEnter={(e) => {
                  if (e.pointerType === "mouse" && isFocused && !isDragging) {
                    setCenterHovered(true);
                  }
                }}
                onPointerLeave={(e) => {
                  if (e.pointerType === "mouse" && isFocused) {
                    setCenterHovered(false);
                  }
                }}
                onClick={() => {
                  if (disabled) return;
                  if (Date.now() < suppressClickUntilRef.current) return;
                  if (isFocused) {
                    onSelectSample(sample.key);
                  } else {
                    setCenterHovered(false);
                    setActiveIndex(idx);
                  }
                }}
                className={cn(
                  "relative z-10 flex h-[284px] w-[256px] cursor-pointer flex-col justify-between overflow-hidden rounded-[20px] border p-6 text-left select-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#111113] disabled:cursor-not-allowed sm:h-[318px] sm:w-[290px]",
                  coverThemeClass,
                  isFocused
                    ? "shadow-[0_22px_48px_rgba(17,17,19,0.15),0_2px_10px_rgba(17,17,19,0.06)]"
                    : "album-rail-sibling shadow-[0_12px_28px_rgba(17,17,19,0.09)]",
                )}
              >
                {/* Subtle tactile left book-spine crease */}
                <span
                  aria-hidden="true"
                  className={cn(
                    "pointer-events-none absolute inset-y-0 left-3.5 w-px",
                    isDark ? "bg-white/10" : "bg-black/[0.06]",
                  )}
                />

                <div className="pl-2.5">
                  <div className="flex items-center justify-between gap-2 font-mono text-[11px] font-medium tracking-[0.08em] uppercase">
                    <span className={isDark ? "text-white/60" : "text-[#6b7280]"}>
                      {meta.indexLabel} / {meta.discipline}
                    </span>
                    <span className={isDark ? "text-white/50" : "text-[#9ca3af]"}>
                      {sample.language}
                    </span>
                  </div>

                  <h3 className="font-display mt-3.5 text-2xl leading-[1.15] font-bold tracking-tight">
                    {meta.shortTitle}
                  </h3>
                </div>

                <div className="my-1 pl-2.5">
                  <CoverMotif motif={meta.motif} isDark={isDark} />
                </div>

                <div
                  className={cn(
                    "border-t pt-3.5 pl-2.5",
                    isDark ? "border-white/10" : "border-black/[0.08]",
                  )}
                >
                  <p
                    className={cn(
                      "truncate font-mono text-[11px]",
                      isDark ? "text-white/55" : "text-[#6b7280]",
                    )}
                  >
                    {meta.topics.join(" · ")}
                  </p>
                  <div className="mt-2 flex items-center justify-between text-sm font-semibold">
                    <span className={isDark ? "text-white/90" : "text-[#111113]"}>
                      {isFocused
                        ? t.ingestion.startDiagnostic
                        : t.ingestion.selectNotebook}
                    </span>
                    <ArrowRight
                      className={cn(
                        "h-4 w-4 transition-transform duration-200",
                        isFocused && centerHovered ? "translate-x-0.5" : "",
                        isDark ? "text-[#ff5a1f]" : "text-[#111113]",
                      )}
                    />
                  </div>
                </div>
              </button>
            </div>
          );
        })}
      </div>

      {/* Centered Editorial Caption + Ruler Controls */}
      {activeSample && activeMeta ? (
        <div className="mt-2 flex max-w-lg flex-col items-center text-center">
          <p className="font-mono text-xs font-medium tracking-[0.08em] text-[#6b7280] uppercase">
            {activeMeta.indexLabel} / {activeSample.category} ·{" "}
            {activeSample.language} · ~{activeSample.estimatedMinutes} min
          </p>
          <h3 className="font-display mt-1.5 text-xl font-bold tracking-tight text-[#111113] sm:text-2xl">
            {activeSample.title}
          </h3>
          <p className="mt-1.5 text-[15px] leading-6 text-[#4b5563]">
            {activeSample.description}
          </p>

          <div className="mt-5 flex items-center gap-3.5">
            <button
              type="button"
              onClick={() => stepFocus(-1)}
              disabled={disabled}
              aria-label="Previous sample notebook"
              className="btn-press flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#e5dfd5] bg-white text-[#111113] hover:border-[#111113] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <div
              className="flex items-center gap-2.5 px-1"
              aria-label="Sample index"
            >
              {orderedSamples.map((s, idx) => {
                const isCurrent = idx === activeIndex;
                return (
                  <button
                    key={s.key}
                    type="button"
                    onClick={() => {
                      setCenterHovered(false);
                      setActiveIndex(idx);
                    }}
                    aria-label={`Select ${s.title}`}
                    className="flex h-7 cursor-pointer items-center px-0.5"
                  >
                    <span
                      className={cn(
                        "block w-[2.5px] rounded-full transition-[height,background-color] duration-200",
                        isCurrent
                          ? "h-5 bg-[#ff5a1f]"
                          : "h-3 bg-[#d4cdc2] hover:bg-[#9ca3af]",
                      )}
                    />
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => onSelectSample(activeSample.key)}
              disabled={disabled}
              className="btn-press inline-flex h-12 cursor-pointer items-center gap-2 rounded-full bg-[#111113] px-7 text-sm font-semibold text-white hover:bg-[#232327] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <span>{t.ingestion.startSampleQuiz}</span>
              <ArrowRight className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => stepFocus(1)}
              disabled={disabled}
              aria-label="Next sample notebook"
              className="btn-press flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#e5dfd5] bg-white text-[#111113] hover:border-[#111113] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <p className="mt-3 font-mono text-xs text-[#9ca3af]">
            {t.ingestion.railDragHint}
          </p>
        </div>
      ) : null}
    </div>
  );
}
