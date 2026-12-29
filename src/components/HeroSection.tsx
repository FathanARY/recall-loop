"use client";

import { ArrowRight, Check, Sparkles } from "lucide-react";
import { useLocale } from "@/components/LocaleProvider";

export function HeroSection() {
  const { t } = useLocale();

  return (
    <section className="px-3 pt-3 sm:px-5 sm:pt-5">
      <div className="relative mx-auto max-w-[1360px] overflow-hidden rounded-t-[28px] bg-[#ff5a1f] text-white sm:rounded-t-[36px]">
        <div className="mx-auto grid max-w-[1220px] items-center gap-12 px-6 pt-28 pb-24 sm:px-10 sm:pt-32 sm:pb-28 lg:grid-cols-12 lg:gap-10 lg:pt-36 lg:pb-32">
          {/* Left Copy Column — Clean, bold, zero eyebrow/micro-label clutter */}
          <div className="lg:col-span-6">
            <h1 className="font-display text-5xl leading-[1.03] font-extrabold tracking-tight text-white sm:text-6xl lg:text-[66px]">
              {t.hero.headlineLine1}
              <br />
              {t.hero.headlineLine2}
            </h1>
            <p className="mt-6 max-w-xl text-base leading-7 text-white/92 sm:text-lg sm:leading-8 lg:text-[19px]">
              {t.hero.subtitle}
            </p>

            <div className="mt-9">
              <a
                href="#start-session"
                className="btn-press inline-flex h-14 items-center gap-2.5 rounded-full bg-[#111113] px-8 text-base font-semibold text-white shadow-[0_8px_24px_rgba(17,17,19,0.24)] hover:bg-[#232327] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <span>{t.hero.cta}</span>
                <ArrowRight className="h-5 w-5" />
              </a>
            </div>
          </div>

          {/* Right Tactile Layered Notebook Composition (Scaled ~1.22x for crisp 100% zoom) */}
          <div
            className="relative mx-auto w-full max-w-[520px] lg:col-span-6 lg:max-w-none"
            aria-hidden="true"
          >
            <div className="relative mx-auto h-[350px] w-full max-w-[510px] sm:h-[400px]">
              {/* Primary Electric Violet Subject Notebook */}
              <div className="absolute top-16 left-5 w-[310px] -rotate-2 rounded-2xl border-[1.5px] border-[#111113] bg-[#6d5df6] p-5 shadow-[0_7px_0_#111113] sm:left-8 sm:w-[356px]">
                <div className="rounded-xl border border-black/15 bg-white p-4 text-[#111113]">
                  <p className="font-mono text-[11px] font-medium tracking-wider text-[#6d5df6] uppercase">
                    {t.hero.notebookTag}
                  </p>
                  <p className="font-display mt-1 text-lg font-bold tracking-tight sm:text-xl">
                    RecallLoop — UTBK Biologi
                  </p>
                  <div className="mt-3 flex items-center justify-between border-t border-[#eae6df] pt-2.5 font-mono text-xs text-[#57534e]">
                    <span>{t.hero.notebookConcepts}</span>
                    <span className="font-semibold text-[#0e9f6e]">
                      {t.hero.notebookMastery}
                    </span>
                  </div>
                </div>
                <p className="mt-3.5 pl-1 font-mono text-xs text-white/85">
                  {t.hero.notebookFooter}
                </p>
              </div>

              {/* Top-Right Tilted Verified Excerpt Card */}
              <div className="paper-ruled absolute top-0 right-1 w-[264px] rotate-2 rounded-2xl border-[1.5px] border-[#111113] p-4 text-[#111113] shadow-[0_6px_0_#111113] sm:right-2 sm:w-[298px]">
                <div className="flex items-center justify-between font-mono text-[11px]">
                  <span className="inline-flex items-center gap-1 font-semibold text-[#0e9f6e]">
                    <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                    {t.hero.verifiedLabel}
                  </span>
                  <span className="text-[#6b7280]">p. 14</span>
                </div>
                <p className="mt-2.5 text-[13px] leading-5 text-[#111113] sm:text-sm sm:leading-6">
                  &ldquo;Siklus Calvin sangat bergantung pada{" "}
                  <span className="rounded-xs bg-[#ffe169] px-0.5 font-medium">
                    pasokan ATP dan NADPH
                  </span>{" "}
                  dari reaksi terang.&rdquo;
                </p>
              </div>

              {/* Floating Confidence Self-Check Toggle */}
              <div className="absolute top-[218px] left-0 -rotate-1 rounded-full border-[1.5px] border-[#111113] bg-white px-3.5 py-2 text-[#111113] shadow-[0_5px_0_#111113] sm:top-[242px]">
                <div className="flex items-center gap-2.5 font-mono text-xs">
                  <span className="text-[#6b7280]">{t.hero.confidenceLabel}</span>
                  <span className="rounded-full bg-[#111113] px-3 py-0.5 font-semibold text-white">
                    {t.hero.sure}
                  </span>
                  <span className="px-1 text-[#6b7280]">{t.hero.unsure}</span>
                </div>
              </div>

              {/* Bottom-Right Socratic Hint Stage 1 Slip */}
              <div className="absolute right-0 bottom-0 w-[274px] rotate-1 rounded-2xl border-[1.5px] border-[#111113] bg-[#f9f8ff] p-4 text-[#111113] shadow-[0_6px_0_#111113] sm:w-[310px]">
                <div className="flex items-center gap-1.5 font-mono text-[11px] font-semibold tracking-wider text-[#6d5df6] uppercase">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>{t.hero.hintTag}</span>
                </div>
                <p className="mt-2 text-[13px] leading-5 text-[#27272a] sm:text-sm sm:leading-6">
                  Jika cahaya dimatikan, dari mana siklus Calvin memperoleh
                  energi agar tetap berjalan?
                  <span className="streaming-cursor" />
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Organic Smooth Bottom Wave into Warm Paper Canvas (#fcfaf7) */}
        <svg
          viewBox="0 0 1440 72"
          preserveAspectRatio="none"
          className="-mb-px block h-12 w-full text-[#fcfaf7] sm:h-16"
          aria-hidden="true"
        >
          <path
            fill="currentColor"
            d="M0,36 C320,76 620,6 960,34 C1180,52 1340,48 1440,32 L1440,72 L0,72 Z"
          />
        </svg>
      </div>
    </section>
  );
}
