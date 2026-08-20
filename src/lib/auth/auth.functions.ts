import { createServerFn } from "@tanstack/react-start";

import type { ActionResult, SessionState } from "./types";
import type { MfaSetupStartData, SecurityOverviewData } from "./service.server";

/**
 * The only authentication entry points the browser can call.
 *
 * Each one is a thin wrapper: it validates nothing itself and contains no
 * business logic. The service module is loaded inside the handler so that
 * server-only code (PocketBase admin credentials, the session secret, the MFA
 * encryption key, the Resend key) never becomes part of a browser bundle.
 */

export const fetchSession = createServerFn({ method: "GET" }).handler(
  async (): Promise<SessionState> => {
    const { currentSession } = await import("./service.server");
    return currentSession();
  },
);

export const registerAccount = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => data)
  .handler(async ({ data }): Promise<ActionResult<{ emailSent: boolean; email: string }>> => {
    const { register } = await import("./service.server");
    return register(data);
  });

export const signIn = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => data)
  .handler(
    async ({
      data,
    }): Promise<ActionResult<{ next: "signed_in" | "mfa_required" | "unverified" }>> => {
      const { login } = await import("./service.server");
      return login(data);
    },
  );

export const submitMfaChallenge = createServerFn({ method: "POST" })
  .inputValidator((data: { code: string }) => data)
  .handler(async ({ data }): Promise<ActionResult> => {
    const { verifyMfaChallenge } = await import("./service.server");
    return verifyMfaChallenge(data.code);
  });

export const beginMfaSetup = createServerFn({ method: "POST" })
  .inputValidator((data: { password?: string }) => data)
  .handler(async ({ data }): Promise<ActionResult<MfaSetupStartData>> => {
    const { startMfaSetup } = await import("./service.server");
    return startMfaSetup(data.password);
  });

export const finishMfaSetup = createServerFn({ method: "POST" })
  .inputValidator((data: { handle: string; code: string }) => data)
  .handler(async ({ data }): Promise<ActionResult<{ replaced: boolean }>> => {
    const { confirmMfaSetup } = await import("./service.server");
    return confirmMfaSetup(data);
  });

export const sendVerificationEmail = createServerFn({ method: "POST" })
  .inputValidator((data: { email: string }) => data)
  .handler(async ({ data }): Promise<ActionResult<{ emailSent: boolean }>> => {
    const { resendVerification } = await import("./service.server");
    return resendVerification(data.email);
  });

export const confirmEmailAddress = createServerFn({ method: "POST" })
  .inputValidator((data: { token: string }) => data)
  .handler(async ({ data }): Promise<ActionResult> => {
    const { verifyEmail } = await import("./service.server");
    return verifyEmail(data.token);
  });

export const requestPasswordResetEmail = createServerFn({ method: "POST" })
  .inputValidator((data: { email: string }) => data)
  .handler(async ({ data }): Promise<ActionResult<{ emailSent: boolean }>> => {
    const { requestPasswordReset } = await import("./service.server");
    return requestPasswordReset(data);
  });

export const setNewPassword = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => data)
  .handler(async ({ data }): Promise<ActionResult> => {
    const { resetPassword } = await import("./service.server");
    return resetPassword(data);
  });

export const signOutOfPortal = createServerFn({ method: "POST" }).handler(
  async (): Promise<ActionResult> => {
    const { signOut } = await import("./service.server");
    return signOut();
  },
);

export const fetchSecurityOverview = createServerFn({ method: "GET" }).handler(
  async (): Promise<ActionResult<SecurityOverviewData>> => {
    const { securityOverview } = await import("./service.server");
    return securityOverview();
  },
);
