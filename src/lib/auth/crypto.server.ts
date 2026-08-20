import { createCipheriv, createDecipheriv, createHash, randomBytes, timingSafeEqual } from "node:crypto";

import { getMfaEncryptionKey, getSessionSecret } from "@/lib/server/env.server";

/**
 * Encryption and hashing used by the authentication layer.
 *
 * Authenticator (TOTP) secrets are encrypted with AES-256-GCM before they are
 * written to PocketBase, using a key that only the server holds. A database
 * dump on its own therefore does not hand over working authenticator secrets.
 *
 * Device and IP values are only ever stored as salted hashes, so the login
 * history is useful for spotting a new device without keeping a log of raw
 * addresses.
 */

function encryptionKey(): Buffer {
  return createHash("sha256").update(getMfaEncryptionKey()).digest();
}

export function encryptSecret(plaintext: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return ["v1", iv.toString("base64"), tag.toString("base64"), encrypted.toString("base64")].join(":");
}

export function decryptSecret(payload: string): string {
  const parts = payload.split(":");
  const [version, ivPart, tagPart, dataPart] = parts;
  if (version !== "v1" || !ivPart || !tagPart || !dataPart) {
    throw new Error("Stored authenticator secret is not in a readable format");
  }
  const decipher = createDecipheriv("aes-256-gcm", encryptionKey(), Buffer.from(ivPart, "base64"));
  decipher.setAuthTag(Buffer.from(tagPart, "base64"));
  return Buffer.concat([
    decipher.update(Buffer.from(dataPart, "base64")),
    decipher.final(),
  ]).toString("utf8");
}

/** Salted one way hash used for rate limit keys and login history. */
export function hashValue(value: string): string {
  return createHash("sha256").update(`${getSessionSecret()}:${value.toLowerCase()}`).digest("hex");
}

export function constantTimeEquals(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}
