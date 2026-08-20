import { createHmac, timingSafeEqual } from "node:crypto";

import { getSessionSecret } from "@/lib/server/env.server";

/**
 * Signed, single-use links for email confirmation and password resets.
 *
 * Nothing is stored in the database. Each link carries the account id, an
 * expiry and a signature that only the server can produce. The signature also
 * covers a "binding" value taken from the account's current state (its
 * verified flag, or its last-updated timestamp), so a link stops working the
 * moment it has been used once or the account changes.
 */

const VERIFY_TTL_MS = 24 * 60 * 60 * 1000;
const RESET_TTL_MS = 60 * 60 * 1000;

type Purpose = "verify_email" | "password_reset";

function sign(purpose: Purpose, userId: string, expiresAt: number, binding: string): string {
  return createHmac("sha256", getSessionSecret())
    .update([purpose, userId, String(expiresAt), binding].join("|"))
    .digest("base64url");
}

function encode(purpose: Purpose, userId: string, ttlMs: number, binding: string): string {
  const expiresAt = Date.now() + ttlMs;
  return [userId, expiresAt, sign(purpose, userId, expiresAt, binding)].join(".");
}

export function createVerificationToken(userId: string): string {
  return encode("verify_email", userId, VERIFY_TTL_MS, "unverified");
}

export function createPasswordResetToken(userId: string, updatedAt: string): string {
  return encode("password_reset", userId, RESET_TTL_MS, updatedAt);
}

export type TokenCheck = { valid: true; userId: string } | { valid: false };

export function readToken(purpose: Purpose, token: string, binding: string): TokenCheck {
  const parts = token.split(".");
  const [userId, expiryPart, signature] = parts;
  if (!userId || !expiryPart || !signature) return { valid: false };

  const expiresAt = Number(expiryPart);
  if (!Number.isFinite(expiresAt) || expiresAt <= Date.now()) return { valid: false };

  const expected = Buffer.from(sign(purpose, userId, expiresAt, binding));
  const provided = Buffer.from(signature);
  if (expected.length !== provided.length) return { valid: false };
  if (!timingSafeEqual(expected, provided)) return { valid: false };

  return { valid: true, userId };
}

/** Only the id is needed before the account state is known. */
export function peekTokenUserId(token: string): string | undefined {
  const id = token.split(".")[0];
  return id && id.length > 0 ? id : undefined;
}
