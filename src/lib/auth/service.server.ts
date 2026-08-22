import type PocketBase from "pocketbase";
import { getRequestHeader } from "@tanstack/react-start/server";
import QRCode from "qrcode";

import { COLLECTIONS, createUserClient, getAdminClient } from "@/lib/pocketbase.server";
import { ConfigurationError } from "@/lib/server/env.server";
import { sendEmail } from "@/lib/email/resend.server";
import {
  passwordResetEmail,
  unfamiliarLoginEmail,
  verificationEmail,
} from "@/lib/email/templates.server";
import { decryptSecret, encryptSecret, hashValue } from "./crypto.server";
import { failure, invalidInput } from "./errors";
import { isKnownDevice, listSecurityActivity, recordSecurityEvent } from "./login-events.server";
import { findMfa, isMfaEnabled, markMfaUsed, readStoredSecret, saveMfaSecret } from "./mfa.server";
import { consumeRateLimit, resetRateLimit, type RateLimitAction } from "./rate-limit.server";
import { collectRequestSignals, type RequestSignals } from "./request-signals.server";
import {
  completeSignIn,
  endSession,
  readAuthenticatedSession,
  readPendingMfa,
  startMfaChallenge,
} from "./session.server";
import { buildEnrolmentUri, createTotpSecret, verifyTotpCode } from "./totp.server";
import {
  createPasswordResetToken,
  createVerificationToken,
  peekTokenUserId,
  readToken,
} from "./tokens.server";
import type {
  ActionResult,
  SecurityActivityEntry,
  SessionRestaurant,
  SessionState,
} from "./types";
import {
  forgotPasswordSchema,
  loginSchema,
  mfaCodeSchema,
  registerSchema,
  resetPasswordSchema,
  mfaSetupConfirmSchema,
  fieldErrors,
} from "@/lib/validation/auth";

/**
 * The restaurant authentication service.
 *
 * Everything here runs inside the Nitro server. PocketBase stays the single
 * source of truth for identity; this layer adds the parts PocketBase does not
 * provide for this product: authenticator-app MFA, an encrypted server-side
 * session so the PocketBase token never reaches browser JavaScript, rate
 * limiting, a login audit trail and Resend delivery.
 */

type UserRecord = {
  id: string;
  email: string;
  name: string;
  verified: boolean;
  account_type: "customer" | "restaurant" | "staff";
  updated: string;
};

type MemberRecord = {
  id: string;
  role: "owner" | "manager" | "staff";
  expand?: {
    restaurant?: {
      id: string;
      name: string;
      status: SessionRestaurant["status"];
    };
  };
};

const UNAUTHENTICATED: SessionState = { status: "unauthenticated" };

function appOrigin(): string {
  const configured = process.env["PUBLIC_APP_URL"];
  if (configured) return configured.replace(/\/$/, "");
  const origin = getRequestHeader("origin");
  if (origin) return origin.replace(/\/$/, "");
  const host = getRequestHeader("host");
  const proto = getRequestHeader("x-forwarded-proto") ?? "https";
  return host ? `${proto}://${host}` : "";
}

/** Maps anything thrown by PocketBase or configuration onto a safe result. */
function toFailure(error: unknown): ReturnType<typeof failure> {
  if (error instanceof ConfigurationError) {
    console.error("[auth] configuration problem:", error.message);
    return failure("not_configured");
  }
  const status = (error as { status?: number } | undefined)?.status;
  if (status === 400 || status === 401 || status === 403) return failure("invalid_credentials");
  console.error("[auth] unexpected error:", error instanceof Error ? error.message : error);
  return failure("unexpected");
}

function limit(
  action: RateLimitAction,
  signals: RequestSignals,
  extraKey?: string,
): ReturnType<typeof failure> | undefined {
  const keys = [signals.ipHash];
  if (extraKey) keys.push(hashValue(extraKey));
  const verdict = consumeRateLimit(action, keys);
  if (verdict.allowed) return undefined;
  return failure("rate_limited", verdict.retryAfterSeconds);
}

async function loadMembership(
  pb: PocketBase,
  userId: string,
): Promise<SessionRestaurant | undefined> {
  try {
    const member = await pb
      .collection(COLLECTIONS.restaurantMembers)
      .getFirstListItem<MemberRecord>(pb.filter("user = {:user}", { user: userId }), {
        expand: "restaurant",
      });
    const restaurant = member.expand?.restaurant;
    if (!restaurant) return undefined;
    return {
      id: restaurant.id,
      name: restaurant.name,
      status: restaurant.status,
      role: member.role,
    };
  } catch {
    return undefined;
  }
}

