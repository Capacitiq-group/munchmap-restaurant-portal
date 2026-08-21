import { useEffect, useState } from "react";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";

import { AuthPanel, Field, FormMessage } from "@/components/auth-panel";
import { Button } from "@/components/ui/button";
import { confirmEmailAddress, fetchSession, sendVerificationEmail } from "@/lib/auth/auth.functions";
import { emailSchema } from "@/lib/validation/auth";

type Search = { token?: string; email?: string };

export const Route = createFileRoute("/auth/verify-email")({
  validateSearch: (search: Record<string, unknown>): Search => ({
    ...(typeof search["token"] === "string" ? { token: search["token"] } : {}),
    ...(typeof search["email"] === "string" ? { email: search["email"] } : {}),
  }),
  head: () => ({
    meta: [
      { title: "Confirm your email address — MunchMap for restaurants" },
      {
        name: "description",
        content: "Confirm the email address on your MunchMap restaurant account.",
      },
      {
        property: "og:title",
        content: "Confirm your email address — MunchMap for restaurants",
      },
      {
        property: "og:description",
        content: "Confirm the email address on your MunchMap restaurant account.",
      },
    ],
  }),
  loader: async () => ({ session: await fetchSession() }),
  component: VerifyEmailPage,
});

function VerifyEmailPage() {
  const { token, email } = Route.useSearch();
  const { session } = Route.useLoaderData();
  const router = useRouter();
  const confirm = useServerFn(confirmEmailAddress);
  const resend = useServerFn(sendVerificationEmail);

  const [state, setState] = useState<"idle" | "checking" | "done" | "failed">(
    token ? "checking" : "idle",
  );
  const [formError, setFormError] = useState<string | undefined>(undefined);
  const [fieldError, setFieldError] = useState<string | undefined>(undefined);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    void (async () => {
      const result = await confirm({ data: { token } });
      if (cancelled) return;
      if (result.ok) {
        setState("done");
        await router.invalidate();
      } else {
        setState("failed");
        setFormError(result.message);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  async function handleResend(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const parsed = emailSchema.safeParse(String(data.get("email") ?? ""));
    if (!parsed.success) {
      setFieldError(parsed.error.issues[0]?.message ?? "Enter a valid email address.");
      return;
    }

    setFieldError(undefined);
    setFormError(undefined);
    setBusy(true);
    const result = await resend({ data: { email: parsed.data } });
    setBusy(false);

    if (!result.ok) {
      setFormError(result.message);
      return;
    }
    toast.success("If that address needs confirming, a new link is on its way.");
  }

  if (state === "checking") {
    return (
      <AuthPanel title="Confirming your email address" description="This only takes a moment.">
        <FormMessage tone="info">Checking your confirmation link…</FormMessage>
      </AuthPanel>
    );
  }

  if (state === "done") {
    return (
      <AuthPanel
        title="Email address confirmed"
        description="Thank you. Your email address is confirmed."
      >
        <div className="flex flex-col gap-3">
          <FormMessage tone="info">
            Next, set up an authenticator app. It is required before you can open the portal.
          </FormMessage>
          <Button asChild>
            <Link to={session.status === "unauthenticated" ? "/auth/login" : "/auth/mfa-setup"}>
              {session.status === "unauthenticated" ? "Sign in" : "Set up authenticator app"}
            </Link>
          </Button>
        </div>
      </AuthPanel>
    );
  }

  const defaultEmail = email ?? session.user?.email ?? "";

  return (
    <AuthPanel
      title="Confirm your email address"
      description="We sent you a link. Open it on this device to confirm your address."
      footer={
        <p className="text-sm">
          <Link to="/auth/login" className="underline underline-offset-4">
            Go back to sign in
          </Link>
        </p>
      }
    >
      <form noValidate className="flex flex-col gap-4" onSubmit={handleResend}>
        {formError ? <FormMessage tone="error">{formError}</FormMessage> : null}
        <Field
          name="email"
          label="Email address"
          type="email"
          autoComplete="email"
          defaultValue={defaultEmail}
          hint="Not received it? Check your spam folder, or send the link again."
          {...(fieldError ? { error: fieldError } : {})}
        />
        <Button type="submit" variant="outline" disabled={busy}>
          {busy ? "Sending the link…" : "Send the link again"}
        </Button>
      </form>
    </AuthPanel>
  );
              }
