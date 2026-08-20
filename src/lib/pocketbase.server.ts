import PocketBase from "pocketbase";

import {
  getPocketbaseAdminCredentials,
  getPocketbaseUrl,
} from "@/lib/server/env.server";

/**
 * Server-side PocketBase clients.
 *
 * One client is created per request. PocketBase stores auth state on the
 * client instance, so sharing a single instance between requests would leak
 * one user's token into another user's request.
 *
 * Two kinds of client exist:
 *
 *  - createUserClient(token): acts as the signed-in restaurant user. Every
 *    read and write is filtered by the PocketBase API rules, so a user can
 *    only ever see their own restaurant. This is the client used for normal
 *    restaurant data access.
 *
 *  - getAdminClient(): superuser client. Used only for work the user is not
 *    allowed to do themselves (creating the restaurant + owner membership at
 *    registration, reading/writing authenticator secrets, writing login
 *    audit events). Never used to decide whether a user is authorised.
 */

export function createUserClient(token?: string): PocketBase {
  const pb = new PocketBase(getPocketbaseUrl());
  pb.autoCancellation(false);
  if (token) {
    // The record is loaded by authRefresh(); the token alone is enough to start.
    pb.authStore.save(token, null);
  }
  return pb;
}

let adminClient: PocketBase | undefined;
let adminAuthenticatedAt = 0;
const ADMIN_REAUTH_AFTER_MS = 5 * 60 * 1000;

export async function getAdminClient(): Promise<PocketBase> {
  const now = Date.now();
  if (adminClient?.authStore.isValid && now - adminAuthenticatedAt < ADMIN_REAUTH_AFTER_MS) {
    return adminClient;
  }
  const { email, password } = getPocketbaseAdminCredentials();
  const pb = new PocketBase(getPocketbaseUrl());
  pb.autoCancellation(false);
  await pb.collection("_superusers").authWithPassword(email, password);
  adminClient = pb;
  adminAuthenticatedAt = now;
  return pb;
}

/** Collection names used by the Restaurant Portal. */
export const COLLECTIONS = {
  users: "users",
  restaurants: "restaurants",
  restaurantMembers: "restaurant_members",
  mfa: "restaurant_mfa",
  loginEvents: "auth_login_events",
} as const;