/* ------------------------------------------------------------------ */
/* Session                                                             */
/* ------------------------------------------------------------------ */

export async function currentSession(): Promise<SessionState> {
  try {
    const pending = await readPendingMfa();
    if (pending) {
      return {
        status: "mfa_required",
        mfaChallengeSecondsLeft: Math.max(0, Math.round((pending.expiresAt - Date.now()) / 1000)),
      };
    }

    const auth = await readAuthenticatedSession();
    if (!auth) return UNAUTHENTICATED;

    const pb = createUserClient(auth.token);
    let user: UserRecord;
    try {
      const refreshed = await pb.collection(COLLECTIONS.users).authRefresh<UserRecord>();
      user = refreshed.record;
    } catch {
      // Token revoked, account disabled or expired on the backend.
      await endSession();
      return { status: "unauthenticated", endedReason: "expired" };
    }

    if (user.account_type !== "restaurant") {
      await endSession();
      return { status: "unauthenticated", endedReason: "not_a_restaurant_account" };
    }

    const base = {
      user: { id: user.id, email: user.email, name: user.name },
    };

    if (!user.verified) return { ...base, status: "unverified" };

    const admin = await getAdminClient();
    if (!(await isMfaEnabled(admin, user.id))) {
      return { ...base, status: "mfa_setup_required" };
    }

    const restaurant = await loadMembership(pb, user.id);
    if (!restaurant) return { ...base, status: "no_restaurant_access" };
    if (restaurant.status === "suspended") return { ...base, restaurant, status: "suspended" };

    return { ...base, restaurant, status: "active" };
  } catch (error) {
    console.error("[auth] could not read session:", error instanceof Error ? error.message : error);
    return UNAUTHENTICATED;
  }
}

export async function signOut(): Promise<ActionResult> {
  const auth = await readAuthenticatedSession();
  if (auth) {
    try {
      const admin = await getAdminClient();
      await recordSecurityEvent(admin, {
        userId: auth.userId,
        event: "sign_out",
        signals: collectRequestSignals(),
        unfamiliar: false,
      });
    } catch {
      // Never block a sign out because the audit write failed.
    }
  }
  await endSession();
  return { ok: true };
}

/* ------------------------------------------------------------------ */
/* Email delivery helpers                                              */
/* ------------------------------------------------------------------ */

async function sendVerification(user: {
  id: string;
  email: string;
  name: string;
}): Promise<boolean> {
  const link = `${appOrigin()}/auth/verify-email?token=${createVerificationToken(user.id)}`;
  const result = await sendEmail(
    verificationEmail({ to: user.email, name: user.name || "there", link }),
  );
  return result.ok;
}

/* ------------------------------------------------------------------ */
/* Registration                                                        */
/* ------------------------------------------------------------------ */

export async function register(
  input: unknown,
): Promise<ActionResult<{ emailSent: boolean; email: string }>> {
  const parsed = registerSchema.safeParse(input);
  if (!parsed.success) {
    return invalidInput(fieldErrors(parsed.error));
  }

  const signals = collectRequestSignals();
  const limited = limit("register", signals, parsed.data.email);
  if (limited) return limited;

  try {
    const admin = await getAdminClient();
    const { email, password, name, restaurantName } = parsed.data;

    const existing = await admin
      .collection(COLLECTIONS.users)
      .getList(1, 1, { filter: admin.filter("email = {:email}", { email }) });
    if (existing.totalItems > 0) return failure("email_already_registered");

    const user = await admin.collection(COLLECTIONS.users).create<UserRecord>({
      email,
      password,
      passwordConfirm: password,
      name,
      account_type: "restaurant",
      emailVisibility: false,
      verified: false,
    });

    const slugBase = restaurantName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "")
      .slice(0, 140);
    const restaurant = await admin.collection(COLLECTIONS.restaurants).create<{ id: string }>({
      name: restaurantName,
      slug: `${slugBase || "restaurant"}-${Math.random().toString(36).slice(2, 7)}`,
      status: "draft",
    });
    await admin.collection(COLLECTIONS.restaurantMembers).create({
      restaurant: restaurant.id,
      user: user.id,
      role: "owner",
    });

    const emailSent = await sendVerification({ id: user.id, email, name });
    return { ok: true, emailSent, email };
  } catch (error) {
    return toFailure(error);
  }
}

