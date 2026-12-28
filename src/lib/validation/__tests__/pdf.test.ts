import { describe, expect, it } from "vitest";
import { MAX_PDF_BYTES } from "@/lib/domain/language";
import {
  extractValidatedPdfText,
  hasPdfMagicBytes,
  PdfValidationError,
  validatePdfFileMeta,
} from "../pdf";

describe("PDF validation guards", () => {
  it("detects valid %PDF- magic bytes and rejects spoofed files", () => {
    expect(hasPdfMagicBytes(new TextEncoder().encode("%PDF-1.7\n"))).toBe(true);
    expect(hasPdfMagicBytes(new TextEncoder().encode("PK\x03\x04zip"))).toBe(
      false,
    );
    expect(hasPdfMagicBytes(new Uint8Array([0x25, 0x50]))).toBe(false);
  });

  it("enforces non-empty, .pdf extension, MIME type, and 5 MB limit", () => {
    expect(() =>
      validatePdfFileMeta({
        name: "notes.pdf",
        type: "application/pdf",
        size: 1024,
      }),
    ).not.toThrow();

    expect(() =>
      validatePdfFileMeta({
        name: "notes.pdf",
        type: "application/pdf",
        size: 0,
      }),
    ).toThrow(PdfValidationError);

    expect(() =>
      validatePdfFileMeta({
        name: "big.pdf",
        type: "application/pdf",
        size: MAX_PDF_BYTES + 1,
      }),
    ).toThrow(PdfValidationError);

    expect(() =>
      validatePdfFileMeta({
        name: "notes.txt",
        type: "text/plain",
        size: 512,
      }),
    ).toThrow(PdfValidationError);
  });

  it("rejects non-PDF byte streams before calling parser", async () => {
    await expect(
      extractValidatedPdfText(new TextEncoder().encode("not a pdf file")),
    ).rejects.toThrow("valid PDF");
  });
});