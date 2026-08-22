/**
 * Server side rate limiting for authentication endpoints.
 *
 * This runs inside the Nitro node server process, which is the boundary that
 * actually receives the requests. It is not a frontend timer: a user cannot
 * skip it by reloading the page, clearing storage or calling the server
 * function directly.
 *
 * Scope and limitation: the counters live in the memory of one container. A
 * single container deployment (the current Docker + Coolify setup) is fully
 * covered. If the portal is ever scaled to several containers, this needs to
 * move to a shared store. That is recorded in the build report.
 *
 * Limits are deliberately short lived sliding windows so that an ordinary
 * person who mistypes a password is never locked out for long.
 */

export type RateLimitAction =
  | "login"
  | "register"
  | "forgot_password"
  | "password_reset"
  | "password_change"
  | "verification_resend"
  | "mfa_verify"
  | "mfa_setup";

type Limit = { max: number; windowMs: number };

const LIMITS: Record<RateLimitAction, Limit> = {
  login: { max: 10, windowMs: 10 * 60 * 1000 },
  register: { max: 5, windowMs: 60 * 60 * 1000 },
  forgot_password: { max: 5, windowMs: 30 * 60 * 1000 },
  password_reset: { max: 10, windowMs: 30 * 60 * 1000 },
  password_change: { max: 6, windowMs: 30 * 60 * 1000 },
  verification_resend: { max: 3, windowMs: 15 * 60 * 1000 },
  mfa_verify: { max: 8, windowMs: 5 * 60 * 1000 },
  mfa_setup: { max: 8, windowMs: 10 * 60 * 1000 },
};

const hits = new Map<string, number[]>();
let lastSweep = 0;

function sweep(now: number): void {
  if (now - lastSweep < 60_000) return;
  lastSweep = now;
  const longestWindow = Math.max(...Object.values(LIMITS).map((limit) => limit.windowMs));
  for (const [key, timestamps] of hits) {
    const kept = timestamps.filter((at) => now - at < longestWindow);
    if (kept.length === 0) hits.delete(key);
    else hits.set(key, kept);
  }
}

export type RateLimitVerdict = { allowed: true } | { allowed: false; retryAfterSeconds: number };

/**
 * Records an attempt against every supplied key (for example the client IP and
 * a hash of the submitted email) and reports whether it is allowed.
 */
export function consumeRateLimit(action: RateLimitAction, keys: string[]): RateLimitVerdict {
  const now = Date.now();
  sweep(now);
  const limit = LIMITS[action];
  let retryAfterSeconds = 0;

  for (const rawKey of keys) {
    const key = `${action}:${rawKey}`;
    const recent = (hits.get(key) ?? []).filter((at) => now - at < limit.windowMs);
    recent.push(now);
    hits.set(key, recent);
    if (recent.length > limit.max) {
      const oldest = recent[0] ?? now;
      retryAfterSeconds = Math.max(
        retryAfterSeconds,
        Math.ceil((limit.windowMs - (now - oldest)) / 1000),
      );
    }
  }

  if (retryAfterSeconds > 0) return { allowed: false, retryAfterSeconds };
  return { allowed: true };
}

/** Called after a successful attempt so honest users are not punished. */
export function resetRateLimit(action: RateLimitAction, keys: string[]): void {
  for (const rawKey of keys) hits.delete(`${action}:${rawKey}`);
}
