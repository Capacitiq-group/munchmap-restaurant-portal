import { useEffect, useState } from "react";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";

import { AuthPanel, Field, FormMessage } from "@/components/auth-panel";
import { Button } from "@/components/ui/button";
import { beginMfaSetup, fetchSession, finishMfaSetup } from "@/lib/auth/auth.functions";
import type { MfaSetupStartData } from "@/lib/auth/service.server";
import { fieldErrors, mfaCodeInputSchema } from "@/lib/validation/auth";

export const Route = createFileRoute("/auth/mfa-setup")({
  head: () => ({
    meta: [
      { title: "Set up your authenticator app — MunchMap for restaurants" },
      {
        name: "description",
        content: "Add an authenticator app to your MunchMap restaurant account.",
      },
      {
        property: "og:title",
        content: "Set up your authenticator app — MunchMap for restaurants",
      },
      {
        property: "og:description",
        content: "Add an authenticator app to your MunchMap restaurant account.",
      },
    ],
  }),
  loader: async () => ({ session: await fetchSession() }),
  component: MfaSetupPage,
});

function MfaSetupPage() {
  const { session } = Route.useLoaderData();
  const router = useRouter();
  const start = useServerFn(beginMfaSetup);
  const finish = useServerFn(finishMfaSetup);

  const [setup, setSetup] = useState<MfaSetupStartData | undefined>(undefined);
  const [needsPassword, setNeedsPassword] = useState(false);
  const [formError, setFormError] = useState<string | undefined>(undefined);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(true);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const result = await start({ data: {} });
      if (cancelled) return;
      setBusy(false);
      if (result.ok) {
        setSetup(result);
        return;
      }
      // An account that already has an authenticator must confirm its password
      // before the enrolment can be moved to another device.
      if (result.code === "invalid_input") {
        setNeedsPassword(true);
        return;
      }
      setFormError(result.message);
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handlePassword(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const password = String(data.get("password") ?? "");
    if (password.length === 0) {
      setErrors({ password: "Enter your password." });
      return;
    }

    setErrors({});
    setFormError(undefined);
    setBusy(true);
    const result = await start({ data: { password } });
    setBusy(false);

    if (!result.ok) {
      setFormError(result.message);
      return;
    }
    setNeedsPassword(false);
    setSetup(result);
  }

  async function handleConfirm(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!setup) return;
    const data = new FormData(event.currentTarget);
    const parsed = mfaCodeInputSchema.safeParse({ code: String(data.get("code") ?? "") });
    if (!parsed.success) {
      setFormError(undefined);
      setErrors(fieldErrors(parsed.error));
      return;
    }

    setErrors({});
    setFormError(undefined);
    setBusy(true);
    const result = await finish({ data: { handle: setup.handle, code: parsed.data.code } });
    setBusy(false);

    if (!result.ok) {
      setFormError(result.message);
      return;
    }
    toast.success(
      result.replaced ? "Your authenticator app was replaced." : "Authenticator app is set up.",
    );
    await router.invalidate();
    await router.navigate({ to: "/app/dashboard" });
  }

  if (session.status === "unauthenticated") {
    return (
      <AuthPanel title="Sign in first" description="Sign in before setting up an authenticator app.">
        <Button asChild>
          <Link to="/auth/login">Go to sign in</Link>
        </Button>
      </AuthPanel>
    );
  }

  if (needsPassword) {
    return (
      <AuthPanel
        title="Confirm your password"
        description="This account already has an authenticator app. Confirm your password to move it to another device."
      >
        <form noValidate className="flex flex-col gap-4" onSubmit={handlePassword}>
          {formError ? <FormMessage tone="error">{formError}</FormMessage> : null}
          <Field
            name="password"
            label="Your password"
            type="password"
            autoComplete="current-password"
            {...(errors["password"] ? { error: errors["password"] } : {})}
          />
          <Button type="submit" disabled={busy}>
            {busy ? "Checking…" : "Continue"}
          </Button>
        </form>
      </AuthPanel>
    );
  }

  if (!setup) {
    return (
      <AuthPanel title="Set up your authenticator app" description="Preparing your setup code.">
        {formError ? (
          <FormMessage tone="error">{formError}</FormMessage>
        ) : (
          <FormMessage tone="info">Loading…</FormMessage>
        )}
      </AuthPanel>
    );
  }

  return (
    <AuthPanel
      title={setup.replacing ? "Replace your authenticator app" : "Set up your authenticator app"}
      description="Scan the square code with Google Authenticator, Microsoft Authenticator, 1Password or any similar app, then enter the 6 digit code it shows."
      footer={
        <p className="text-xs text-muted-foreground">
          This code is shown once. If you leave this page you will start again.
        </p>
      }
    >
      <div className="flex flex-col gap-5">
        <div className="flex flex-col items-center gap-3">
          <img
            src={setup.qrDataUrl}
            alt="Square code to scan with your authenticator app"
            width={200}
            height={200}
            className="rounded-md border bg-card p-2"
          />
          <div className="text-center">
            <p className="text-xs text-muted-foreground">Cannot scan? Type this key instead:</p>
            <code className="mt-1 block break-all rounded-md bg-muted px-2 py-1 text-xs">
              {setup.secret}
            </code>
          </div>
        </div>

        <form noValidate className="flex flex-col gap-4" onSubmit={handleConfirm}>
          {formError ? <FormMessage tone="error">{formError}</FormMessage> : null}
          <Field
            name="code"
            label="6 digit code"
            autoComplete="one-time-code"
            inputMode="numeric"
            maxLength={6}
            {...(errors["code"] ? { error: errors["code"] } : {})}
          />
          <Button type="submit" disabled={busy}>
            {busy ? "Checking your code…" : "Confirm and finish setup"}
          </Button>
        </form>
      </div>
    </AuthPanel>
  );
    }
            
