import { useSession } from "@tanstack/react-start/server";

import { getSessionSecret, isProduction } from "@/lib/server/env.server";

/**
 * The portal session.
 *
 * The PocketBase authentication token never reaches browser JavaScript. It is
 * kept inside an encrypted, HttpOnly, SameSite=Lax cookie that only the Nitro
 * server can open. The browser therefore holds an opaque string it cannot read
 * and cannot copy into localStorage.
 *
 * Two shapes are stored in the same cookie:
 *
 *  - `auth`    a completed sign in. Only written after the password AND, when
 *              enrolled, the authenticator code have been accepted.
 *  - `pending` an in-progress authenticator challenge. It holds the PocketBase
 *              token, but the rest of the application refuses to use a pending
 *              session, so the token is not usable until MFA succeeds.
 */

export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 12;
export const MFA_CHALLENGE_SECONDS = 5 * 60;

export type AuthenticatedSession = {
  token: string;
  userId: string;
  /** Epoch ms. Used for absolute expiry independent of the cookie. */
  expiresAt: number;
};

export type PendingMfaSession = {
  token: string;
  userId: string;
  email: string;
  expiresAt: number;
};

export type PortalSessionData = {
  auth?: AuthenticatedSession | undefined;
  pending?: PendingMfaSession | undefined;
};

function sessionConfig() {
  return {
    name: "munchmap_portal",
    password: getSessionSecret(),
    maxAge: SESSION_MAX_AGE_SECONDS,
    cookie: {
      httpOnly: true,
      sameSite: "lax" as const,
      secure: isProduction(),
      path: "/",
    },
  };
}

export async function readPortalSession(): Promise<PortalSessionData> {
  const session = await useSession<PortalSessionData>(sessionConfig());
  return session.data ?? {};
}

/**
 * Returns the completed sign in, or undefined when there is none or it has
 * passed its absolute expiry. An expired session is cleared immediately so a
 * stale cookie cannot be replayed.
 */
export async function readAuthenticatedSession(): Promise<AuthenticatedSession | undefined> {
  const session = await useSession<PortalSessionData>(sessionConfig());
  const auth = session.data?.auth;
  if (!auth) return undefined;
  if (auth.expiresAt <= Date.now()) {
    await session.clear();
    return undefined;
  }
  return auth;
}

export async function readPendingMfa(): Promise<PendingMfaSession | undefined> {
  const session = await useSession<PortalSessionData>(sessionConfig());
  const pending = session.data?.pending;
  if (!pending) return undefined;
  if (pending.expiresAt <= Date.now()) {
    await session.update({ pending: undefined });
    return undefined;
  }
  return pending;
}

export async function startMfaChallenge(input: {
  token: string;
  userId: string;
  email: string;
}): Promise<number> {
  const session = await useSession<PortalSessionData>(sessionConfig());
  const expiresAt = Date.now() + MFA_CHALLENGE_SECONDS * 1000;
  await session.update({
    auth: undefined,
    pending: { ...input, expiresAt },
  });
  return MFA_CHALLENGE_SECONDS;
}

export async function completeSignIn(input: { token: string; userId: string }): Promise<void> {
  const session = await useSession<PortalSessionData>(sessionConfig());
  await session.update({
    pending: undefined,
    auth: {
      ...input,
      expiresAt: Date.now() + SESSION_MAX_AGE_SECONDS * 1000,
    },
  });
}

export async function endSession(): Promise<void> {
  const session = await useSession<PortalSessionData>(sessionConfig());
  await session.clear();
}
