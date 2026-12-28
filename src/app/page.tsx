import { BrandHeader } from "@/components/BrandHeader";
import { IngestionHub } from "@/components/IngestionHub";
import { SAMPLE_STUDY_MATERIALS } from "@/lib/domain/samples";
import { getCurrentSessionId } from "@/lib/security/session";
import { listSessionStudySets } from "@/lib/study/queries";
import type { StudySetSummaryDto } from "@/types/study";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  let recentSets: StudySetSummaryDto[] = [];

  try {
    const sessionId = await getCurrentSessionId();
    if (sessionId) {
      recentSets = await listSessionStudySets(sessionId);
    }
  } catch {
    // Render home onboarding gracefully even if DB or session secret is not yet connected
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
    <div className="min-h-screen bg-[#f8fafc]">
      <BrandHeader />
      <main className="mx-auto max-w-5xl px-4 pt-12 pb-20 sm:px-6 sm:pt-16">
        <div className="mx-auto mb-10 max-w-2xl text-center">
          <h1 className="text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
            Stop re-reading. Test what you actually understand.
          </h1>
          <p className="mt-3 text-base leading-7 text-slate-600">
            Turn any study notes or PDF into a source-cited diagnostic quiz,
            catch high-confidence misconceptions, reason through 2-stage Socratic
            hints, and retest weak concepts until mastered.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs font-medium text-slate-500">
            <span>1. Verified source citations</span>
            <span className="text-slate-300">·</span>
            <span>2. Sure / Unsure confidence check</span>
            <span className="text-slate-300">·</span>
            <span>3. Streaming Socratic tutor</span>
            <span className="text-slate-300">·</span>
            <span>4. Targeted weak-spot retest</span>
          </div>
        </div>

        <IngestionHub samples={sampleCards} recentSets={recentSets} />
      </main>
    </div>
  );
}
