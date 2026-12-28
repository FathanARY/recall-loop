import { evaluateBatchGrounding } from "@/lib/domain/grounding";
import type { StudyLanguage } from "@/lib/domain/language";
import type { z } from "zod";
import {
  generateMockDiagnosticQuiz,
  generateMockRetestQuiz,
  streamMockSocraticHint,
} from "./mock";
import {
  buildDiagnosticQuizMessages,
  buildRepairMessages,
  buildRetestQuizMessages,
  buildSocraticHintMessages,
  type ChatMessage,
} from "./prompts";
import {
  createRetestQuizSchema,
  diagnosticQuizSchema,
  parseWithSchema,
  type GeneratedDiagnosticQuiz,
  type GeneratedQuestion,
  type GeneratedRetestQuiz,
} from "./schemas";

export const DEFAULT_PRIMARY_MODEL = "deepseek-ai/deepseek-v4.1-flash-1214";
export const DEFAULT_FALLBACK_MODEL = "zai-org/glm-5.3-flash";
export const DEFAULT_TERTIARY_MODEL = "deepseek-ai/deepseek-v4.1-flash-1017";
const REQUEST_TIMEOUT_MS = 25_000;

export interface LlmConfig {
  baseUrl: string;
  apiKey: string;
  primaryModel: string;
  fallbackModel: string;
  tertiaryModel?: string;
  mockMode: boolean;
  fetchImpl: typeof fetch;
  timeoutMs: number;
}

export class LlmGatewayError extends Error {
  public readonly statusCode: number;

  constructor(message: string, statusCode: number = 502) {
    super(message);
    this.name = "LlmGatewayError";
    this.statusCode = statusCode;
  }
}

export function resolveLlmConfig(
  overrides?: Partial<LlmConfig>,
): LlmConfig {
  const mockMode =
    overrides?.mockMode ?? process.env.LLM_MOCK_MODE?.toLowerCase() === "true";

  return {
    baseUrl: (overrides?.baseUrl ?? process.env.LLM_BASE_URL ?? "").replace(
      /\/+$/,
      "",
    ),
    apiKey: overrides?.apiKey ?? process.env.LLM_API_KEY ?? "",
    primaryModel:
      overrides?.primaryModel ??
      process.env.LLM_MODEL ??
      DEFAULT_PRIMARY_MODEL,
    fallbackModel:
      overrides?.fallbackModel ??
      process.env.LLM_FALLBACK_MODEL ??
      DEFAULT_FALLBACK_MODEL,
    tertiaryModel:
      overrides?.tertiaryModel ??
      process.env.LLM_TERTIARY_MODEL ??
      undefined,
    mockMode,
    fetchImpl: overrides?.fetchImpl ?? fetch,
    timeoutMs: overrides?.timeoutMs ?? REQUEST_TIMEOUT_MS,
  };
}

function assertLiveCredentials(config: LlmConfig): void {
  if (!config.baseUrl || !config.apiKey) {
    throw new LlmGatewayError(
      "LLM gateway is not configured. Set LLM_BASE_URL and LLM_API_KEY, or enable LLM_MOCK_MODE=true.",
      502,
    );
  }
}

interface ChatCompletionPayload {
  choices?: Array<{
    message?: { content?: string | null };
    delta?: { content?: string | null };
  }>;
}

