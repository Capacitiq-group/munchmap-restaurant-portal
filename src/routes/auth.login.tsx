import { createFileRoute, Link } from "@tanstack/react-router";

import { AuthFormShell } from "@/components/auth-form-shell";

export const Route = createFileRoute("/auth/login")({
  head: () => ({
    meta: [
      { title: "Sign in — MunchMap for restaurants" },
      { name: "description", content: "Sign in to manage your restaurant on MunchMap." },
      { property: "og:title", content: "Sign in — MunchMap for restaurants" },
      { property: "og:description", content: "Sign in to manage your restaurant on MunchMap." },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  return (
    <AuthFormShell
      title="Sign in"
      description="Sign in to manage your restaurant."
      submitLabel="Sign in"
      fields={[
        { name: "email", label: "Email address", type: "email", autoComplete: "email" },
        {
          name: "password",
          label: "Password",
          type: "password",
          autoComplete: "current-password",
        },
      ]}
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
    />
  );
}
