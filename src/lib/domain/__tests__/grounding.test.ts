import { describe, expect, it } from "vitest";
import { evaluateBatchGrounding, verifySourceQuote } from "../grounding";

const SOURCE = `Reaksi gelap atau siklus Calvin berlangsung di stroma kloroplas dan tidak membutuhkan cahaya secara langsung, namun sangat bergantung pada pasokan ATP dan NADPH dari reaksi terang. Tahap fiksasi karbon menggunakan enzim RuBisCO untuk mengikat CO2 ke senyawa RuBP (5 karbon).`;

describe("verifySourceQuote", () => {
  it("verifies exact verbatim quotes", () => {
    const res = verifySourceQuote(
      "siklus Calvin berlangsung di stroma kloroplas dan tidak membutuhkan cahaya secara langsung",
      SOURCE,
    );
    expect(res.verified).toBe(true);
    expect(res.matchType).toBe("exact");
  });

  it("tolerates casing, punctuation, curly quotes, and whitespace differences", () => {
    const res = verifySourceQuote(
      "  SIKLUS  CALVIN\nberlangsung di “stroma kloroplas”, dan tidak membutuhkan cahaya secara langsung! ",
      SOURCE,
    );
    expect(res.verified).toBe(true);
    expect(res.matchType).toBe("exact");
  });

  it("accepts minor wording variance with high token and bigram containment", () => {
    const res = verifySourceQuote(
      "Reaksi gelap atau siklus Calvin berlangsung di stroma kloroplas dan tidak membutuhkan cahaya langsung namun sangat bergantung pada pasokan ATP dan NADPH dari reaksi terang",
      SOURCE,
    );
    expect(res.verified).toBe(true);
    expect(["exact", "fuzzy"]).toContain(res.matchType);
  });

  it("rejects hallucinated quotes that do not appear in source text", () => {
    const res = verifySourceQuote(
      "Mitokondria selalu menghasilkan etanol secara langsung dari sinar ultraviolet di dalam inti sel",
      SOURCE,
    );
    expect(res.verified).toBe(false);
    expect(res.matchType).toBe("none");
  });

  it("rejects overly short fragments", () => {
    expect(verifySourceQuote("siklus calvin", SOURCE).verified).toBe(false);
  });
});

describe("evaluateBatchGrounding", () => {
  it("triggers repair when more than 50% of quotes fail grounding", () => {
    const summary = evaluateBatchGrounding(
      [
        "Reaksi gelap atau siklus Calvin berlangsung di stroma kloroplas",
        "Kalimat halusinasi pertama yang tidak pernah ada di dalam sumber belajar",
        "Kalimat halusinasi kedua yang mengarang fakta berbeda tentang sel hewan",
      ],
      SOURCE,
    );
    expect(summary.verifiedCount).toBe(1);
    expect(summary.totalCount).toBe(3);
    expect(summary.shouldRepair).toBe(true);
  });

  it("does not trigger repair when at least half of quotes pass", () => {
    const summary = evaluateBatchGrounding(
      [
        "Reaksi gelap atau siklus Calvin berlangsung di stroma kloroplas",
        "Kalimat halusinasi pertama yang tidak pernah ada di dalam sumber belajar",
      ],
      SOURCE,
    );
    expect(summary.verifiedCount).toBe(1);
    expect(summary.shouldRepair).toBe(false);
  });
});