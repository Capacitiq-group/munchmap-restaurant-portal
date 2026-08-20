/**
 * Client-safe configuration.
 *
 * Only VITE_* variables are readable in the browser. Server-only secrets
 * (PocketBase admin credentials, S3 keys, SMTP credentials) must be read
 * inside server function handlers via process.env and must never be
 * prefixed with VITE_.
 */

const pocketbaseUrl = import.meta.env["VITE_POCKETBASE_URL"] as string | undefined;

export const clientEnv = {
  pocketbaseUrl: pocketbaseUrl ?? "",
};

export function isPocketbaseConfigured(): boolean {
  return clientEnv.pocketbaseUrl.length > 0;
}
