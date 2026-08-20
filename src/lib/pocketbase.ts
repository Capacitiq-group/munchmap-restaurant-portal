import PocketBase from "pocketbase";

import { clientEnv, isPocketbaseConfigured } from "./env";

/**
 * Shared PocketBase client for the Restaurant Portal.
 *
 * The Restaurant Portal, Customer Ordering Portal and Public Website all talk
 * to ONE PocketBase instance. The schema lives in pb.json at the repo root.
 *
 * Authentication is NOT implemented in this build. This module only creates
 * the connection foundation so the next build can add sign-in, sessions and
 * protected routes without re-plumbing anything.
 */

let client: PocketBase | undefined;

export function getPocketBase(): PocketBase {
  if (!isPocketbaseConfigured()) {
    throw new Error(
      "PocketBase is not configured. Set VITE_POCKETBASE_URL in your environment file.",
    );
  }
  if (!client) {
    client = new PocketBase(clientEnv.pocketbaseUrl);
    client.autoCancellation(false);
  }
  return client;
}

export { isPocketbaseConfigured };
