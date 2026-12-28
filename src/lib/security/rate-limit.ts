export type RateLimitBucket = "quiz_gen" | "hint";

interface BucketConfig {
  limit: number;
  windowMs: number;
}

export const RATE_LIMIT_RULES: Record<RateLimitBucket, BucketConfig> = {
  quiz_gen: { limit: 15, windowMs: 60 * 60 * 1000 },
  hint: { limit: 60, windowMs: 60 * 60 * 1000 },
};

const MAX_TRACKED_KEYS = 5_000;

declare global {
  var __recallLoopRateBuckets: Map<string, number[]> | undefined;
}

function getStore(): Map<string, number[]> {
  if (!globalThis.__recallLoopRateBuckets) {
    globalThis.__recallLoopRateBuckets = new Map<string, number[]>();
  }
  return globalThis.__recallLoopRateBuckets;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

export function checkRateLimit(params: {
  bucket: RateLimitBucket;
  key: string;
  now?: number;
  ruleOverride?: BucketConfig;
}): RateLimitResult {
  const store = getStore();
  const rule = params.ruleOverride ?? RATE_LIMIT_RULES[params.bucket];
  const now = params.now ?? Date.now();
  const cutoff = now - rule.windowMs;
  const fullKey = `${params.bucket}:${params.key}`;

  const existing = store.get(fullKey) ?? [];
  const active = existing.filter((timestamp) => timestamp > cutoff);

  if (active.length >= rule.limit) {
    const oldest = active[0] ?? now;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((oldest + rule.windowMs - now) / 1000),
    );
    store.set(fullKey, active);
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds,
    };
  }

  active.push(now);
  store.set(fullKey, active);

  // Opportunistic eviction so long-lived processes cannot grow unbounded
  if (store.size > MAX_TRACKED_KEYS) {
    for (const [entryKey, timestamps] of store.entries()) {
      if (timestamps.every((ts) => ts <= cutoff)) {
        store.delete(entryKey);
      }
      if (store.size <= MAX_TRACKED_KEYS * 0.8) break;
    }
  }

  return {
    allowed: true,
    remaining: Math.max(0, rule.limit - active.length),
    retryAfterSeconds: 0,
  };
}

export function resetRateLimitStore(): void {
  globalThis.__recallLoopRateBuckets?.clear();
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  return realIp || "unknown";
}