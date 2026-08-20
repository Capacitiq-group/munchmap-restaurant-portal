import { useState } from "react";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";

import { AuthPanel, Field, FormMessage } from "@/components/auth-panel";
import { Button } from "@/components/ui/button";
import { fetchSession, signIn, submitMfaChallenge } from "@/lib/auth/auth.functions";
import { loginSchema, mfaCodeInputSchema, fieldErrors } from "@/lib/validation/auth";

export const Route = createFileRoute("/auth/login")({
  head: () => ({
    meta: [
      { title: "Sign in — MunchMap for restaurants" },
      { name: "description", content: "Sign in to manage your restaurant on MunchMap." },
      { property: "og:title", content: "Sign in — MunchMap for restaurants" },
      { property: "og:description", content: "Sign in to manage your restaurant on MunchMap." },
    ],
  }),
  loader: async () => ({ session: await fetchSession() }),
  component: LoginPage,
});

function LoginPage() {
  const { session } = Route.useLoaderData();
  const router = useRouter();
  const login = useServerFn(signIn);
  const verifyCode = useServerFn(submitMfaChallenge);

  const [stage, setStage] = useState<"password" | "code">(
    session.status === "mfa_required" ? "code" : "password",
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | undefined>(undefined);
  const [busy, setBusy] = useState(false);

  async function handlePassword(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const parsed = loginSchema.safeParse({
      email: String(data.get("email") ?? ""),
      password: String(data.get("password") ?? ""),
    });
    if (!parsed.success) {
      setFormError(undefined);
      setErrors(fieldErrors(parsed.error));
      return;
    }

    setErrors({});
    setFormError(undefined);
    setBusy(true);
    const result = await login({ data: parsed.data });
    setBusy(false);

    if (!result.ok) {
      setErrors(result.fields ?? {});
      setFormError(result.message);
      return;
    }
    if (result.next === "mfa_required") {
      setStage("code");
      return;
    }
    if (result.next === "unverified") {
      await router.navigate({ to: "/auth/verify-email" });
      return;
    }
    toast.success("You are signed in");
    await router.invalidate();
    await router.navigate({ to: "/app/dashboard" });
  }

  async function handleCode(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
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
    const result = await verifyCode({ data: { code: parsed.data.code } });
    setBusy(false);

    if (!result.ok) {
      setFormError(result.message);
      if (result.code === "mfa_challenge_expired") setStage("password");
      return;
    }
    toast.success("You are signed in");
    await router.invalidate();
    await router.navigate({ to: "/app/dashboard" });
  }

  if (stage === "code") {
    return (
      <AuthPanel
        title="Enter your code"
        description="Enter the code from your authenticator app."
        footer={
          <button
            type="button"
            className="text-sm underline underline-offset-4"
            onClick={() => {
              setStage("password");
              setFormError(undefined);
            }}
          >
            Start again with your email and password
          </button>
        }
      >
        <form noValidate className="flex flex-col gap-4" onSubmit={handleCode}>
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
            {busy ? "Checking your code…" : "Confirm code and sign in"}
          </Button>
        </form>
      </AuthPanel>
    );
  }

  return (
    <AuthPanel
      title="Sign in"
      description="Sign in to your restaurant account."
      footer={
        <div className="flex flex-col gap-1 text-sm">
          <Link to="/auth/forgot-password" className="underline underline-offset-4">
            Reset your password
          </Link>
          <Link to="/auth/register" className="underline underline-offset-4">
            Create a restaurant account
          </Link>
        </div>
      }
    >
      <form noValidate className="flex flex-col gap-4" onSubmit={handlePassword}>
        {formError ? <FormMessage tone="error">{formError}</FormMessage> : null}
        <Field
          name="email"
          label="Email address"
          type="email"
          autoComplete="email"
          {...(errors["email"] ? { error: errors["email"] } : {})}
        />
        <Field
          name="password"
          label="Password"
          type="password"
          autoComplete="current-password"
          {...(errors["password"] ? { error: errors["password"] } : {})}
        />
        <Button type="submit" disabled={busy}>
          {busy ? "Signing you in…" : "Sign in"}
        </Button>
      </form>
    </AuthPanel>
  );
}
