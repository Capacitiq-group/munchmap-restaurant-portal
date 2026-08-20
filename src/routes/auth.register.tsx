import { createFileRoute, Link } from "@tanstack/react-router";

import { AuthFormShell } from "@/components/auth-form-shell";

export const Route = createFileRoute("/auth/register")({
  head: () => ({
    meta: [
      { title: "Create a restaurant account — MunchMap" },
      {
        name: "description",
        content: "Create a MunchMap restaurant account to list your restaurant and take orders.",
      },
      { property: "og:title", content: "Create a restaurant account — MunchMap" },
      {
        property: "og:description",
        content: "Create a MunchMap restaurant account to list your restaurant and take orders.",
      },
    ],
  }),
  component: RegisterPage,
});

function RegisterPage() {
  return (
    <div className="flex flex-col gap-4">
      <p className="rounded-md border border-accent bg-muted px-3 py-2 text-sm text-foreground">
        New accounts open in the next release. This page shows the details we will ask for.
      </p>
      <AuthFormShell
        title="Create a restaurant account"
        description="Tell us who manages the restaurant. You add the restaurant details after signing in."
        submitLabel="Create restaurant account"
        fields={[
          { name: "name", label: "Your full name", type: "text", autoComplete: "name" },
          { name: "email", label: "Work email address", type: "email", autoComplete: "email" },
          {
            name: "password",
            label: "Choose a password",
            type: "password",
            autoComplete: "new-password",
          },
        ]}
        footer={
          <p className="text-sm">
            Already have an account?{" "}
            <Link to="/auth/login" className="underline underline-offset-4">
              Sign in instead
            </Link>
          </p>
        }
      />
    </div>
  );
}