async function callChatCompletion(
  config: LlmConfig,
  model: string,
  messages: readonly ChatMessage[],
  temperature: number,
): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), config.timeoutMs);

  try {
    const response = await config.fetchImpl(
      `${config.baseUrl}/chat/completions`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${config.apiKey}`,
        },
        body: JSON.stringify({
          model,
          messages,
          temperature,
          stream: false,
          reasoning_effort: "none",
        }),
        signal: controller.signal,
      },
    );

    if (!response.ok) {
      throw new LlmGatewayError(
        `Model "${model}" returned HTTP ${response.status}.`,
        response.status === 429 || response.status >= 500 ? 502 : response.status,
      );
    }

    const payload = (await response.json()) as ChatCompletionPayload;
    const content = payload.choices?.[0]?.message?.content;
    if (typeof content !== "string" || content.trim().length === 0) {
      throw new LlmGatewayError(`Model "${model}" returned an empty message.`);
    }
    return content;
  } catch (error) {
    if (error instanceof LlmGatewayError) throw error;
    if (error instanceof Error && error.name === "AbortError") {
      throw new LlmGatewayError(
        `Model "${model}" timed out after ${config.timeoutMs}ms.`,
      );
    }
    const message = error instanceof Error ? error.message : "Network error";
    throw new LlmGatewayError(`Failed to reach LLM gateway: ${message}`);
  } finally {
    clearTimeout(timer);
  }
}

export interface StructuredResult<T> {
  data: T;
  modelUsed: string;
  quoteVerifications: boolean[];
  repaired: boolean;
  usedFallback: boolean;
}

async function executeStructuredPipeline<
  T extends { questions: GeneratedQuestion[] },
>(params: {
  config: LlmConfig;
  messages: readonly ChatMessage[];
  schema: z.ZodType<T>;
  sourceText: string;
}): Promise<StructuredResult<T>> {
  assertLiveCredentials(params.config);

  const attemptValidation = (
    rawOutput: string,
  ):
    | { ok: true; data: T; quoteVerifications: boolean[] }
    | { ok: false; errorSummary: string } => {
    const parsed = parseWithSchema(rawOutput, params.schema);
    if (!parsed.ok) {
      return parsed;
    }

    const grounding = evaluateBatchGrounding(
      parsed.data.questions.map((question) => question.sourceQuote),
      params.sourceText,
    );

    if (grounding.shouldRepair) {
      return {
        ok: false,
        errorSummary: `Only ${grounding.verifiedCount}/${grounding.totalCount} sourceQuotes matched <study_material>. Copy every sourceQuote verbatim from the source text.`,
      };
    }

    return {
      ok: true,
      data: parsed.data,
      quoteVerifications: grounding.results.map((result) => result.verified),
    };
  };

  const errors: string[] = [];
  let repaired = false;

  // Step 1: Primary model + 1x error-aware repair retry on validation/grounding failure
  try {
    const firstRaw = await callChatCompletion(
      params.config,
      params.config.primaryModel,
      params.messages,
      0.3,
    );
    const firstCheck = attemptValidation(firstRaw);
    if (firstCheck.ok) {
      return {
        data: firstCheck.data,
        modelUsed: params.config.primaryModel,
        quoteVerifications: firstCheck.quoteVerifications,
        repaired: false,
        usedFallback: false,
      };
    }

    repaired = true;
    const repairMessages = buildRepairMessages({
      originalMessages: params.messages,
      rawOutput: firstRaw,
      errorSummary: firstCheck.errorSummary,
    });
    const repairedRaw = await callChatCompletion(
      params.config,
      params.config.primaryModel,
      repairMessages,
      0.1,
    );
    const repairedCheck = attemptValidation(repairedRaw);
    if (repairedCheck.ok) {
      return {
        data: repairedCheck.data,
        modelUsed: params.config.primaryModel,
        quoteVerifications: repairedCheck.quoteVerifications,
        repaired: true,
        usedFallback: false,
      };
    }
    errors.push(`primary repair failed: ${repairedCheck.errorSummary}`);
  } catch (error) {
    errors.push(
      `primary failed: ${error instanceof Error ? error.message : "unknown error"}`,
    );
  }

  // Step 2: Automatic fallback model (and optional tertiary backup)
  const fallbackModels = [
    params.config.fallbackModel,
    params.config.tertiaryModel,
  ].filter(
    (model): model is string =>
      typeof model === "string" &&
      model.trim().length > 0 &&
      model !== params.config.primaryModel,
  );

  for (const model of fallbackModels) {
    try {
      const fallbackRaw = await callChatCompletion(
        params.config,
        model,
        params.messages,
        0.2,
      );
      const fallbackCheck = attemptValidation(fallbackRaw);
      if (fallbackCheck.ok) {
        return {
          data: fallbackCheck.data,
          modelUsed: model,
          quoteVerifications: fallbackCheck.quoteVerifications,
          repaired,
          usedFallback: true,
        };
      }
      errors.push(`${model} failed validation: ${fallbackCheck.errorSummary}`);
    } catch (error) {
      errors.push(
        `${model} failed: ${error instanceof Error ? error.message : "unknown error"}`,
      );
    }
  }

  throw new LlmGatewayError(
    `Unable to generate a valid grounded quiz after retry and fallback. (${errors.join(" | ")})`,
    502,
  );
}

export async function generateDiagnosticQuiz(
  params: {
    sourceText: string;
    language: StudyLanguage;
    titleHint?: string;
  },
  configOverrides?: Partial<LlmConfig>,
): Promise<StructuredResult<GeneratedDiagnosticQuiz>> {
  const config = resolveLlmConfig(configOverrides);

  if (config.mockMode) {
    const mockData = generateMockDiagnosticQuiz(params);
    const grounding = evaluateBatchGrounding(
      mockData.questions.map((question) => question.sourceQuote),
      params.sourceText,
    );
    return {
      data: mockData,
      modelUsed: "mock-deterministic",
      quoteVerifications: grounding.results.map((result) => result.verified),
      repaired: false,
      usedFallback: false,
    };
  }

  return executeStructuredPipeline({
    config,
    messages: buildDiagnosticQuizMessages(params),
    schema: diagnosticQuizSchema,
    sourceText: params.sourceText,
  });
}

export async function generateRetestQuiz(
  params: {
    sourceText: string;
    language: StudyLanguage;
    targetConcepts: readonly { name: string; summary: string; status: string }[];
    priorStems: readonly string[];
  },
  configOverrides?: Partial<LlmConfig>,
): Promise<StructuredResult<GeneratedRetestQuiz>> {
  const config = resolveLlmConfig(configOverrides);

  if (config.mockMode) {
    const mockData = generateMockRetestQuiz(params);
    const grounding = evaluateBatchGrounding(
      mockData.questions.map((question) => question.sourceQuote),
      params.sourceText,
    );
    return {
      data: mockData,
      modelUsed: "mock-deterministic",
      quoteVerifications: grounding.results.map((result) => result.verified),
      repaired: false,
      usedFallback: false,
    };
  }

  return executeStructuredPipeline({
    config,
    messages: buildRetestQuizMessages(params),
    schema: createRetestQuizSchema(params.targetConcepts.length),
    sourceText: params.sourceText,
  });
}

/**
 * Parses an OpenAI-compatible Server-Sent Events body stream into raw text deltas.
 */
export async function* parseOpenAiSseStream(
  body: ReadableStream<Uint8Array>,
): AsyncGenerator<string> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() ?? "";

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith("data:")) continue;
        const dataStr = trimmed.slice(5).trim();
        if (!dataStr || dataStr === "[DONE]") continue;

        try {
          const parsed = JSON.parse(dataStr) as ChatCompletionPayload;
          const delta = parsed.choices?.[0]?.delta?.content;
          if (typeof delta === "string" && delta.length > 0) {
            yield delta;
          }
        } catch {
          // Ignore malformed keepalive or partial comment frames
        }
      }
    }

    const trailing = buffer.trim();
    if (trailing.startsWith("data:")) {
      const dataStr = trailing.slice(5).trim();
      if (dataStr && dataStr !== "[DONE]") {
        try {
          const parsed = JSON.parse(dataStr) as ChatCompletionPayload;
          const delta = parsed.choices?.[0]?.delta?.content;
          if (typeof delta === "string" && delta.length > 0) {
            yield delta;
          }
        } catch {
          // Ignore incomplete trailing frame
        }
      }
    }
  } finally {
    reader.releaseLock();
  }
}

export async function* streamSocraticHint(
  params: {
    language: StudyLanguage;
    stage: 1 | 2;
    questionPrompt: string;
    options: readonly string[];
    selectedWrongIndex: number;
    correctIndex: number;
    conceptName: string;
    sourceQuote: string;
  },
  configOverrides?: Partial<LlmConfig>,
): AsyncGenerator<string> {
  const config = resolveLlmConfig(configOverrides);

  if (config.mockMode) {
    yield* streamMockSocraticHint({
      language: params.language,
      stage: params.stage,
      conceptName: params.conceptName,
      options: params.options,
      selectedWrongIndex: params.selectedWrongIndex,
      sourceQuote: params.sourceQuote,
    });
    return;
  }

  assertLiveCredentials(config);

  const messages = buildSocraticHintMessages(params);
  const models = [config.primaryModel, config.fallbackModel].filter(
    (model, idx, arr) => model.trim().length > 0 && arr.indexOf(model) === idx,
  );

  let lastError: Error | null = null;

  for (const model of models) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), config.timeoutMs);
    let yieldedAny = false;

    try {
      const response = await config.fetchImpl(
        `${config.baseUrl}/chat/completions`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${config.apiKey}`,
          },
          body: JSON.stringify({
            model,
            messages,
            temperature: 0.4,
            stream: true,
            reasoning_effort: "none",
          }),
          signal: controller.signal,
        },
      );

      if (!response.ok || !response.body) {
        throw new LlmGatewayError(
          `Hint stream model "${model}" returned HTTP ${response.status}.`,
        );
      }

      for await (const delta of parseOpenAiSseStream(response.body)) {
        yieldedAny = true;
        yield delta;
      }
      return;
    } catch (error) {
      lastError = error instanceof Error ? error : new Error("Stream error");
      // Once tokens have reached the client, avoid splicing a second model mid-sentence
      if (yieldedAny) {
        throw new LlmGatewayError(
          `Hint stream interrupted mid-response: ${lastError.message}`,
        );
      }
    } finally {
      clearTimeout(timer);
    }
  }

  throw new LlmGatewayError(
    `Unable to stream Socratic hint: ${lastError?.message ?? "unknown error"}`,
    502,
  );
}
