import { useState } from "react";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";

import { AuthPanel, Field, FormMessage } from "@/components/auth-panel";
import { Button } from "@/components/ui/button";
import { registerAccount } from "@/lib/auth/auth.functions";
import { PASSWORD_RULES_TEXT, fieldErrors, registerSchema } from "@/lib/validation/auth";

export const Route = createFileRoute("/auth/register")({
  head: () => ({
    meta: [
      { title: "Create a restaurant account — MunchMap for restaurants" },
      {
        name: "description",
        content: "Create a MunchMap account for your restaurant and start setting up your listing.",
      },
      {
        property: "og:title",
        content: "Create a restaurant account — MunchMap for restaurants",
      },
      {
        property: "og:description",
        content: "Create a MunchMap account for your restaurant and start setting up your listing.",
      },
    ],
  }),
  component: RegisterPage,
});

function RegisterPage() {
  const router = useRouter();
  const createAccount = useServerFn(registerAccount);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | undefined>(undefined);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const parsed = registerSchema.safeParse({
      name: String(data.get("name") ?? ""),
      restaurantName: String(data.get("restaurantName") ?? ""),
      email: String(data.get("email") ?? ""),
      password: String(data.get("password") ?? ""),
      passwordConfirm: String(data.get("passwordConfirm") ?? ""),
    });
    if (!parsed.success) {
      setFormError(undefined);
      setErrors(fieldErrors(parsed.error));
      return;
    }

    setErrors({});
    setFormError(undefined);
    setBusy(true);
    const result = await createAccount({ data: parsed.data });
    setBusy(false);

    if (!result.ok) {
      setErrors(result.fields ?? {});
      setFormError(result.message);
      return;
    }

    toast.success("Account created. Check your email to confirm it.");
    await router.navigate({
      to: "/auth/verify-email",
      search: { email: result.email },
    });
  }

  return (
    <AuthPanel
      title="Create a restaurant account"
      description="You will confirm your email address next, then set up an authenticator app."
      footer={
        <p className="text-sm">
          Already have an account?{" "}
          <Link to="/auth/login" className="underline underline-offset-4">
            Sign in
          </Link>
        </p>
      }
    >
      <form noValidate className="flex flex-col gap-4" onSubmit={handleSubmit}>
        {formError ? <FormMessage tone="error">{formError}</FormMessage> : null}
        <Field
          name="name"
          label="Your full name"
          autoComplete="name"
          {...(errors["name"] ? { error: errors["name"] } : {})}
        />
        <Field
          name="restaurantName"
          label="Restaurant name"
          autoComplete="organization"
          {...(errors["restaurantName"] ? { error: errors["restaurantName"] } : {})}
        />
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
          autoComplete="new-password"
          hint={PASSWORD_RULES_TEXT}
          {...(errors["password"] ? { error: errors["password"] } : {})}
        />
        <Field
          name="passwordConfirm"
          label="Confirm password"
          type="password"
          autoComplete="new-password"
          {...(errors["passwordConfirm"] ? { error: errors["passwordConfirm"] } : {})}
        />
        <Button type="submit" disabled={busy}>
          {busy ? "Creating your account…" : "Create account"}
        </Button>
      </form>
    </AuthPanel>
  );
}
  