export async function resendVerification(
  email: unknown,
): Promise<ActionResult<{ emailSent: boolean }>> {
  const parsed = forgotPasswordSchema.safeParse({ email });
  if (!parsed.success) return failure("invalid_input");

  const signals = collectRequestSignals();
  const limited = limit("verification_resend", signals, parsed.data.email);
  if (limited) return limited;

  try {
    const admin = await getAdminClient();
    const user = await admin
      .collection(COLLECTIONS.users)
      .getFirstListItem<UserRecord>(
        admin.filter("email = {:email}", { email: parsed.data.email }),
      )
      .catch(() => undefined);

    // Same answer whether or not the account exists.
    if (!user || user.verified) return { ok: true, emailSent: true };

    const emailSent = await sendVerification(user);
    return { ok: true, emailSent };
  } catch (error) {
    return toFailure(error);
  }
}

export async function verifyEmail(
  token: unknown,
): Promise<ActionResult> {
  if (typeof token !== "string" || token.length === 0) {
    return failure("verification_token_invalid");
  }
  const signals = collectRequestSignals();
  const limited = limit("verification_resend", signals, peekTokenUserId(token) ?? "unknown");
  if (limited) return limited;

  try {
    const admin = await getAdminClient();
    const check = readToken("verify_email", token, "unverified");
    if (!check.valid) return failure("verification_token_invalid");

    const user = await admin
      .collection(COLLECTIONS.users)
      .getOne<UserRecord>(check.userId)
      .catch(() => undefined);
    if (!user) return failure("verification_token_invalid");
    if (user.verified) return { ok: true };

    await admin.collection(COLLECTIONS.users).update(user.id, { verified: true });
    return { ok: true };
  } catch (error) {
    return toFailure(error);
  }
}

/* ------------------------------------------------------------------ */
/* Password reset                                                      */
/* ------------------------------------------------------------------ */

export async function requestPasswordReset(
  input: unknown,
): Promise<ActionResult<{ emailSent: boolean }>> {
  const parsed = forgotPasswordSchema.safeParse(input);
  if (!parsed.success) return failure("invalid_input");

  const signals = collectRequestSignals();
  const limited = limit("forgot_password", signals, parsed.data.email);
  if (limited) return limited;

  try {
    const admin = await getAdminClient();
    const user = await admin
      .collection(COLLECTIONS.users)
      .getFirstListItem<UserRecord>(
        admin.filter("email = {:email}", { email: parsed.data.email }),
      )
      .catch(() => undefined);

    // Never reveal whether the address is registered.
    if (!user) return { ok: true, emailSent: true };

    const link = `${appOrigin()}/auth/reset-password?token=${createPasswordResetToken(
      user.id,
      user.updated,
    )}`;
    const result = await sendEmail(passwordResetEmail({ to: user.email, link }));
    return { ok: true, emailSent: result.ok };
  } catch (error) {
    return toFailure(error);
  }
}

export async function resetPassword(
  input: unknown,
): Promise<ActionResult> {
  const parsed = resetPasswordSchema.safeParse(input);
  if (!parsed.success) {
    return invalidInput(fieldErrors(parsed.error));
  }

  const signals = collectRequestSignals();
  const limited = limit("password_reset", signals, peekTokenUserId(parsed.data.token) ?? "unknown");
  if (limited) return limited;

  try {
    const admin = await getAdminClient();
    const userId = peekTokenUserId(parsed.data.token);
    if (!userId) return failure("reset_token_invalid");

    const user = await admin
      .collection(COLLECTIONS.users)
      .getOne<UserRecord>(userId)
      .catch(() => undefined);
    if (!user) return failure("reset_token_invalid");

    // The signature is bound to the account's last-updated time, so a link
    // stops working as soon as it has been used once.
    const check = readToken("password_reset", parsed.data.token, user.updated);
    if (!check.valid) return failure("reset_token_invalid");

    await admin.collection(COLLECTIONS.users).update(user.id, {
      password: parsed.data.password,
      passwordConfirm: parsed.data.password,
    });
    await endSession();
    await recordSecurityEvent(admin, {
      userId: user.id,
      event: "password_reset",
      signals,
      unfamiliar: false,
    }).catch(() => undefined);

    return { ok: true };
  } catch (error) {
    return toFailure(error);
  }
}

/* ------------------------------------------------------------------ */
/* Sign in                                                             */
/* ------------------------------------------------------------------ */

