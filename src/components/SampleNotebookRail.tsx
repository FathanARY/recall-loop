"use client";

import { useMemo, useState } from "react";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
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

function CoverMotif({ motif, isDark }: { motif: CoverVisualMeta["motif"]; isDark: boolean }) {
  const stroke = isDark ? "rgba(255,255,255,0.22)" : "rgba(17,17,19,0.16)";
  const accent = isDark ? "rgba(255,90,31,0.75)" : "rgba(255,90,31,0.55)";

  if (motif === "bio") {
    return (
      <svg viewBox="0 0 120 56" className="h-12 w-28" fill="none" aria-hidden="true">
        <ellipse cx="42" cy="28" rx="34" ry="18" stroke={stroke} strokeWidth="1.25" />
        <ellipse cx="42" cy="28" rx="22" ry="10" stroke={stroke} strokeWidth="1" strokeDasharray="3 3" />
        <circle cx="42" cy="28" r="4" fill={accent} />
        <path d="M78 28H110M102 22L110 28L102 34" stroke={stroke} strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }

  if (motif === "econ") {
    return (
      <svg viewBox="0 0 120 56" className="h-12 w-28" fill="none" aria-hidden="true">
        <path d="M12 46V10M12 46H108" stroke={stroke} strokeWidth="1.25" strokeLinecap="round" />
        <path d="M22 16L94 42" stroke={stroke} strokeWidth="1.25" strokeLinecap="round" />
        <path d="M24 42L96 14" stroke={stroke} strokeWidth="1.25" strokeLinecap="round" />
        <circle cx="59" cy="29" r="3.5" fill={accent} />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 120 56" className="h-12 w-28" fill="none" aria-hidden="true">
      <path d="M24 28L56 14L88 24L56 42L24 28ZM56 14V42" stroke={stroke} strokeWidth="1.25" strokeLinejoin="round" />
      <circle cx="24" cy="28" r="3.5" fill={stroke} />
      <circle cx="56" cy="14" r="3.5" fill={accent} />
      <circle cx="88" cy="24" r="3.5" fill={stroke} />
      <circle cx="56" cy="42" r="3.5" fill={stroke} />
    </svg>
  );
}

export function SampleNotebookRail({
  samples,
  onSelectSample,
  disabled = false,
}: SampleNotebookRailProps) {
  // Place UTBK Biology in the symmetrical center slot (index 1) so the rail starts balanced
  // AND 1-clicking the primary sample launches immediately without needing an extra focus click.
  const orderedSamples = useMemo(() => {
    if (samples.length !== 3) return [...samples];
    return [samples[1]!, samples[0]!, samples[2]!];
  }, [samples]);

  const [activeIndex, setActiveIndex] = useState(() =>
    orderedSamples.length === 3 ? 1 : 0,
  );
  const [centerHovered, setCenterHovered] = useState(false);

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

  function stepFocus(delta: -1 | 1) {
    setCenterHovered(false);
    setActiveIndex(
      (prev) => (prev + delta + orderedSamples.length) % orderedSamples.length,
    );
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
      {/* 3D Fanned Coverflow Notebook Rail (Album Rail Card Behavior) */}
      <div
        className="relative flex h-[300px] w-full items-center justify-center overflow-x-clip py-4 sm:h-[328px]"
        style={{ perspective: "1100px" }}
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

          // Exact Album Rail geometry: spread, fan=6deg, turn=20deg, depth recession,
          // and right-sibling clearance when center sleeve's diagnostic slip peeks out.
          const baseShiftX = offset * 176;
          const clearanceShiftX =
            isFocused && centerHovered
              ? -14
              : isRightNeighbor && centerHovered
                ? 28
                : 0;
          const translateX = baseShiftX + clearanceShiftX;
          const translateZ = isFocused ? 0 : -68;
          const rotateY = offset * -20;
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
                opacity: isFocused ? 1 : 0.66,
                transition:
                  "transform 340ms cubic-bezier(0.23, 1, 0.32, 1), opacity 240ms ease",
              }}
            >
              {/* Peeking Ruled Diagnostic Slip behind the Focused Sleeve */}
              {isFocused ? (
                <div
                  aria-hidden="true"
                  className="paper-ruled pointer-events-none absolute top-3 right-0 bottom-3 flex w-[92px] flex-col items-end justify-between rounded-r-2xl border border-l-0 border-[#dfd7ca] py-4 pr-3 pl-2 shadow-[0_10px_24px_rgba(17,17,19,0.08)]"
                  style={{
                    zIndex: 0,
                    transform: centerHovered
                      ? "translateX(38px)"
                      : "translateX(8px)",
                    opacity: centerHovered ? 1 : 0.72,
                    transition:
                      "transform 280ms cubic-bezier(0.23, 1, 0.32, 1), opacity 220ms ease",
                  }}
                >
                  <span className="h-2 w-2 rounded-full bg-[#ff5a1f]" />
                  <span className="font-mono text-[10px] font-medium tracking-wider text-[#57534e] [writing-mode:vertical-rl]">
                    5–6 Qs · CITED
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 text-[#111113]" />
                </div>
              ) : null}

              {/* Notebook Cover Sleeve (NO top color bar, NO pastel pills) */}
              <button
                type="button"
                disabled={disabled}
                data-testid={`sample-card-${sample.key}`}
                aria-label={
                  isFocused
                    ? `Start diagnostic quiz: ${sample.title}`
                    : `Focus sample notebook: ${sample.title}`
                }
                aria-pressed={isFocused}
                onPointerEnter={(e) => {
                  if (e.pointerType === "mouse" && isFocused) {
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
                  if (isFocused) {
                    onSelectSample(sample.key);
                  } else {
                    setCenterHovered(false);
                    setActiveIndex(idx);
                  }
                }}
                className={cn(
                  "relative z-10 flex h-[248px] w-[224px] cursor-pointer flex-col justify-between overflow-hidden rounded-[18px] border p-5 text-left select-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#111113] disabled:cursor-not-allowed sm:h-[268px] sm:w-[248px]",
                  coverThemeClass,
                  isFocused
                    ? "shadow-[0_18px_40px_rgba(17,17,19,0.14),0_2px_8px_rgba(17,17,19,0.06)]"
                    : "album-rail-sibling shadow-[0_10px_24px_rgba(17,17,19,0.09)]",
                )}
              >
                {/* Subtle tactile left book-spine crease */}
                <span
                  aria-hidden="true"
                  className={cn(
                    "pointer-events-none absolute inset-y-0 left-3 w-px",
                    isDark ? "bg-white/10" : "bg-black/[0.06]",
                  )}
                />

                <div className="pl-2">
                  <div className="flex items-center justify-between gap-2 font-mono text-[10px] font-medium tracking-[0.08em] uppercase">
                    <span className={isDark ? "text-white/60" : "text-[#6b7280]"}>
                      {meta.indexLabel} / {meta.discipline}
                    </span>
                    <span className={isDark ? "text-white/50" : "text-[#9ca3af]"}>
                      {sample.language}
                    </span>
                  </div>

                  <h3 className="font-display mt-3 text-[21px] leading-[1.18] font-bold tracking-tight">
                    {meta.shortTitle}
                  </h3>
                </div>

                <div className="my-1 pl-2">
                  <CoverMotif motif={meta.motif} isDark={isDark} />
                </div>

                <div
                  className={cn(
                    "border-t pt-3 pl-2",
                    isDark ? "border-white/10" : "border-black/[0.08]",
                  )}
                >
                  <p
                    className={cn(
                      "truncate font-mono text-[10px]",
                      isDark ? "text-white/55" : "text-[#6b7280]",
                    )}
                  >
                    {meta.topics.join(" · ")}
                  </p>
                  <div className="mt-1.5 flex items-center justify-between text-xs font-semibold">
                    <span className={isDark ? "text-white/90" : "text-[#111113]"}>
                      {isFocused ? "Start diagnostic" : "Select notebook"}
                    </span>
                    <ArrowRight
                      className={cn(
                        "h-3.5 w-3.5 transition-transform duration-200",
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

      {/* Centered Editorial Caption + Ruler Controls (Album Rail Rhythm) */}
      {activeSample && activeMeta ? (
        <div className="mt-1 flex max-w-md flex-col items-center text-center">
          <p className="font-mono text-[11px] font-medium tracking-[0.08em] text-[#6b7280] uppercase">
            {activeMeta.indexLabel} / {activeSample.category} ·{" "}
            {activeSample.language} · ~{activeSample.estimatedMinutes} min
          </p>
          <h3 className="font-display mt-1 text-lg font-bold tracking-tight text-[#111113]">
            {activeSample.title}
          </h3>
          <p className="mt-1 text-sm leading-6 text-[#4b5563]">
            {activeSample.description}
          </p>

          <div className="mt-4 flex items-center gap-3">
            <button
              type="button"
              onClick={() => stepFocus(-1)}
              disabled={disabled}
              aria-label="Previous sample notebook"
              className="btn-press flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#e5dfd5] bg-white text-[#111113] hover:border-[#111113] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-2 px-1" aria-label="Sample index">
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
                    className="flex h-6 cursor-pointer items-center px-0.5"
                  >
                    <span
                      className={cn(
                        "block w-[2px] rounded-full transition-[height,background-color] duration-200",
                        isCurrent
                          ? "h-4 bg-[#ff5a1f]"
                          : "h-2.5 bg-[#d4cdc2] hover:bg-[#9ca3af]",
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
              className="btn-press inline-flex h-10 cursor-pointer items-center gap-2 rounded-full bg-[#111113] px-5 text-xs font-semibold text-white hover:bg-[#232327] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <span>Start Sample Quiz</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => stepFocus(1)}
              disabled={disabled}
              aria-label="Next sample notebook"
              className="btn-press flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#e5dfd5] bg-white text-[#111113] hover:border-[#111113] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
