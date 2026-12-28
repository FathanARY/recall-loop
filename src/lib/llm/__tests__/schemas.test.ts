import { describe, expect, it } from "vitest";
import {
  createRetestQuizSchema,
  diagnosticQuizSchema,
  extractOutermostJson,
  parseWithSchema,
  stripMarkdownFences,
} from "../schemas";

function buildValidDiagnosticPayload() {
  return {
    title: "Algorithms Review",
    concepts: [
      { name: "Big-O", summary: "Measures asymptotic upper-bound runtime growth." },
      { name: "Hash Tables", summary: "Average O(1) lookup using buckets and hashes." },
      { name: "BST", summary: "Ordered binary tree maintaining left < node < right." },
    ],
    questions: Array.from({ length: 5 }, (_, idx) => ({
      conceptIndex: idx % 3,
      prompt: `Diagnostic question stem number ${idx + 1}?`,
      options: ["Alpha option", "Beta option", "Gamma option", "Delta option"],
      correctIndex: idx % 4,
      explanation: "Clear grounded explanation supporting the right option.",
      sourceQuote: "Asymptotic notation describes how an algorithm grows.",
    })),
  };
}

describe("JSON fence stripping and extraction", () => {
  it("strips markdown json fences and leading/trailing prose", () => {
    const raw = `Here is the quiz:\n\`\`\`json\n{"title":"Test {nested}","ok":true}\n\`\`\`\nHope this helps!`;
    expect(stripMarkdownFences(raw)).toContain('"title":"Test {nested}"');
    expect(extractOutermostJson(raw)).toBe('{"title":"Test {nested}","ok":true}');
  });

  it("returns null when no complete balanced JSON object exists", () => {
    expect(extractOutermostJson('{"title": "cut off')).toBeNull();
  });
});

describe("diagnosticQuizSchema and retest schema", () => {
  it("accepts a valid diagnostic quiz payload wrapped in fences", () => {
    const wrapped = `\`\`\`json\n${JSON.stringify(buildValidDiagnosticPayload())}\n\`\`\``;
    const res = parseWithSchema(wrapped, diagnosticQuizSchema);
    expect(res.ok).toBe(true);
  });

  it("rejects duplicate options after case and whitespace normalization", () => {
    const payload = buildValidDiagnosticPayload();
    payload.questions[0]!.options = ["Alpha  option", "alpha option", "Gamma", "Delta"];
    const res = parseWithSchema(JSON.stringify(payload), diagnosticQuizSchema);
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.errorSummary).toContain("distinct");
    }
  });

  it("rejects out-of-bounds conceptIndex and duplicate concept names", () => {
    const payload = buildValidDiagnosticPayload();
    payload.concepts[1]!.name = "big-o";
    payload.questions[0]!.conceptIndex = 9;
    const res = parseWithSchema(JSON.stringify(payload), diagnosticQuizSchema);
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.errorSummary).toContain("Duplicate concept");
      expect(res.errorSummary).toContain("out of bounds");
    }
  });

  it("validates retest schema against exact target concept count", () => {
    const schema = createRetestQuizSchema(1);
    const valid = {
      questions: Array.from({ length: 3 }, (_, idx) => ({
        conceptIndex: 0,
        prompt: `Retest stem ${idx + 1} checking core tradeoff?`,
        options: ["One", "Two", "Three", "Four"],
        correctIndex: 0,
        explanation: "Grounded rationale explaining the correct choice.",
        sourceQuote: "Asymptotic notation describes how an algorithm grows.",
      })),
    };
    expect(parseWithSchema(JSON.stringify(valid), schema).ok).toBe(true);

    const invalid = {
      questions: valid.questions.map((q) => ({ ...q, conceptIndex: 1 })),
    };
    expect(parseWithSchema(JSON.stringify(invalid), schema).ok).toBe(false);
  });
});