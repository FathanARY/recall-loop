import { z } from "zod";

const nonEmptyTrimmed = (min: number, max: number) =>
  z.string().trim().min(min).max(max);

function normalizeOption(option: string): string {
  return option.toLowerCase().replace(/\s+/g, " ").trim();
}

export const generatedConceptSchema = z.object({
  name: nonEmptyTrimmed(2, 100),
  summary: nonEmptyTrimmed(10, 400),
});

export const generatedQuestionSchema = z.object({
  conceptIndex: z.number().int().min(0),
  prompt: nonEmptyTrimmed(10, 600),
  options: z
    .array(nonEmptyTrimmed(1, 300))
    .length(4, "Each question must have exactly 4 options.")
    .superRefine((options, ctx) => {
      const seen = new Set<string>();
      for (const option of options) {
        const key = normalizeOption(option);
        if (seen.has(key)) {
          ctx.addIssue({
            code: "custom",
            message: "All 4 options must be distinct after case/whitespace normalization.",
          });
          return;
        }
        seen.add(key);
      }
    }),
  correctIndex: z.number().int().min(0).max(3),
  explanation: nonEmptyTrimmed(10, 800),
  sourceQuote: nonEmptyTrimmed(15, 600),
});

export type GeneratedConcept = z.infer<typeof generatedConceptSchema>;
export type GeneratedQuestion = z.infer<typeof generatedQuestionSchema>;

export interface GeneratedDiagnosticQuiz {
  title: string;
  concepts: GeneratedConcept[];
  questions: GeneratedQuestion[];
}

export interface GeneratedRetestQuiz {
  questions: GeneratedQuestion[];
}

export const diagnosticQuizSchema = z
  .object({
    title: nonEmptyTrimmed(3, 140),
    concepts: z.array(generatedConceptSchema).min(3).max(6),
    questions: z.array(generatedQuestionSchema).min(5).max(8),
  })
  .superRefine((data, ctx) => {
    const conceptNames = new Set<string>();
    for (const [idx, concept] of data.concepts.entries()) {
      const key = normalizeOption(concept.name);
      if (conceptNames.has(key)) {
        ctx.addIssue({
          code: "custom",
          path: ["concepts", idx, "name"],
          message: `Duplicate concept name "${concept.name}".`,
        });
      }
      conceptNames.add(key);
    }

    for (const [idx, question] of data.questions.entries()) {
      if (question.conceptIndex >= data.concepts.length) {
        ctx.addIssue({
          code: "custom",
          path: ["questions", idx, "conceptIndex"],
          message: `conceptIndex ${question.conceptIndex} is out of bounds for ${data.concepts.length} concepts.`,
        });
      }
    }
  });

export function createRetestQuizSchema(targetConceptCount: number) {
  return z
    .object({
      questions: z.array(generatedQuestionSchema).min(3).max(6),
    })
    .superRefine((data, ctx) => {
      for (const [idx, question] of data.questions.entries()) {
        if (question.conceptIndex >= targetConceptCount) {
          ctx.addIssue({
            code: "custom",
            path: ["questions", idx, "conceptIndex"],
            message: `conceptIndex ${question.conceptIndex} is out of bounds for ${targetConceptCount} target concepts.`,
          });
        }
      }
    });
}

/**
 * Strips fenced markdown code blocks (e.g. ```json ... ```) around an LLM JSON payload.
 */
export function stripMarkdownFences(raw: string): string {
  const trimmed = raw.trim();
  const fenceMatch = /^```(?:json|JSON)?\s*\n?([\s\S]*?)\n?```$/m.exec(trimmed);
  if (fenceMatch?.[1]) {
    return fenceMatch[1].trim();
  }
  return trimmed
    .replace(/^```(?:json|JSON)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
}

/**
 * Extracts the outermost balanced JSON object from potentially noisy LLM text,
 * correctly ignoring braces inside double-quoted JSON strings.
 */
export function extractOutermostJson(raw: string): string | null {
  const cleaned = stripMarkdownFences(raw);
  const start = cleaned.indexOf("{");
  if (start === -1) return null;

  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let i = start; i < cleaned.length; i += 1) {
    const ch = cleaned[i];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === "\\") {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }

    if (ch === '"') {
      inString = true;
    } else if (ch === "{") {
      depth += 1;
    } else if (ch === "}") {
      depth -= 1;
      if (depth === 0) {
        return cleaned.slice(start, i + 1);
      }
    }
  }

  return null;
}

export function formatZodError(error: z.ZodError): string {
  return error.issues
    .slice(0, 8)
    .map((issue) => {
      const path = issue.path.length > 0 ? issue.path.join(".") : "root";
      return `${path}: ${issue.message}`;
    })
    .join("; ");
}

export type ParseResult<T> =
  | { ok: true; data: T }
  | { ok: false; errorSummary: string };

export function parseWithSchema<T>(
  rawText: string,
  schema: z.ZodType<T>,
): ParseResult<T> {
  const extracted = extractOutermostJson(rawText);
  if (!extracted) {
    return {
      ok: false,
      errorSummary: "Response did not contain a complete JSON object.",
    };
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(extracted);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Invalid JSON";
    return {
      ok: false,
      errorSummary: `JSON syntax error: ${message}`,
    };
  }

  const validation = schema.safeParse(parsedJson);
  if (!validation.success) {
    return {
      ok: false,
      errorSummary: `Schema validation failed: ${formatZodError(validation.error)}`,
    };
  }

  return { ok: true, data: validation.data };
}