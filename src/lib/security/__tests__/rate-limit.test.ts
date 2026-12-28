import { beforeEach, describe, expect, it } from "vitest";
import { checkRateLimit, resetRateLimitStore } from "../rate-limit";

describe("sliding-window rate limiter", () => {
  beforeEach(() => {
    resetRateLimitStore();
  });

  it("allows requests up to limit, then returns retryAfterSeconds, then recovers after window", () => {
    const rule = { limit: 2, windowMs: 60_000 };
    const start = 1_000_000;

    expect(
      checkRateLimit({ bucket: "quiz_gen", key: "s1:ip1", now: start, ruleOverride: rule }),
    ).toMatchObject({ allowed: true, remaining: 1 });

    expect(
      checkRateLimit({ bucket: "quiz_gen", key: "s1:ip1", now: start + 1_000, ruleOverride: rule }),
    ).toMatchObject({ allowed: true, remaining: 0 });

    const blocked = checkRateLimit({
      bucket: "quiz_gen",
      key: "s1:ip1",
      now: start + 2_000,
      ruleOverride: rule,
    });
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBe(58);

    // Different key stays isolated
    expect(
      checkRateLimit({ bucket: "quiz_gen", key: "s2:ip2", now: start + 2_000, ruleOverride: rule }).allowed,
    ).toBe(true);

    // After window slides past first request, slot frees up
    expect(
      checkRateLimit({ bucket: "quiz_gen", key: "s1:ip1", now: start + 61_000, ruleOverride: rule }).allowed,
    ).toBe(true);
  });
});