import { useState, type ReactNode } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type FieldSpec = {
  name: string;
  label: string;
  type: "email" | "password" | "text";
  autoComplete?: string;
};

/**
 * Accessible form foundation used by the public auth screens.
 *
 * Authentication is NOT implemented in this build. The form validates input
 * and then tells the user plainly that sign in is not switched on yet — it
 * never fakes a success or fails silently. The next build replaces
 * handleSubmit with real PocketBase calls plus server-side validation.
 */
export function AuthFormShell({
  title,
  description,
  fields,
  submitLabel,
  footer,
}: {
  title: string;
  description: string;
  fields: FieldSpec[];
  submitLabel: string;
  footer?: ReactNode;
}) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  function validate(data: FormData): Record<string, string> {
    const next: Record<string, string> = {};
    for (const field of fields) {
      const value = String(data.get(field.name) ?? "").trim();
      if (!value) {
        next[field.name] = `${field.label} is required.`;
        continue;
      }
      if (field.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
        next[field.name] = "Enter a valid email address, for example name@restaurant.co.za.";
      }
      if (field.type === "password" && value.length < 8) {
        next[field.name] = "Use at least 8 characters.";
      }
    }
    return next;
  }

  return (
    <section className="rounded-lg border bg-card p-6 shadow-surface">
      <h1 className="text-page-title font-semibold tracking-tight">{title}</h1>
      <p className="mt-1 text-sm text-muted-foreground">{description}</p>

      <form
        noValidate
        className="mt-6 flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          const found = validate(data);
          setErrors(found);
          if (Object.keys(found).length > 0) {
            toast.error("Check the highlighted fields", {
              description: "Some details are missing or not valid.",
            });
            return;
          }
          setSubmitting(true);
          toast.info("Sign in is not switched on yet", {
            description: "Accounts open in the next release. Nothing was sent.",
          });
          setSubmitting(false);
        }}
      >
        {fields.map((field) => {
          const errorId = `${field.name}-error`;
          const error = errors[field.name];
          return (
            <div key={field.name} className="flex flex-col gap-1.5">
              <Label htmlFor={field.name}>
                {field.label} <span className="text-muted-foreground">(required)</span>
              </Label>
              <Input
                id={field.name}
                name={field.name}
                type={field.type}
                autoComplete={field.autoComplete}
                required
                aria-invalid={Boolean(error)}
                aria-describedby={error ? errorId : undefined}
                disabled={submitting}
              />
              {error ? (
                <p id={errorId} role="alert" className="text-sm text-danger">
                  {error}
                </p>
              ) : null}
            </div>
          );
        })}

        <Button type="submit" disabled={submitting}>
          {submitLabel}
        </Button>
      </form>

      {footer ? <div className="mt-6">{footer}</div> : null}
    </section>
  );
}
