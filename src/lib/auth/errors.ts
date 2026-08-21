import type { ActionFailure, AuthErrorCode } from "./types";

/**
 * Every authentication failure the browser can ever see.
 *
 * Server code never returns a backend message, a stack trace or a PocketBase
 * error body. It picks one of these codes, and the matching sentence below is
 * what the person reads. That keeps error text consistent, keeps it written in
 * plain language, and makes sure a failure can never leak whether an email
 * address exists or how the backend is put together.
 */
const MESSAGES: Record<AuthErrorCode, string> = {
  invalid_input: "Please check the details you entered and try again.",
  invalid_credentials: "That email address and password do not match an account.",
  not_a_restaurant_account:
    "This account is not a restaurant account, so it cannot use the restaurant portal.",
  email_already_registered:
    "There is already an account with that email address. Try signing in instead.",
  email_not_verified: "Confirm your email address first. Check your inbox for the link we sent.",
  mfa_code_invalid: "That code is not right. Codes change every 30 seconds, so try the newest one.",
  mfa_challenge_expired: "That took too long. Enter your email address and password again.",
  mfa_not_enrolled: "This account has no authenticator app set up yet.",
  reset_token_invalid:
    "That password reset link has expired or has already been used. Ask for a new one.",
  verification_token_invalid:
    "That confirmation link has expired or has already been used. Ask for a new one.",
  rate_limited: "Too many attempts. Please wait a moment and try again.",
  not_signed_in: "You need to sign in again to do that.",
  forbidden: "You do not have permission to do that.",
  backend_unavailable: "We could not reach our servers. Please try again in a moment.",
  not_configured: "This feature is not switched on yet. Please contact support.",
  unexpected: "Something went wrong on our side. Please try again.",
};

/** Builds a failure result. `retryAfterSeconds` is only used for rate limits. */
export function failure(code: AuthErrorCode, retryAfterSeconds?: number): ActionFailure {
  return {
    ok: false,
    code,
    message: MESSAGES[code],
    ...(retryAfterSeconds !== undefined ? { retryAfterSeconds } : {}),
  };
}

/** Builds a failure that carries per-field messages for a form. */
export function invalidInput(fields: Record<string, string>): ActionFailure {
  return { ok: false, code: "invalid_input", message: MESSAGES.invalid_input, fields };
}

export function messageFor(code: AuthErrorCode): string {
  return MESSAGES[code];
}
