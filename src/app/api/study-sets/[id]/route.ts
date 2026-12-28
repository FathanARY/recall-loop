import { NextResponse } from "next/server";
import { getCurrentSessionId } from "@/lib/security/session";
import { getStudySetDetail } from "@/lib/study/queries";
import { uuidSchema } from "@/lib/validation/inputs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    if (!uuidSchema.safeParse(id).success) {
      return NextResponse.json({ error: "Invalid study set id." }, { status: 400 });
    }

    const sessionId = await getCurrentSessionId();
    if (!sessionId) {
      return NextResponse.json({ error: "Study set not found." }, { status: 404 });
    }

    const detail = await getStudySetDetail(id, sessionId);
    if (!detail) {
      return NextResponse.json({ error: "Study set not found." }, { status: 404 });
    }

    return NextResponse.json(detail);
  } catch (error) {
    console.error("[GET /api/study-sets/[id]]", error);
    return NextResponse.json(
      { error: "Unable to load study set." },
      { status: 500 },
    );
  }
}