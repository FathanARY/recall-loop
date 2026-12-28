export type StudyLanguage = "id" | "en";

export const MIN_SOURCE_CHARS = 500;
export const MAX_SOURCE_CHARS = 25_000;
export const MIN_PDF_CHARS = 300;
export const MAX_PDF_BYTES = 5 * 1024 * 1024;

const INDONESIAN_MARKERS = new Set([
  "yang",
  "dan",
  "di",
  "ke",
  "dari",
  "untuk",
  "dengan",
  "pada",
  "adalah",
  "ini",
  "itu",
  "atau",
  "sebagai",
  "oleh",
  "dalam",
  "tidak",
  "dapat",
  "akan",
  "juga",
  "karena",
  "sehingga",
  "tersebut",
  "menjadi",
  "merupakan",
  "bahwa",
  "melalui",
  "antara",
  "ketika",
  "apabila",
  "saat",
  "lebih",
  "sangat",
]);

const ENGLISH_MARKERS = new Set([
  "the",
  "and",
  "of",
  "to",
  "in",
  "is",
  "are",
  "that",
  "for",
  "with",
  "as",
  "by",
  "on",
  "from",
  "this",
  "which",
  "or",
  "be",
  "an",
  "at",
  "not",
  "can",
  "will",
  "when",
  "because",
  "into",
  "their",
  "between",
  "through",
  "while",
  "however",
  "more",
]);

export function cleanSourceText(raw: string): string {
  return raw
    .replace(/\u0000/g, "")
    .replace(/\r\n?/g, "\n")
    .replace(/[^\S\n\t]+/g, " ")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export interface SourceTextValidation {
  ok: boolean;
  cleaned: string;
  error?: string;
}

export function validateSourceTextBounds(
  raw: string,
  minChars: number = MIN_SOURCE_CHARS,
): SourceTextValidation {
  const cleaned = cleanSourceText(raw);

  if (cleaned.length < minChars) {
    return {
      ok: false,
      cleaned,
      error: `Study notes must contain at least ${minChars.toLocaleString()} characters (currently ${cleaned.length.toLocaleString()}).`,
    };
  }

  if (cleaned.length > MAX_SOURCE_CHARS) {
    return {
      ok: false,
      cleaned,
      error: `Study notes must not exceed ${MAX_SOURCE_CHARS.toLocaleString()} characters (currently ${cleaned.length.toLocaleString()}).`,
    };
  }

  return { ok: true, cleaned };
}

export function detectLanguage(text: string): StudyLanguage {
  const tokens = text
    .toLowerCase()
    .split(/[^a-z]+/)
    .filter((token) => token.length >= 2);

  let idHits = 0;
  let enHits = 0;

  for (const token of tokens) {
    if (INDONESIAN_MARKERS.has(token)) idHits += 1;
    if (ENGLISH_MARKERS.has(token)) enHits += 1;
  }

  return idHits > enHits ? "id" : "en";
}