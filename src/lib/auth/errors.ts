import type { ActionFailure, AuthErrorCode } from "./types";

/**
 * Every message a user can see during authentication.
 *
 * Backend errors are never shown directly. They are mapped to one of these
 * plain English messages so that no internal detail, field name or account
 * existence is leaked.
 */
export const AUTH_MESSAGES: Record<AuthErrorCode, string> = {
  invalid_input: "Check the highlighted fields and try again.",
  invalid_credentials: "Your email or password is incorrect.",
  not_a_restaurant_account: "This account cannot use the restaurant portal.",
  email_already_registered:
    "That email address already has an account. Sign in instead, or reset your password.",
  email_not_verified: "Confirm your email address before you sign in.",
  mfa_code_invalid: "That code is incorrect. Check your authenticator app and try again.",
  mfa_challenge_expired: "That sign in attempt timed out. Sign in again to continue.",
  mfa_not_enrolled: "Set up your authenticator app before you use this.",
  reset_token_invalid: "This reset link is no longer valid. Ask for a new one.",
  verification_token_invalid: "This confirmation link is no longer valid. Ask for a new one.",
  rate_limited: "Too many attempts. Please wait a moment and try again.",
  not_signed_in: "Your session has expired. Sign in again to continue.",
  forbidden: "You do not have access to this restaurant.",
  backend_unavailable: "We could not reach the MunchMap service. Check your connection and try again.",
  not_configured: "The restaurant portal is not fully set up yet. Contact MunchMap support.",
  unexpected: "Something went wrong on our side. Please try again.",
};

export function failure(code: AuthErrorCode, retryAfterSeconds?: number): ActionFailure {
  const base: ActionFailure = { ok: false, code, message: AUTH_MESSAGES[code] };
  return retryAfterSeconds === undefined ? base : { ...base, retryAfterSeconds };
}

/** Overrides the standard copy while keeping the machine readable code. */
export function failureWithMessage(code: AuthErrorCode, message: string): ActionFailure {
  return { ok: false, code, message };
}

/** A validation failure carrying per-field messages for the form to render. */
export function invalidInput(fields: Record<string, string>): ActionFailure {
  return { ...failure("invalid_input"), fields };
}
