import { notFound } from "next/navigation";
import { BrandHeader } from "@/components/BrandHeader";
import { DashboardView } from "@/components/DashboardView";
import { getCurrentSessionId } from "@/lib/security/session";
import { getStudySetDetail } from "@/lib/study/queries";
import { uuidSchema } from "@/lib/validation/inputs";

export const dynamic = "force-dynamic";

export default async function StudyDashboardPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  if (!uuidSchema.safeParse(id).success) {
    notFound();
  }

  const sessionId = await getCurrentSessionId();
  if (!sessionId) {
    notFound();
  }

  const detail = await getStudySetDetail(id, sessionId);
  if (!detail) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-[#f8fafc]">
      <BrandHeader />
      <main className="mx-auto max-w-5xl px-4 py-7 sm:px-6 sm:py-10">
        <DashboardView studySet={detail} />
      </main>
    </div>
  );
}
