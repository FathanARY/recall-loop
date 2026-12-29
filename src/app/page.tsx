import { HeroSection } from "@/components/HeroSection";
import { IngestionHub } from "@/components/IngestionHub";
import { LandingHeader } from "@/components/LandingHeader";
import { LandingLowerSections } from "@/components/LandingLowerSections";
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

      <main className="mx-auto max-w-[1200px] px-4 pt-14 sm:px-6 sm:pt-16">
        <IngestionHub samples={sampleCards} recentSets={recentSets} />
      </main>

      <LandingLowerSections />
    </div>
  );
}
