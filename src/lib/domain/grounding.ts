export interface QuoteVerificationResult {
  verified: boolean;
  matchType: "exact" | "fuzzy" | "none";
  tokenContainment: number;
  bigramContainment: number;
}

export interface BatchGroundingSummary {
  results: QuoteVerificationResult[];
  verifiedCount: number;
  totalCount: number;
  failedRatio: number;
  shouldRepair: boolean;
}

const MIN_NORMALIZED_QUOTE_LENGTH = 15;
const MIN_QUOTE_TOKENS = 3;
const MIN_FUZZY_TOKEN_CONTAINMENT = 0.85;
const MIN_FUZZY_BIGRAM_CONTAINMENT = 0.7;

export function normalizeForMatching(text: string): string {
  return text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\u2018\u2019\u201A\u201B]/g, "'")
    .replace(/[\u201C\u201D\u201E\u201F]/g, '"')
    .replace(/[\u2013\u2014\u2212]/g, "-")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokenize(normalizedText: string): string[] {
  if (!normalizedText) return [];
  return normalizedText.split(" ").filter((token) => token.length > 0);
}

function buildBigrams(tokens: readonly string[]): string[] {
  const bigrams: string[] = [];
  for (let i = 0; i < tokens.length - 1; i += 1) {
    const first = tokens[i];
    const second = tokens[i + 1];
    if (first && second) {
      bigrams.push(`${first} ${second}`);
    }
  }
  return bigrams;
}

function computeContainment(
  candidate: readonly string[],
  reference: ReadonlySet<string>,
): number {
  if (candidate.length === 0) return 0;
  let hits = 0;
  for (const item of candidate) {
    if (reference.has(item)) hits += 1;
  }
  return hits / candidate.length;
}

/**
 * Verifies whether a generated question's sourceQuote is grounded in sourceText.
 * Exact normalized substring matches pass immediately. Fuzzy matches require BOTH
 * high unigram containment (>= 85%) and high bigram containment (>= 70%) so
 * hallucinated sentences reusing common stopwords are rejected.
 */
export function verifySourceQuote(
  sourceQuote: string,
  sourceText: string,
): QuoteVerificationResult {
  const normalizedQuote = normalizeForMatching(sourceQuote);
  const normalizedSource = normalizeForMatching(sourceText);

  if (
    normalizedQuote.length < MIN_NORMALIZED_QUOTE_LENGTH ||
    normalizedSource.length === 0
  ) {
    return {
      verified: false,
      matchType: "none",
      tokenContainment: 0,
      bigramContainment: 0,
    };
  }

  const quoteTokens = tokenize(normalizedQuote);
  if (quoteTokens.length < MIN_QUOTE_TOKENS) {
    return {
      verified: false,
      matchType: "none",
      tokenContainment: 0,
      bigramContainment: 0,
    };
  }

  if (normalizedSource.includes(normalizedQuote)) {
    return {
      verified: true,
      matchType: "exact",
      tokenContainment: 1,
      bigramContainment: 1,
    };
  }

  const sourceTokens = tokenize(normalizedSource);
  const sourceTokenSet = new Set(sourceTokens);
  const sourceBigramSet = new Set(buildBigrams(sourceTokens));
  const quoteBigrams = buildBigrams(quoteTokens);

  const tokenContainment = computeContainment(quoteTokens, sourceTokenSet);
  const bigramContainment = computeContainment(quoteBigrams, sourceBigramSet);

  const isFuzzyVerified =
    tokenContainment >= MIN_FUZZY_TOKEN_CONTAINMENT &&
    bigramContainment >= MIN_FUZZY_BIGRAM_CONTAINMENT;

  return {
    verified: isFuzzyVerified,
    matchType: isFuzzyVerified ? "fuzzy" : "none",
    tokenContainment,
    bigramContainment,
  };
}

export function evaluateBatchGrounding(
  sourceQuotes: readonly string[],
  sourceText: string,
): BatchGroundingSummary {
  const results = sourceQuotes.map((quote) =>
    verifySourceQuote(quote, sourceText),
  );
  const totalCount = results.length;
  const verifiedCount = results.filter((result) => result.verified).length;
  const failedRatio =
    totalCount === 0 ? 0 : (totalCount - verifiedCount) / totalCount;

  return {
    results,
    verifiedCount,
    totalCount,
    failedRatio,
    shouldRepair: totalCount > 0 && failedRatio > 0.5,
  };
}