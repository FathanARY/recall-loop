import { describe, expect, it } from "vitest";
import {
  cleanSourceText,
  detectLanguage,
  MAX_SOURCE_CHARS,
  MIN_SOURCE_CHARS,
  validateSourceTextBounds,
} from "../language";
import { SAMPLE_STUDY_MATERIALS } from "../samples";

describe("detectLanguage", () => {
  it("detects exact expected language for all built-in samples", () => {
    for (const sample of SAMPLE_STUDY_MATERIALS) {
      expect(detectLanguage(sample.content)).toBe(sample.language);
      expect(validateSourceTextBounds(sample.content).ok).toBe(true);
    }
  });

  it("classifies custom Indonesian and English notes accurately", () => {
    expect(
      detectLanguage(
        "Perubahan energi dalam reaksi kimia dapat terjadi karena sistem menyerap atau melepaskan kalor ke lingkungan.",
      ),
    ).toBe("id");
    expect(
      detectLanguage(
        "The compiler transforms source code into an abstract syntax tree before optimizing intermediate bytecode.",
      ),
    ).toBe("en");
  });
});

describe("cleanSourceText and bounds validation", () => {
  it("strips null bytes and collapses excessive whitespace and blank lines", () => {
    const cleaned = cleanSourceText("Line 1\u0000   here\r\n\r\n\r\n\r\nLine 2   ");
    expect(cleaned).toBe("Line 1 here\n\nLine 2");
  });

  it("rejects text below min and above max bounds", () => {
    expect(validateSourceTextBounds("short notes").ok).toBe(false);
    expect(validateSourceTextBounds("a".repeat(MIN_SOURCE_CHARS)).ok).toBe(true);
    expect(validateSourceTextBounds("a".repeat(MAX_SOURCE_CHARS + 1)).ok).toBe(
      false,
    );
  });
});