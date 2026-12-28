import { notFound } from "next/navigation";
import { BrandHeader } from "@/components/BrandHeader";
import { QuizRunner } from "@/components/QuizRunner";
import { getCurrentSessionId } from "@/lib/security/session";
import { getStudySetDetail } from "@/lib/study/queries";
import { uuidSchema } from "@/lib/validation/inputs";

export const dynamic = "force-dynamic";

export default async function StudyQuizPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ round?: string }>;
}) {
  const { id } = await params;
  const { round: requestedRoundId } = await searchParams;

  if (!uuidSchema.safeParse(id).success) {
    notFound();
  }

  const sessionId = await getCurrentSessionId();
  if (!sessionId) {
    notFound();
  }

  const detail = await getStudySetDetail(id, sessionId);
  if (!detail || detail.rounds.length === 0) {
    notFound();
  }

  const selectedRound =
    (requestedRoundId
      ? detail.rounds.find((r) => r.id === requestedRoundId)
      : undefined) ??
    [...detail.rounds].reverse().find((r) => r.status === "in_progress") ??
    detail.rounds[detail.rounds.length - 1];

  if (!selectedRound) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-[#f8fafc]">
      <BrandHeader />
      <main className="mx-auto max-w-3xl px-4 py-7 sm:px-6 sm:py-10">
        <QuizRunner
          key={selectedRound.id}
          studySetId={detail.id}
          studySetTitle={detail.title}
          initialRound={selectedRound}
        />
      </main>
    </div>
  );
}
