import { notFound } from "next/navigation";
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

  return <DashboardView studySet={detail} />;
}
