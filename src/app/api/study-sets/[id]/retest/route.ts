import { NextResponse } from "next/server";
import { LlmGatewayError } from "@/lib/llm/client";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";
import { getCurrentSessionId } from "@/lib/security/session";
import { createRetestRound, StudyServiceError } from "@/lib/study/service";
import { uuidSchema } from "@/lib/validation/inputs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(
  request: Request,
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

    const rateCheck = checkRateLimit({
      bucket: "quiz_gen",
      key: `${sessionId}:${getClientIp(request)}`,
    });
    if (!rateCheck.allowed) {
      return NextResponse.json(
        {
          error:
            "Rate limit reached for quiz generation. Please try again later.",
        },
        {
          status: 429,
          headers: { "Retry-After": String(rateCheck.retryAfterSeconds) },
        },
      );
    }

    const created = await createRetestRound({
      sessionId,
      studySetId: id,
    });

    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    if (error instanceof StudyServiceError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode },
      );
    }
    if (error instanceof LlmGatewayError) {
      console.error("[POST /api/study-sets/[id]/retest] LLM error:", error.message);
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode },
      );
    }
    console.error("[POST /api/study-sets/[id]/retest]", error);
    return NextResponse.json(
      { error: "Unable to create targeted retest round." },
      { status: 500 },
    );
  }
}