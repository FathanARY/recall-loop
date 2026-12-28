import {
  cleanSourceText,
  MAX_PDF_BYTES,
  MAX_SOURCE_CHARS,
  MIN_PDF_CHARS,
} from "@/lib/domain/language";

export const SCANNED_PDF_ERROR =
  "Scanned or image-only PDFs are not supported yet — please paste the text or upload a text-based PDF.";

export class PdfValidationError extends Error {
  public readonly statusCode: number;

  constructor(message: string, statusCode: number = 400) {
    super(message);
    this.name = "PdfValidationError";
    this.statusCode = statusCode;
  }
}

export function hasPdfMagicBytes(bytes: Uint8Array): boolean {
  // "%PDF-" in ASCII
  return (
    bytes.length >= 5 &&
    bytes[0] === 0x25 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x44 &&
    bytes[3] === 0x46 &&
    bytes[4] === 0x2d
  );
}

export function validatePdfFileMeta(file: {
  name: string;
  type: string;
  size: number;
}): void {
  if (file.size <= 0) {
    throw new PdfValidationError("Uploaded PDF file is empty.");
  }

  if (file.size > MAX_PDF_BYTES) {
    throw new PdfValidationError("PDF file exceeds the 5 MB limit.", 413);
  }

  const lowerName = file.name.toLowerCase();
  const isPdfMime = file.type === "application/pdf" || file.type === "";
  if (!lowerName.endsWith(".pdf") || !isPdfMime) {
    throw new PdfValidationError(
      "Only standard .pdf files (application/pdf) are supported.",
      400,
    );
  }
}

export interface ExtractedPdfResult {
  text: string;
  pageCount: number;
}

export async function extractValidatedPdfText(
  bytes: Uint8Array,
): Promise<ExtractedPdfResult> {
  if (!hasPdfMagicBytes(bytes)) {
    throw new PdfValidationError(
      "File does not appear to be a valid PDF document (missing %PDF- header).",
      400,
    );
  }

  const { extractText } = await import("unpdf");

  let result: { totalPages: number; text: string };
  try {
    result = await extractText(bytes.slice(), { mergePages: true });
  } catch {
    throw new PdfValidationError(
      "Could not parse this PDF file. Please verify it is not encrypted or corrupted, or paste the text directly.",
      400,
    );
  }

  const cleaned = cleanSourceText(result.text);
  const meaningfulChars = cleaned.replace(/\s+/g, "").length;

  if (meaningfulChars < MIN_PDF_CHARS) {
    throw new PdfValidationError(SCANNED_PDF_ERROR, 400);
  }

  if (cleaned.length > MAX_SOURCE_CHARS) {
    throw new PdfValidationError(
      `Extracted PDF text exceeds ${MAX_SOURCE_CHARS.toLocaleString()} characters (found ${cleaned.length.toLocaleString()}). Please upload a shorter excerpt or paste the section you want to study.`,
      400,
    );
  }

  return {
    text: cleaned,
    pageCount: result.totalPages,
  };
}