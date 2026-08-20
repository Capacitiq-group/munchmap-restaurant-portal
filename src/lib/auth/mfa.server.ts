import type PocketBase from "pocketbase";

import { COLLECTIONS } from "@/lib/pocketbase.server";
import { decryptSecret, encryptSecret } from "./crypto.server";

/**
 * Authenticator (TOTP) enrolment storage.
 *
 * The secret is encrypted with AES-256-GCM before it is written, and the
 * collection is server-only (no PocketBase API rules allow client reads), so a
 * signed-in browser can never fetch it. Only the Nitro server, holding
 * MFA_ENCRYPTION_KEY, can turn a stored row back into a working secret.
 */

export type MfaRecord = {
  id: string;
  user: string;
  secret_encrypted: string;
  active: boolean;
  confirmed_at: string;
  last_used_at: string;
};

export async function findMfa(admin: PocketBase, userId: string): Promise<MfaRecord | undefined> {
  try {
    return await admin
      .collection(COLLECTIONS.mfa)
      .getFirstListItem<MfaRecord>(admin.filter("user = {:user}", { user: userId }));
  } catch {
    return undefined;
  }
}

export async function isMfaEnabled(admin: PocketBase, userId: string): Promise<boolean> {
  const record = await findMfa(admin, userId);
  return Boolean(record?.active);
}

export function readStoredSecret(record: MfaRecord): string {
  return decryptSecret(record.secret_encrypted);
}

/** Writes (or replaces) the enrolment. Only called after a code was verified. */
export async function saveMfaSecret(
  admin: PocketBase,
  userId: string,
  secretBase32: string,
): Promise<{ replaced: boolean }> {
  const existing = await findMfa(admin, userId);
  const payload = {
    user: userId,
    secret_encrypted: encryptSecret(secretBase32),
    active: true,
    confirmed_at: new Date().toISOString(),
  };

  if (existing) {
    await admin.collection(COLLECTIONS.mfa).update(existing.id, payload);
    return { replaced: true };
  }
  await admin.collection(COLLECTIONS.mfa).create(payload);
  return { replaced: false };
}

export async function markMfaUsed(admin: PocketBase, recordId: string): Promise<void> {
  try {
    await admin
      .collection(COLLECTIONS.mfa)
      .update(recordId, { last_used_at: new Date().toISOString() });
  } catch {
    // A failed timestamp update must never block a valid sign in.
  }
}
