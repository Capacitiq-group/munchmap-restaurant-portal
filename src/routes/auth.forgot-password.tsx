import { createFileRoute, Link } from "@tanstack/react-router";

import { AuthFormShell } from "@/components/auth-form-shell";

export const Route = createFileRoute("/auth/forgot-password")({
  head: () => ({
    meta: [
      { title: "Reset your password — MunchMap for restaurants" },
      {
        name: "description",
        content: "Reset the password for your MunchMap restaurant account.",
      },
      { property: "og:title", content: "Reset your password — MunchMap for restaurants" },
      {
        property: "og:description",
        content: "Reset the password for your MunchMap restaurant account.",
      },
    ],
  }),
  component: ForgotPasswordPage,
});

function ForgotPasswordPage() {
  return (
    <div className="flex flex-col gap-4">
      <p className="rounded-md border border-accent bg-muted px-3 py-2 text-sm text-foreground">
        Password resets are switched on in the next release. Nothing is sent from this page yet.
      </p>
      <AuthFormShell
        title="Reset your password"
        description="Enter the email address you use for MunchMap and we will send you a reset link."
        submitLabel="Send password reset link"
        fields={[{ name: "email", label: "Email address", type: "email", autoComplete: "email" }]}
        footer={
          <p className="text-sm">
            Remembered it?{" "}
            <Link to="/auth/login" className="underline underline-offset-4">
              Go back to sign in
            </Link>
          </p>
        }
      />
    </div>
  );
}
