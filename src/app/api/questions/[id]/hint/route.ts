import { NextResponse } from "next/server";
import { streamSocraticHint } from "@/lib/llm/client";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";
import { getCurrentSessionId } from "@/lib/security/session";
import { getOwnedQuestionForHint, saveHintLog } from "@/lib/study/service";
import { hintBodySchema, uuidSchema } from "@/lib/validation/inputs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

function encodeSseEvent(payload: Record<string, unknown>): Uint8Array {
  return new TextEncoder().encode(`data: ${JSON.stringify(payload)}\n\n`);
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Invalid question id." }, { status: 400 });
  }

  const sessionId = await getCurrentSessionId();
  if (!sessionId) {
    return NextResponse.json({ error: "Question not found." }, { status: 404 });
  }

  const rateCheck = checkRateLimit({
    bucket: "hint",
    key: `${sessionId}:${getClientIp(request)}`,
  });
  if (!rateCheck.allowed) {
    return NextResponse.json(
      { error: "Too many hint requests. Please wait a moment and try again." },
      {
        status: 429,
        headers: { "Retry-After": String(rateCheck.retryAfterSeconds) },
      },
    );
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

  const parsed = hintBodySchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid hint payload." },
      { status: 400 },
    );
  }

  let questionRecord;
  try {
    questionRecord = await getOwnedQuestionForHint({
      sessionId,
      questionId: id,
    });
  } catch (error) {
    console.error("[POST /api/questions/[id]/hint] DB lookup failed", error);
    return NextResponse.json(
      { error: "Unable to load question." },
      { status: 500 },
    );
  }

  if (!questionRecord) {
    return NextResponse.json({ error: "Question not found." }, { status: 404 });
  }

  // Require an actual recorded wrong attempt for this index to prevent probing the correct option
  if (!questionRecord.wrongAttemptIndices.has(parsed.data.selectedWrongIndex)) {
    return NextResponse.json(
      {
        error:
          "Submit an attempt with that option before requesting a Socratic hint.",
      },
      { status: 400 },
    );
  }

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let fullText = "";
      try {
        for await (const delta of streamSocraticHint({
          language: questionRecord.language,
          stage: parsed.data.stage,
          questionPrompt: questionRecord.prompt,
          options: questionRecord.options,
          selectedWrongIndex: parsed.data.selectedWrongIndex,
          correctIndex: questionRecord.correctIndex,
          conceptName: questionRecord.conceptName,
          sourceQuote: questionRecord.sourceQuote,
        })) {
          fullText += delta;
          controller.enqueue(encodeSseEvent({ type: "delta", text: delta }));
        }

        const trimmed = fullText.trim();
        if (trimmed.length > 0) {
          await saveHintLog({
            questionId: questionRecord.questionId,
            sessionId,
            stage: parsed.data.stage,
            selectedWrongIndex: parsed.data.selectedWrongIndex,
            hintText: trimmed,
          });
        }

        controller.enqueue(encodeSseEvent({ type: "done", hintText: trimmed }));
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Hint streaming failed.";
        console.error("[POST /api/questions/[id]/hint] stream error:", message);
        controller.enqueue(encodeSseEvent({ type: "error", message }));
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    status: 200,
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}