import "server-only";

/**
 * Fixed-window rate limiting.
 *
 * The limiter logic only talks to a `RateLimitStore`. Today that store is an
 * in-memory Map, which is fine for a single server / `next dev`, but on Vercel
 * every serverless instance has its own memory, so limits are per instance.
 *
 * To share limits across instances, implement `RateLimitStore` with Redis
 * (e.g. Upstash: `INCR key` + `PEXPIRE key windowMs NX`, then `PTTL key`)
 * and return it from `createStore()`. Nothing else has to change.
 */

export type RateLimitHit = {
  /** Requests counted in the current window, including this one. */
  count: number;
  /** Epoch ms when the current window ends. */
  resetAt: number;
};

export interface RateLimitStore {
  /** Counts one request for `key` and returns the window's running total. */
  increment(key: string, windowMs: number): Promise<RateLimitHit>;
  /** Forgets `key` (e.g. after a successful login). */
  reset(key: string): Promise<void>;
}

/** In-memory store. Expired windows are swept lazily so the Map can't grow forever. */
class MemoryStore implements RateLimitStore {
  private readonly hits = new Map<string, RateLimitHit>();
  private lastSweep = 0;

  async increment(key: string, windowMs: number): Promise<RateLimitHit> {
    const now = Date.now();
    this.sweep(now);

    const current = this.hits.get(key);
    if (!current || current.resetAt <= now) {
      const fresh = { count: 1, resetAt: now + windowMs };
      this.hits.set(key, fresh);
      return fresh;
    }
    current.count += 1;
    return current;
  }

  async reset(key: string): Promise<void> {
    this.hits.delete(key);
  }

  private sweep(now: number) {
    if (now - this.lastSweep < 60_000) return;
    this.lastSweep = now;
    for (const [key, hit] of this.hits) {
      if (hit.resetAt <= now) this.hits.delete(key);
    }
  }
}

function createStore(): RateLimitStore {
  return new MemoryStore();
}

// One store per server process, kept across hot reloads in development.
const globalForRateLimit = globalThis as unknown as { rateLimitStore?: RateLimitStore };
const store = globalForRateLimit.rateLimitStore ?? createStore();
if (process.env.NODE_ENV !== "production") globalForRateLimit.rateLimitStore = store;

export type RateLimitResult = {
  success: boolean;
  limit: number;
  remaining: number;
  /** Seconds until the window resets (0 when allowed). */
  retryAfter: number;
};

export type RateLimitRule = { limit: number; windowMs: number };

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

/** All limits in one place, so they're easy to review and tune. */
export const RATE_LIMITS = {
  /** Login attempts from one IP (any email). */
  loginIp: { limit: 20, windowMs: 15 * MINUTE },
  /** Login attempts against one email (from any IP). Reset on success. */
  loginEmail: { limit: 8, windowMs: 15 * MINUTE },
  /** New accounts from one IP. */
  register: { limit: 5, windowMs: HOUR },
  /** Inquiries sent by one user (any listing). */
  inquiryUser: { limit: 10, windowMs: HOUR },
  /** Inquiries sent from one IP (any user). */
  inquiryIp: { limit: 30, windowMs: HOUR },
  /** Listing reports filed by one user. */
  reportUser: { limit: 10, windowMs: HOUR },
  /** Listing reports filed from one IP. */
  reportIp: { limit: 20, windowMs: HOUR },
  /** Cloudinary upload signatures for one user (one per upload batch). */
  uploadSignature: { limit: 60, windowMs: 10 * MINUTE },
  /** View-counter pings from one IP (stops easy view inflation). */
  propertyView: { limit: 120, windowMs: 10 * MINUTE },
} as const satisfies Record<string, RateLimitRule>;

export type RateLimitName = keyof typeof RATE_LIMITS;

/** Counts one request for `name` + `identifier` and says whether it's allowed. */
export async function rateLimit(name: RateLimitName, identifier: string): Promise<RateLimitResult> {
  const rule = RATE_LIMITS[name];
  try {
    const hit = await store.increment(`${name}:${identifier}`, rule.windowMs);
    const success = hit.count <= rule.limit;
    return {
      success,
      limit: rule.limit,
      remaining: Math.max(0, rule.limit - hit.count),
      retryAfter: success ? 0 : Math.max(1, Math.ceil((hit.resetAt - Date.now()) / 1000)),
    };
  } catch (error) {
    // A broken store (e.g. Redis down) must not lock everyone out.
    console.error("[rate-limit] store error", error);
    return { success: true, limit: rule.limit, remaining: rule.limit, retryAfter: 0 };
  }
}

/** Checks several limits; the first one that fails wins. Every limit is counted. */
export async function rateLimitAll(
  checks: [RateLimitName, string][],
): Promise<RateLimitResult> {
  const results = await Promise.all(checks.map(([name, id]) => rateLimit(name, id)));
  return results.find((r) => !r.success) ?? results[0] ?? {
    success: true,
    limit: 0,
    remaining: 0,
    retryAfter: 0,
  };
}

export async function resetRateLimit(name: RateLimitName, identifier: string): Promise<void> {
  try {
    await store.reset(`${name}:${identifier}`);
  } catch (error) {
    console.error("[rate-limit] store error", error);
  }
}

/**
 * Best-effort client IP. On Vercel `x-forwarded-for` is set by the platform
 * (its first entry is the real client); elsewhere make sure your proxy sets it.
 */
export function getClientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  const first = forwarded?.split(",")[0]?.trim();
  if (first) return first.slice(0, 64);
  const real = headers.get("x-real-ip")?.trim();
  if (real) return real.slice(0, 64);
  return "unknown";
}

/** "Try again in 12 minutes." style hint for error messages. */
export function retryAfterText(seconds: number): string {
  if (seconds < 60) return `Please try again in ${seconds} second${seconds === 1 ? "" : "s"}.`;
  const minutes = Math.ceil(seconds / 60);
  return `Please try again in ${minutes} minute${minutes === 1 ? "" : "s"}.`;
}

/** Headers for a 429 response. */
export function rateLimitHeaders(result: RateLimitResult): Record<string, string> {
  return {
    "Retry-After": String(result.retryAfter),
    "X-RateLimit-Limit": String(result.limit),
    "X-RateLimit-Remaining": String(result.remaining),
  };
}
