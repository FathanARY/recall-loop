import { NextResponse } from "next/server";
import { getCurrentSessionId } from "@/lib/security/session";
import {
  StudyServiceError,
  submitQuestionAttempt,
} from "@/lib/study/service";
import { attemptBodySchema, uuidSchema } from "@/lib/validation/inputs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    if (!uuidSchema.safeParse(id).success) {
      return NextResponse.json({ error: "Invalid question id." }, { status: 400 });
    }

    const sessionId = await getCurrentSessionId();
    if (!sessionId) {
      return NextResponse.json({ error: "Question not found." }, { status: 404 });
    }

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request body." },
        { status: 400 },
      );
    }

    const parsed = attemptBodySchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid attempt payload." },
        { status: 400 },
      );
    }

    const result = await submitQuestionAttempt({
      sessionId,
      questionId: id,
      selectedIndex: parsed.data.selectedIndex,
      confidence: parsed.data.confidence,
      hintsUsed: parsed.data.hintsUsed,
      revealed: parsed.data.revealed,
    });

    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof StudyServiceError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode },
      );
    }
    console.error("[POST /api/questions/[id]/attempt]", error);
    return NextResponse.json(
      { error: "Unable to record attempt." },
      { status: 500 },
    );
  }
}