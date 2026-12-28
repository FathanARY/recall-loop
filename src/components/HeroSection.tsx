import { ArrowRight, Check, Sparkles } from "lucide-react";

export function HeroSection() {
  return (
    <section className="px-2.5 pt-2.5 sm:px-4 sm:pt-4">
      <div className="relative mx-auto max-w-[1220px] overflow-hidden rounded-t-[28px] bg-[#ff5a1f] text-white sm:rounded-t-[32px]">
        <div className="mx-auto grid max-w-[1100px] items-center gap-10 px-5 pt-24 pb-20 sm:px-8 sm:pt-28 sm:pb-24 lg:grid-cols-12 lg:gap-8 lg:pt-30 lg:pb-28">
          {/* Left Copy Column */}
          <div className="lg:col-span-6">
            <p className="font-mono text-[11px] font-medium tracking-[0.14em] text-white/85 uppercase">
              Diagnostic Active-Recall Engine
            </p>
            <h1 className="font-display mt-3.5 text-4xl leading-[1.06] font-extrabold tracking-tight text-white sm:text-5xl lg:text-[54px]">
              Stop Re-Reading.
              <br />
              Prove What You Know.
            </h1>
            <p className="mt-4 max-w-lg text-[15px] leading-7 text-white/90 sm:text-base">
              Turn study notes or PDFs into source-cited diagnostic quizzes,
              catch high-confidence misconceptions, and reason through 2-stage
              streaming Socratic hints.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-4">
              <a
                href="#start-session"
                className="btn-press inline-flex h-12 items-center gap-2 rounded-full bg-[#111113] px-6 text-sm font-semibold text-white shadow-[0_6px_20px_rgba(17,17,19,0.22)] hover:bg-[#232327] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <span>Start a Sample Quiz</span>
                <ArrowRight className="h-4 w-4" />
              </a>
              <span className="font-mono text-xs text-white/85">
                Zero sign-up · Ready in seconds
              </span>
            </div>
          </div>

          {/* Right Tactile Layered Notebook Composition */}
          <div
            className="relative mx-auto w-full max-w-[440px] lg:col-span-6 lg:max-w-none"
            aria-hidden="true"
          >
            <div className="relative mx-auto h-[310px] w-full max-w-[430px] sm:h-[340px]">
              {/* Primary Electric Violet Subject Notebook */}
              <div className="absolute top-14 left-5 w-[275px] -rotate-2 rounded-2xl border-[1.5px] border-[#111113] bg-[#6d5df6] p-4 shadow-[0_6px_0_#111113] sm:left-8 sm:w-[300px]">
                <div className="rounded-xl border border-black/15 bg-white p-3.5 text-[#111113]">
                  <p className="font-mono text-[10px] font-medium tracking-wider text-[#6d5df6] uppercase">
                    Subject Notebook
                  </p>
                  <p className="font-display mt-1 text-base font-bold tracking-tight">
                    RecallLoop — UTBK Biologi
                  </p>
                  <div className="mt-2.5 flex items-center justify-between border-t border-[#eae6df] pt-2 font-mono text-[11px] text-[#57534e]">
                    <span>4 concepts</span>
                    <span className="font-semibold text-[#0e9f6e]">
                      84% mastery
                    </span>
                  </div>
                </div>
                <p className="mt-3 pl-1 font-mono text-[11px] text-white/85">
                  Source-cited active recall
                </p>
              </div>

              {/* Top-Right Tilted Verified Excerpt Card */}
              <div className="paper-ruled absolute top-0 right-1 w-[240px] rotate-2 rounded-2xl border-[1.5px] border-[#111113] p-3.5 text-[#111113] shadow-[0_5px_0_#111113] sm:right-2 sm:w-[258px]">
                <div className="flex items-center justify-between font-mono text-[10px]">
                  <span className="inline-flex items-center gap-1 font-semibold text-[#0e9f6e]">
                    <Check className="h-3 w-3" strokeWidth={2.5} />
                    Verified in notes
                  </span>
                  <span className="text-[#6b7280]">p. 14</span>
                </div>
                <p className="mt-2 text-xs leading-5 text-[#111113]">
                  &ldquo;Siklus Calvin sangat bergantung pada{" "}
                  <span className="rounded-xs bg-[#ffe169] px-0.5 font-medium">
                    pasokan ATP dan NADPH
                  </span>{" "}
                  dari reaksi terang.&rdquo;
                </p>
              </div>

              {/* Floating Confidence Self-Check Toggle */}
              <div className="absolute top-[188px] left-0 -rotate-1 rounded-full border-[1.5px] border-[#111113] bg-white px-3 py-1.5 text-[#111113] shadow-[0_4px_0_#111113] sm:top-[200px]">
                <div className="flex items-center gap-2 font-mono text-[11px]">
                  <span className="text-[#6b7280]">Confidence:</span>
                  <span className="rounded-full bg-[#111113] px-2.5 py-0.5 font-semibold text-white">
                    Sure
                  </span>
                  <span className="px-1 text-[#6b7280]">Unsure</span>
                </div>
              </div>

              {/* Bottom-Right Socratic Hint Stage 1 Slip */}
              <div className="absolute right-0 bottom-0 w-[250px] rotate-1 rounded-2xl border-[1.5px] border-[#111113] bg-[#f9f8ff] p-3.5 text-[#111113] shadow-[0_5px_0_#111113] sm:w-[270px]">
                <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold tracking-wider text-[#6d5df6] uppercase">
                  <Sparkles className="h-3 w-3" />
                  <span>Socratic Hint · Stage 1</span>
                </div>
                <p className="mt-1.5 text-xs leading-5 text-[#27272a]">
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
          className="-mb-px block h-10 w-full text-[#fcfaf7] sm:h-14"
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
