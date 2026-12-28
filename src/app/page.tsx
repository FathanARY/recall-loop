import { HeroSection } from "@/components/HeroSection";
import { IngestionHub } from "@/components/IngestionHub";
import { LandingHeader } from "@/components/LandingHeader";
import { SAMPLE_STUDY_MATERIALS } from "@/lib/domain/samples";
import { getCurrentSessionId } from "@/lib/security/session";
import { listSessionStudySets } from "@/lib/study/queries";
import type { StudySetSummaryDto } from "@/types/study";

export const dynamic = "force-dynamic";

const LOOP_STEPS = [
  {
    num: "01",
    title: "Source-Cited Questions",
    body: "Every diagnostic item is grounded in a verbatim excerpt verified directly against your study notes.",
  },
  {
    num: "02",
    title: "Confidence Self-Check",
    body: "Pair every answer with Sure or Unsure to expose dangerous high-confidence misconceptions immediately.",
  },
  {
    num: "03",
    title: "2-Stage Socratic Tutor",
    body: "Wrong answers trigger progressive streaming hints that guide your reasoning instead of dumping solutions.",
  },
  {
    num: "04",
    title: "Targeted Weak-Spot Retest",
    body: "Deterministic PostgreSQL mastery tracks every concept and generates fresh rounds strictly for weak areas.",
  },
] as const;

export default async function HomePage() {
  let recentSets: StudySetSummaryDto[] = [];

  try {
    const sessionId = await getCurrentSessionId();
    if (sessionId) {
      recentSets = await listSessionStudySets(sessionId);
    }
  } catch {
    recentSets = [];
  }

  const sampleCards = SAMPLE_STUDY_MATERIALS.map(
    ({ key, title, category, language, description, estimatedMinutes }) => ({
      key,
      title,
      category,
      language,
      description,
      estimatedMinutes,
    }),
  );

  return (
    <div className="min-h-screen bg-[#fcfaf7] text-[#111113]">
      <LandingHeader hasRecentSets={recentSets.length > 0} />
      <HeroSection />

      <main className="mx-auto max-w-5xl px-4 pt-12 pb-20 sm:px-6 sm:pt-14">
        <IngestionHub samples={sampleCards} recentSets={recentSets} />

        {/* Clean 4-Step Editorial Loop Breakdown (NO pastel pills, NO top stripes) */}
        <section
          id="how-it-works"
          className="mt-20 scroll-mt-24 border-t border-[#eae6df] pt-14"
        >
          <div className="mb-8 max-w-lg">
            <p className="font-mono text-[11px] font-medium tracking-[0.12em] text-[#ff5a1f] uppercase">
              How RecallLoop Works
            </p>
            <h2 className="font-display mt-2 text-2xl font-bold tracking-tight text-[#111113] sm:text-3xl">
              Built like a diagnostic feedback loop, not a chat wrapper.
            </h2>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {LOOP_STEPS.map((step) => (
              <div
                key={step.num}
                className="rounded-2xl border border-[#e5dfd5] bg-white p-5"
              >
                <span className="font-mono text-xs font-semibold text-[#ff5a1f]">
                  {step.num}
                </span>
                <h3 className="font-display mt-2.5 text-base font-bold text-[#111113]">
                  {step.title}
                </h3>
                <p className="mt-1.5 text-xs leading-5 text-[#4b5563]">
                  {step.body}
                </p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-[#eae6df] bg-[#fcfaf7]">
        <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-2 px-4 py-6 text-xs text-[#6b7280] sm:flex-row sm:px-6">
          <span className="font-mono text-[11px]">
            RecallLoop · Diagnostic Active-Recall &amp; Socratic Mastery Engine
          </span>
          <a
            href="#start-session"
            className="font-medium text-[#111113] hover:text-[#ff5a1f]"
          >
            Back to top ↑
          </a>
        </div>
      </footer>
    </div>
  );
}
