import type PocketBase from "pocketbase";

import { COLLECTIONS } from "@/lib/pocketbase.server";
import type { SecurityActivityEntry } from "./types";
import type { RequestSignals } from "./request-signals.server";

/**
 * Login and security audit trail.
 *
 * Records only the minimum needed to investigate an incident: which account,
 * what happened, when, a hashed device and IP value, a coarse device summary
 * and whether the device had been seen before. No passwords, tokens, reset
 * tokens or authenticator secrets are ever written here.
 */

export type SecurityEventName = SecurityActivityEntry["event"];

type LoginEventRecord = {
  id: string;
  event: SecurityEventName;
  device_summary: string;
  approximate_location: string;
  unfamiliar: boolean;
  created: string;
};

export async function isKnownDevice(
  admin: PocketBase,
  userId: string,
  deviceHash: string,
): Promise<boolean> {
  try {
    await admin
      .collection(COLLECTIONS.loginEvents)
      .getFirstListItem(
        admin.filter("user = {:user} && device_hash = {:device}", {
          user: userId,
          device: deviceHash,
        }),
      );
    return true;
  } catch {
    return false;
  }
}

export async function recordSecurityEvent(
  admin: PocketBase,
  input: {
    userId: string;
    event: SecurityEventName;
    signals: RequestSignals;
    unfamiliar: boolean;
  },
): Promise<void> {
  await admin.collection(COLLECTIONS.loginEvents).create({
    user: input.userId,
    event: input.event,
    device_hash: input.signals.deviceHash,
    ip_hash: input.signals.ipHash,
    device_summary: input.signals.deviceSummary,
    approximate_location: input.signals.approximateLocation,
    unfamiliar: input.unfamiliar,
  });
}

export async function listSecurityActivity(
  admin: PocketBase,
  userId: string,
  limit = 10,
): Promise<SecurityActivityEntry[]> {
  const records = await admin
    .collection(COLLECTIONS.loginEvents)
    .getList<LoginEventRecord>(1, limit, {
      filter: admin.filter("user = {:user}", { user: userId }),
      sort: "-created",
    });

  return records.items.map((record) => ({
    id: record.id,
    event: record.event,
    occurredAt: record.created,
    device: record.device_summary,
    approximateLocation: record.approximate_location,
    unfamiliar: record.unfamiliar,
  }));
}
