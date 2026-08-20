import { Secret, TOTP } from "otpauth";

/**
 * Time based one time passwords for standard authenticator apps
 * (Google Authenticator, Microsoft Authenticator, 1Password, Aegis, and any
 * other RFC 6238 compatible app).
 *
 * PocketBase 0.28 does not provide authenticator app MFA of its own, so the
 * verification happens here, on the server, and the portal only releases the
 * PocketBase session token after a code has been verified. Secrets are stored
 * encrypted (see crypto.server.ts) and never leave the server except as the
 * one time enrolment URI shown during setup.
 */

const ISSUER = "MunchMap";
const DIGITS = 6;
const PERIOD_SECONDS = 30;
/** Accepts the previous and next step so slight clock drift still works. */
const VALIDATION_WINDOW = 1;

export function createTotpSecret(): string {
  return new Secret({ size: 20 }).base32;
}

function totpFor(secretBase32: string, accountLabel: string): TOTP {
  return new TOTP({
    issuer: ISSUER,
    label: accountLabel,
    algorithm: "SHA1",
    digits: DIGITS,
    period: PERIOD_SECONDS,
    secret: Secret.fromBase32(secretBase32),
  });
}

/** The otpauth:// URI that authenticator apps read from a QR code. */
export function buildEnrolmentUri(secretBase32: string, accountLabel: string): string {
  return totpFor(secretBase32, accountLabel).toString();
}

export function verifyTotpCode(
  secretBase32: string,
  accountLabel: string,
  code: string,
): boolean {
  const delta = totpFor(secretBase32, accountLabel).validate({
    token: code,
    window: VALIDATION_WINDOW,
  });
  return delta !== null;
}

export const TOTP_PERIOD_SECONDS = PERIOD_SECONDS;
export const TOTP_DIGITS = DIGITS;
