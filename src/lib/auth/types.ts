/**
 * Client-safe authentication types.
 *
 * Nothing in this file may contain secrets. It is imported by browser code,
 * so it only describes the shapes that cross the server function boundary.
 */

export type PortalStatus =
  /** No valid session cookie. */
  | "unauthenticated"
  /** Password accepted, authenticator code still required. */
  | "mfa_required"
  /** Signed in, email address not confirmed yet. */
  | "unverified"
  /** Verified, but the account has no authenticator app enrolled yet. */
  | "mfa_setup_required"
  /** Signed in and verified, but not a member of any restaurant. */
  | "no_restaurant_access"
  /** The restaurant this user belongs to is suspended. */
  | "suspended"
  /** Fully signed in, verified, enrolled and authorised. */
  | "active";

export type SessionUser = {
  id: string;
  email: string;
  name: string;
};

export type SessionRestaurant = {
  id: string;
  name: string;
  status: "draft" | "pending_review" | "active" | "suspended";
  role: "owner" | "manager" | "staff";
};

export type SessionEndedReason =
  /** The stored session was rejected by the backend, usually expired. */
  | "expired"
  /** The account is not a restaurant account, so it cannot use this portal. */
  | "not_a_restaurant_account"
  /** The user signed out. */
  | "signed_out";

export type SessionState = {
  status: PortalStatus;
  user?: SessionUser;
  restaurant?: SessionRestaurant;
  /** Present when the session was ended by the server rather than the user. */
  endedReason?: SessionEndedReason;
  /** Seconds left on the authenticator challenge, when one is in progress. */
  mfaChallengeSecondsLeft?: number;
};

export type AuthErrorCode =
  | "invalid_input"
  | "invalid_credentials"
  | "not_a_restaurant_account"
  | "email_already_registered"
  | "email_not_verified"
  | "mfa_code_invalid"
  | "mfa_challenge_expired"
  | "mfa_not_enrolled"
  | "reset_token_invalid"
  | "verification_token_invalid"
  | "rate_limited"
  | "not_signed_in"
  | "forbidden"
  | "backend_unavailable"
  | "not_configured"
  | "unexpected";

export type ActionFailure = {
  ok: false;
  code: AuthErrorCode;
  /** Already written for end users. Never contains backend detail. */
  message: string;
  retryAfterSeconds?: number;
  /** Field name -> message, for forms. Only set for invalid_input. */
  fields?: Record<string, string>;
};

export type ActionSuccess<TData extends object = object> = { ok: true } & TData;

export type ActionResult<TData extends object = object> = ActionSuccess<TData> | ActionFailure;


export type SecurityActivityEntry = {
  id: string;
  event:
    | "sign_in"
    | "sign_out"
    | "failed_sign_in"
    | "mfa_challenge"
    | "mfa_failed"
    | "mfa_enabled"
    | "mfa_replaced"
    | "password_change"
    | "password_reset";
  occurredAt: string;
  device: string;
  approximateLocation: string;
  unfamiliar: boolean;
};