async function finishSignIn(
  admin: PocketBase,
  user: { id: string; email: string; name: string },
  token: string,
  signals: RequestSignals,
): Promise<void> {
  const known = await isKnownDevice(admin, user.id, signals.deviceHash).catch(() => true);
  const hasHistory = await admin
    .collection(COLLECTIONS.loginEvents)
    .getList(1, 1, { filter: admin.filter("user = {:user}", { user: user.id }) })
    .then((list) => list.totalItems > 0)
    .catch(() => false);
  const unfamiliar = hasHistory && !known;

  await completeSignIn({ token, userId: user.id });
  await recordSecurityEvent(admin, {
    userId: user.id,
    event: "sign_in",
    signals,
    unfamiliar,
  }).catch(() => undefined);

  if (unfamiliar) {
    await sendEmail(
      unfamiliarLoginEmail({
        to: user.email,
        device: signals.deviceSummary,
        approximateLocation: signals.approximateLocation,
        occurredAt: new Date(),
        securityLink: `${appOrigin()}/app/settings`,
      }),
    );
  }
}

export async function login(
  input: unknown,
): Promise<ActionResult<{ next: "signed_in" | "mfa_required" | "unverified" }>> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) {
    return invalidInput(fieldErrors(parsed.error));
  }

  const signals = collectRequestSignals();
  const limited = limit("login", signals, parsed.data.email);
  if (limited) return limited;

  try {
    const admin = await getAdminClient();
    const pb = createUserClient();
    let auth: { token: string; record: UserRecord };
    try {
      auth = await pb
        .collection(COLLECTIONS.users)
        .authWithPassword<UserRecord>(parsed.data.email, parsed.data.password);
    } catch {
      // Record the failed attempt against the account when there is one, so
      // the owner can see it in their security activity. The person signing
      // in still gets the same neutral answer either way.
      const knownUser = await admin
        .collection(COLLECTIONS.users)
        .getFirstListItem<UserRecord>(
          admin.filter("email = {:email}", { email: parsed.data.email }),
        )
        .catch(() => undefined);
      if (knownUser) {
        await recordSecurityEvent(admin, {
          userId: knownUser.id,
          event: "failed_sign_in",
          signals,
          unfamiliar: false,
        }).catch(() => undefined);
      }
      return failure("invalid_credentials");
    }

    if (auth.record.account_type !== "restaurant") {
      return failure("not_a_restaurant_account");
    }

    resetRateLimit("login", [signals.ipHash, hashValue(parsed.data.email)]);

    if (await isMfaEnabled(admin, auth.record.id)) {
      // The PocketBase token stays inside the encrypted cookie and is not
      // usable until the authenticator code is accepted.
      await startMfaChallenge({
        token: auth.token,
        userId: auth.record.id,
        email: auth.record.email,
      });
      await recordSecurityEvent(admin, {
        userId: auth.record.id,
        event: "mfa_challenge",
        signals,
        unfamiliar: false,
      }).catch(() => undefined);
      return { ok: true, next: "mfa_required" };
    }

    await finishSignIn(admin, auth.record, auth.token, signals);
    return { ok: true, next: auth.record.verified ? "signed_in" : "unverified" };
  } catch (error) {
    return toFailure(error);
  }
}

export async function verifyMfaChallenge(
  code: unknown,
): Promise<ActionResult> {
  const parsed = mfaCodeSchema.safeParse(code);
  if (!parsed.success) return failure("invalid_input");

  const pending = await readPendingMfa();
  if (!pending) return failure("mfa_challenge_expired");

  const signals = collectRequestSignals();
  const limited = limit("mfa_verify", signals, pending.userId);
  if (limited) return limited;

  try {
    const admin = await getAdminClient();
    const record = await findMfa(admin, pending.userId);
    if (!record?.active) return failure("mfa_not_enrolled");

    if (!verifyTotpCode(readStoredSecret(record), pending.email, parsed.data)) {
      await recordSecurityEvent(admin, {
        userId: pending.userId,
        event: "mfa_failed",
        signals,
        unfamiliar: false,
      }).catch(() => undefined);
      return failure("mfa_code_invalid");
    }

    await markMfaUsed(admin, record.id);
    const user = await admin.collection(COLLECTIONS.users).getOne<UserRecord>(pending.userId);
    await finishSignIn(
      admin,
      { id: user.id, email: user.email, name: user.name },
      pending.token,
      signals,
    );
    return { ok: true };
  } catch (error) {
    return toFailure(error);
  }
}

/* ------------------------------------------------------------------ */
/* Authenticator setup                                                 */
/* ------------------------------------------------------------------ */

