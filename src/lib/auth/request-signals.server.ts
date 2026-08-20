import { getRequestHeader, getRequestIP } from "@tanstack/react-start/server";

import { hashValue } from "./crypto.server";

/**
 * Signals taken from the incoming request, used to spot a sign in from a
 * device we have not seen on this account before.
 *
 * Raw IP addresses are never stored. They are salted and hashed, so the
 * history can answer "same device as last time?" without keeping a log of
 * where people live. An IP address is treated as a hint, never as proof of
 * location.
 */

export type RequestSignals = {
  /** Hash of the user agent + coarse platform. */
  deviceHash: string;
  /** Hash of the client IP address. */
  ipHash: string;
  /** Human readable summary, for example "Chrome on Android". */
  deviceSummary: string;
  /** Best-effort, clearly approximate. Empty when nothing is known. */
  approximateLocation: string;
};

function summariseUserAgent(userAgent: string): string {
  if (!userAgent) return "Unknown device";
  const browser = /Edg\//.test(userAgent)
    ? "Edge"
    : /OPR\//.test(userAgent)
      ? "Opera"
      : /Chrome\//.test(userAgent)
        ? "Chrome"
        : /Firefox\//.test(userAgent)
          ? "Firefox"
          : /Safari\//.test(userAgent)
            ? "Safari"
            : "Unknown browser";
  const platform = /Android/.test(userAgent)
    ? "Android"
    : /iPhone|iPad|iOS/.test(userAgent)
      ? "iOS"
      : /Windows/.test(userAgent)
        ? "Windows"
        : /Mac OS X/.test(userAgent)
          ? "macOS"
          : /Linux/.test(userAgent)
            ? "Linux"
            : "Unknown system";
  return `${browser} on ${platform}`;
}

export function collectRequestSignals(): RequestSignals {
  const userAgent = getRequestHeader("user-agent") ?? "";
  const ip = getRequestIP({ xForwardedFor: true }) ?? "";
  // Set by common reverse proxies and CDNs. Absent on most deployments, which
  // is fine: the field is optional and clearly described as approximate.
  const country =
    getRequestHeader("cf-ipcountry") ?? getRequestHeader("x-vercel-ip-country") ?? "";

  return {
    deviceHash: hashValue(summariseUserAgent(userAgent) + "|" + userAgent.slice(0, 200)),
    ipHash: ip ? hashValue(ip) : hashValue("unknown-ip"),
    deviceSummary: summariseUserAgent(userAgent),
    approximateLocation: country ? `Approximately ${country}` : "Location not known",
  };
}
