import { describe, expect, it, vi } from "vitest";
import { SAMPLE_STUDY_MATERIALS } from "@/lib/domain/samples";
import {
  generateDiagnosticQuiz,
  generateRetestQuiz,
  LlmGatewayError,
  parseOpenAiSseStream,
  streamSocraticHint,
} from "../client";

const SOURCE = SAMPLE_STUDY_MATERIALS[2]!.content;

function makeValidQuizJson(sourceQuote: string): string {
  return JSON.stringify({
    title: "Algorithms Diagnostic",
    concepts: [
      { name: "Big-O", summary: "Measures asymptotic upper bound growth rate." },
      { name: "Hash Tables", summary: "Provides average constant-time lookup." },
      { name: "BST", summary: "Ordered tree supporting logarithmic search when balanced." },
    ],
    questions: Array.from({ length: 5 }, (_, idx) => ({
      conceptIndex: idx % 3,
      prompt: `Question ${idx + 1}: which invariant holds in this structure?`,
      options: ["First option", "Second option", "Third option", "Fourth option"],
      correctIndex: idx % 4,
      explanation: "Grounded explanation matching the reference study text.",
      sourceQuote,
    })),
  });
}

function jsonResponse(content: string, status = 200): Response {
  return new Response(
    JSON.stringify({ choices: [{ message: { content } }] }),
    { status, headers: { "Content-Type": "application/json" } },
  );
}

describe("LLM mock mode", () => {
  it("generates fully grounded quizzes and non-leaking hints for all 3 samples", async () => {
    for (const sample of SAMPLE_STUDY_MATERIALS) {
      const result = await generateDiagnosticQuiz(
        { sourceText: sample.content, language: sample.language },
        { mockMode: true },
      );
      expect(result.data.concepts.length).toBeGreaterThanOrEqual(3);
      expect(result.data.questions.length).toBeGreaterThanOrEqual(5);
      expect(result.quoteVerifications.every(Boolean)).toBe(true);

      const retest = await generateRetestQuiz(
        {
          sourceText: sample.content,
          language: sample.language,
          targetConcepts: [
            { name: "Target", summary: "Summary", status: "misconception" },
          ],
          priorStems: result.data.questions.map((q) => q.prompt),
        },
        { mockMode: true },
      );
      expect(retest.data.questions.length).toBeGreaterThanOrEqual(3);
      expect(retest.quoteVerifications.every(Boolean)).toBe(true);

      const firstQ = result.data.questions[0]!;
      const wrongIndex = (firstQ.correctIndex + 1) % 4;
      const correctLetter = ["A", "B", "C", "D"][firstQ.correctIndex]!;
      let streamed = "";
      for await (const chunk of streamSocraticHint(
        {
          language: sample.language,
          stage: 1,
          questionPrompt: firstQ.prompt,
          options: firstQ.options,
          selectedWrongIndex: wrongIndex,
          correctIndex: firstQ.correctIndex,
          conceptName: result.data.concepts[firstQ.conceptIndex]!.name,
          sourceQuote: firstQ.sourceQuote,
        },
        { mockMode: true },
      )) {
        streamed += chunk;
      }
      expect(streamed.length).toBeGreaterThan(20);
      expect(streamed).not.toContain(`Option ${correctLetter}`);
      expect(streamed).not.toContain(`Pilihan ${correctLetter}`);
    }
  });
});

describe("LLM guardrail pipeline (repair + fallback)", () => {
  const realQuote =
    "If the load factor grows too large without resizing and rehashing, performance degrades toward O(n) in the worst case.";

  it("strips markdown fences and succeeds on first attempt", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        jsonResponse(`\`\`\`json\n${makeValidQuizJson(realQuote)}\n\`\`\``),
      );

    const res = await generateDiagnosticQuiz(
      { sourceText: SOURCE, language: "en" },
      {
        mockMode: false,
        baseUrl: "https://gateway.example/v1",
        apiKey: "test-key",
        primaryModel: "primary-model",
        fallbackModel: "fallback-model",
        fetchImpl: fetchMock,
      },
    );

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(res.repaired).toBe(false);
    expect(res.usedFallback).toBe(false);
    expect(res.modelUsed).toBe("primary-model");
    expect(res.quoteVerifications.every(Boolean)).toBe(true);
  });

  it("runs 1x repair retry when >50% of sourceQuotes fail grounding", async () => {
    const hallucinated =
      "Quantum entanglement completely replaces hash functions inside distributed silicon kernels.";
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse(makeValidQuizJson(hallucinated)))
      .mockResolvedValueOnce(jsonResponse(makeValidQuizJson(realQuote)));

    const res = await generateDiagnosticQuiz(
      { sourceText: SOURCE, language: "en" },
      {
        mockMode: false,
        baseUrl: "https://gateway.example/v1",
        apiKey: "test-key",
        primaryModel: "primary-model",
        fallbackModel: "fallback-model",
        fetchImpl: fetchMock,
      },
    );

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(res.repaired).toBe(true);
    expect(res.usedFallback).toBe(false);
  });

  it("falls back automatically when primary model returns HTTP 500", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response("server error", { status: 500 }))
      .mockResolvedValueOnce(jsonResponse(makeValidQuizJson(realQuote)));

    const res = await generateDiagnosticQuiz(
      { sourceText: SOURCE, language: "en" },
      {
        mockMode: false,
        baseUrl: "https://gateway.example/v1",
        apiKey: "test-key",
        primaryModel: "primary-model",
        fallbackModel: "fallback-model",
        fetchImpl: fetchMock,
      },
    );

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(res.usedFallback).toBe(true);
    expect(res.modelUsed).toBe("fallback-model");
  });

  it("throws LlmGatewayError(502) when both primary and fallback fail", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response("rate limited", { status: 429 }));

    await expect(
      generateDiagnosticQuiz(
        { sourceText: SOURCE, language: "en" },
        {
          mockMode: false,
          baseUrl: "https://gateway.example/v1",
          apiKey: "test-key",
          primaryModel: "primary-model",
          fallbackModel: "fallback-model",
          fetchImpl: fetchMock,
        },
      ),
    ).rejects.toThrow(LlmGatewayError);
  });
});

describe("parseOpenAiSseStream", () => {
  it("handles split TCP chunks and trailing data line without newline", async () => {
    const encoder = new TextEncoder();
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(
          encoder.encode('data: {"choices":[{"delta":{"content":"Hel"}}]}\n\n'),
        );
        controller.enqueue(
          encoder.encode('data: {"choices":[{"delta":{"content":"lo ' ),
        );
        controller.enqueue(
          encoder.encode('world"}}]}\n\ndata: {"choices":[{"delta":{"content":"!"}}]}'),
        );
        controller.close();
      },
    });

    const parts: string[] = [];
    for await (const delta of parseOpenAiSseStream(stream)) {
      parts.push(delta);
    }
    expect(parts.join("")).toBe("Hello world!");
  });
});