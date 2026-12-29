"use client";

import { useLocale } from "@/components/LocaleProvider";

export function LandingLowerSections() {
  const { t } = useLocale();

  return (
    <>
      <section
        id="how-it-works"
        className="mx-auto mt-24 max-w-[1200px] scroll-mt-24 px-4 sm:px-6"
      >
        <div className="border-t border-[#eae6df] pt-16">
          <div className="mb-10 max-w-2xl">
            <p className="font-mono text-xs font-semibold tracking-[0.12em] text-[#ff5a1f] uppercase">
              {t.howItWorks.kicker}
            </p>
            <h2 className="font-display mt-2.5 text-3xl font-bold tracking-tight text-[#111113] sm:text-4xl">
              {t.howItWorks.heading}
            </h2>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {t.howItWorks.steps.map((step) => (
              <div
                key={step.num}
                className="rounded-2xl border border-[#e5dfd5] bg-white p-6"
              >
                <span className="font-mono text-sm font-semibold text-[#ff5a1f]">
                  {step.num}
                </span>
                <h3 className="font-display mt-3 text-lg font-bold text-[#111113]">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-6 text-[#4b5563]">
                  {step.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="mt-20 border-t border-[#eae6df] bg-[#fcfaf7]">
        <div className="mx-auto flex max-w-[1200px] flex-col items-center justify-between gap-2 px-4 py-7 text-sm text-[#6b7280] sm:flex-row sm:px-6">
          <span className="font-mono text-xs">{t.howItWorks.footerNote}</span>
          <a
            href="#start-session"
            className="font-semibold text-[#111113] hover:text-[#ff5a1f]"
          >
            {t.howItWorks.backToTop}
          </a>
        </div>
      </footer>
    </>
  );
}
