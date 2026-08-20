/**
 * Server-only configuration access.
 *
 * These values are read from process.env INSIDE functions (never at module
 * scope) because the Nitro node server injects the environment at runtime.
 * Nothing here may ever be imported by client code: the file name ends with
 * .server.ts, which the build blocks from browser bundles.
 */

/** Thrown when the deployment is missing a value authentication depends on. */
export class ConfigurationError extends Error {
  constructor(name: string) {
    super(`Missing required server environment variable: ${name}`);
    this.name = "ConfigurationError";
  }
}

function required(name: string): string {
  const value = process.env[name];
  if (!value || value.length === 0) throw new ConfigurationError(name);
  return value;
}

export function getPocketbaseUrl(): string {
  return required("POCKETBASE_URL");
}

export function getPocketbaseAdminCredentials(): { email: string; password: string } {
  return {
    email: required("POCKETBASE_ADMIN_EMAIL"),
    password: required("POCKETBASE_ADMIN_PASSWORD"),
  };
}

/** Password for the encrypted, http-only portal session cookie. */
export function getSessionSecret(): string {
  const secret = required("SESSION_SECRET");
  if (secret.length < 32) {
    throw new ConfigurationError("SESSION_SECRET (must be at least 32 characters)");
  }
  return secret;
}

/** Key material used to encrypt authenticator (TOTP) secrets at rest. */
export function getMfaEncryptionKey(): string {
  const key = required("MFA_ENCRYPTION_KEY");
  if (key.length < 32) {
    throw new ConfigurationError("MFA_ENCRYPTION_KEY (must be at least 32 characters)");
  }
  return key;
}

export function isProduction(): boolean {
  return process.env["NODE_ENV"] === "production";
}
