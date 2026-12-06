// Server only: a fixed-window counter kept in the server's memory.

interface Window {
  count: number;
  /** When the window ends (ms since the epoch). */
  resetAt: number;
}

/** Past this many keys, windows that are over are swept out, so the map cannot grow without end. */
const SWEEP_AT = 5000;

/**
 * Counts what happens per key (an IP address, an email address) and says whether one more
 * is allowed: at most `limit` in any `windowMs`. Each call that is allowed is counted.
 *
 * It lives in memory, so it is per server instance and starts again on a cold start: on a
 * host that runs several instances a determined sender gets a few times the limit. That is
 * still a ceiling instead of none, at no cost and with no account. A limit shared by every
 * instance needs a store (Vercel's firewall rate limiting, or Upstash Redis): see
 * docs/REVIEW_2026-12-06.md, 0.1.
 */
export function createRateLimit(limit: number, windowMs: number) {
  const windows = new Map<string, Window>();

  return function allow(key: string, now = Date.now()): boolean {
    if (windows.size > SWEEP_AT) {
      for (const [old, window] of windows) if (window.resetAt <= now) windows.delete(old);
    }

    const window = windows.get(key);
    if (!window || window.resetAt <= now) {
      windows.set(key, { count: 1, resetAt: now + windowMs });
      return true;
    }
    if (window.count >= limit) return false;
    window.count += 1;
    return true;
  };
}