export type MfaSetupStartData = {
  /** Manual entry key, shown once during setup only. */
  secret: string;
  /** Encrypted secret handed back to the confirm step. Not readable by the browser. */
  handle: string;
  qrDataUrl: string;
  replacing: boolean;
};

/**
 * Starts (or replaces) an enrolment. Replacing an authenticator requires the
 * account password again, so someone who only has a live browser session
 * cannot quietly move MFA to their own device.
 */
export async function startMfaSetup(
  password: unknown,
): Promise<ActionResult<MfaSetupStartData>> {
  const auth = await readAuthenticatedSession();
  if (!auth) return failure("not_signed_in");

  const signals = collectRequestSignals();
  const limited = limit("mfa_setup", signals, auth.userId);
  if (limited) return limited;

  try {
    const admin = await getAdminClient();
    const user = await admin.collection(COLLECTIONS.users).getOne<UserRecord>(auth.userId);
    const existing = await findMfa(admin, auth.userId);

    if (existing?.active) {
      if (typeof password !== "string" || password.length === 0) {
        return failure("invalid_input");
      }
      try {
        await createUserClient()
          .collection(COLLECTIONS.users)
          .authWithPassword(user.email, password);
      } catch {
        return failure("invalid_credentials");
      }
    }

    const secret = createTotpSecret();
    const uri = buildEnrolmentUri(secret, user.email);
    const qrDataUrl = await QRCode.toDataURL(uri, { margin: 1, width: 240 });

    return {
      ok: true,
      secret,
      // The secret travels back encrypted so the confirm step does not have to
      // trust a plain value from the browser.
      handle: encryptSecret(secret),
      qrDataUrl,
      replacing: Boolean(existing?.active),
    };
  } catch (error) {
    return toFailure(error);
  }
}

/**
 * Completes an enrolment. Setup is only stored once the person has proved the
 * authenticator app is working by entering a live code.
 */
export async function confirmMfaSetup(input: unknown): Promise<ActionResult<{ replaced: boolean }>> {
  const auth = await readAuthenticatedSession();
  if (!auth) return failure("not_signed_in");

  const shape = mfaSetupConfirmSchema.safeParse(input);
  if (!shape.success) return invalidInput(fieldErrors(shape.error));

  const signals = collectRequestSignals();
  const limited = limit("mfa_verify", signals, auth.userId);
  if (limited) return limited;

  try {
    const admin = await getAdminClient();
    const user = await admin.collection(COLLECTIONS.users).getOne<UserRecord>(auth.userId);

    let secret: string;
    try {
      secret = decryptSecret(shape.data.handle);
    } catch {
      return failure("mfa_challenge_expired");
    }

    if (!verifyTotpCode(secret, user.email, shape.data.code)) {
      return failure("mfa_code_invalid");
    }

    const { replaced } = await saveMfaSecret(admin, auth.userId, secret);
    resetRateLimit("mfa_verify", [signals.ipHash, hashValue(auth.userId)]);
    await recordSecurityEvent(admin, {
      userId: auth.userId,
      event: replaced ? "mfa_replaced" : "mfa_enabled",
      signals,
      unfamiliar: false,
    }).catch(() => undefined);

    return { ok: true, replaced };
  } catch (error) {
    return toFailure(error);
  }
}

/* ------------------------------------------------------------------ */
/* Security overview                                                   */
/* ------------------------------------------------------------------ */

export type SecurityOverviewData = {
  email: string;
  emailVerified: boolean;
  mfaEnabled: boolean;
  mfaConfirmedAt?: string;
  restaurant?: SessionRestaurant;
  activity: SecurityActivityEntry[];
};

/** Everything the security settings panel shows. No secrets are included. */
export async function securityOverview(): Promise<ActionResult<SecurityOverviewData>> {
  const auth = await readAuthenticatedSession();
  if (!auth) return failure("not_signed_in");

  try {
    const admin = await getAdminClient();
    const user = await admin.collection(COLLECTIONS.users).getOne<UserRecord>(auth.userId);
    const mfa = await findMfa(admin, auth.userId);
    const restaurant = await loadMembership(createUserClient(auth.token), auth.userId);
    const activity = await listSecurityActivity(admin, auth.userId, 10).catch(() => []);

    return {
      ok: true,
      email: user.email,
      emailVerified: user.verified,
      mfaEnabled: Boolean(mfa?.active),
      ...(mfa?.confirmed_at ? { mfaConfirmedAt: mfa.confirmed_at } : {}),
      ...(restaurant ? { restaurant } : {}),
      activity,
    };
  } catch (error) {
    return toFailure(error);
  }
}
