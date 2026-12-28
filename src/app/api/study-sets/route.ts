import { NextResponse } from "next/server";
import {
  cleanSourceText,
  detectLanguage,
  validateSourceTextBounds,
} from "@/lib/domain/language";
import { getSampleByKey } from "@/lib/domain/samples";
import { LlmGatewayError } from "@/lib/llm/client";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";
import {
  attachSessionCookie,
  getCurrentSessionId,
  getOrCreateSession,
} from "@/lib/security/session";
import { listSessionStudySets } from "@/lib/study/queries";
import { createStudySetWithDiagnosticRound } from "@/lib/study/service";
import { createStudySetJsonSchema } from "@/lib/validation/inputs";
import {
  extractValidatedPdfText,
  PdfValidationError,
  validatePdfFileMeta,
} from "@/lib/validation/pdf";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET() {
  try {
    const sessionId = await getCurrentSessionId();
    if (!sessionId) {
      return NextResponse.json({ studySets: [] });
    }
    const studySets = await listSessionStudySets(sessionId);
    return NextResponse.json({ studySets });
  } catch (error) {
    console.error("[GET /api/study-sets]", error);
    return NextResponse.json(
      { error: "Unable to load study sets." },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  try {
    const existingSessionId = await getCurrentSessionId();
    const clientIp = getClientIp(request);
    const rateKey = `${existingSessionId ?? "anon"}:${clientIp}`;
    const rateCheck = checkRateLimit({
      bucket: "quiz_gen",
      key: rateKey,
    });

    if (!rateCheck.allowed) {
      return NextResponse.json(
        {
          error:
            "Rate limit reached for quiz generation. Please wait before creating another study set.",
        },
        {
          status: 429,
          headers: { "Retry-After": String(rateCheck.retryAfterSeconds) },
        },
      );
    }

    const contentType = request.headers.get("content-type") ?? "";
    let sourceType: "sample" | "paste" | "pdf";
    let sourceText: string;
    let language: "id" | "en";
    let titleHint: string | undefined;
    let sourceMeta: { filename?: string; pageCount?: number; sampleKey?: string } =
      {};

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const fileEntry = formData.get("file");
      const rawTitle = formData.get("title");

      if (!(fileEntry instanceof File)) {
        return NextResponse.json(
          { error: "Please attach a PDF file under the 'file' field." },
          { status: 400 },
        );
      }

      validatePdfFileMeta({
        name: fileEntry.name,
        type: fileEntry.type,
        size: fileEntry.size,
      });

      const buffer = new Uint8Array(await fileEntry.arrayBuffer());
      const extracted = await extractValidatedPdfText(buffer);

      sourceType = "pdf";
      sourceText = extracted.text;
      language = detectLanguage(sourceText);
      titleHint =
        typeof rawTitle === "string" && rawTitle.trim().length > 0
          ? rawTitle.trim().slice(0, 120)
          : fileEntry.name.replace(/\.pdf$/i, "").slice(0, 120);
      sourceMeta = {
        filename: fileEntry.name.slice(0, 180),
        pageCount: extracted.pageCount,
      };
    } else {
      let body: unknown;
      try {
        body = await request.json();
      } catch {
        return NextResponse.json(
          { error: "Invalid JSON request body." },
          { status: 400 },
        );
      }

      const parsed = createStudySetJsonSchema.safeParse(body);
      if (!parsed.success) {
        const message =
          parsed.error.issues[0]?.message ?? "Invalid study set payload.";
        return NextResponse.json({ error: message }, { status: 400 });
      }

      if (parsed.data.sourceType === "sample") {
        const sample = getSampleByKey(parsed.data.sampleKey);
        if (!sample) {
          return NextResponse.json(
            { error: "Selected sample study set was not found." },
            { status: 404 },
          );
        }
        sourceType = "sample";
        sourceText = cleanSourceText(sample.content);
        language = sample.language;
        titleHint = sample.title;
        sourceMeta = { sampleKey: sample.key };
      } else {
        const bounds = validateSourceTextBounds(parsed.data.sourceText);
        if (!bounds.ok) {
          return NextResponse.json({ error: bounds.error }, { status: 400 });
        }
        sourceType = "paste";
        sourceText = bounds.cleaned;
        language = detectLanguage(sourceText);
        titleHint = parsed.data.title;
      }
    }

    // Create the guest_sessions record only after payload validation succeeds
    const { sessionId, isNew } = existingSessionId
      ? { sessionId: existingSessionId, isNew: false }
      : await getOrCreateSession();

    const created = await createStudySetWithDiagnosticRound({
      sessionId,
      sourceType,
      language,
      sourceText,
      sourceMeta,
      titleHint,
    });

    const response = NextResponse.json(created, { status: 201 });
    if (isNew) {
      attachSessionCookie(response, sessionId, request);
    }
    return response;
  } catch (error) {
    if (error instanceof PdfValidationError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode },
      );
    }
    if (error instanceof LlmGatewayError) {
      console.error("[POST /api/study-sets] LLM error:", error.message);
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode },
      );
    }
    console.error("[POST /api/study-sets]", error);
    return NextResponse.json(
      { error: "Failed to generate study set. Please try again." },
      { status: 500 },
    );
  }
}
