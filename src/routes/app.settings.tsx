import { createFileRoute } from "@tanstack/react-router";

import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/states";
import { useTheme } from "@/components/theme-provider";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/app/settings")({
  head: () => ({
    meta: [
      { title: "Settings — MunchMap for restaurants" },
      { name: "description", content: "Account and appearance settings for your MunchMap portal." },
      { property: "og:title", content: "Settings — MunchMap for restaurants" },
      {
        property: "og:description",
        content: "Account and appearance settings for your MunchMap portal.",
      },
    ],
  }),
  component: SettingsPage,
});

function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const choices = [
    { value: "light", label: "Light" },
    { value: "dark", label: "Dark" },
    { value: "system", label: "Match my device" },
  ] as const;

  return (
    <>
      <PageHeader title="Settings" description="Choose how the portal looks and behaves." />

      <section className="rounded-lg border bg-card p-6" aria-labelledby="appearance-heading">
        <h2 id="appearance-heading" className="text-section-title font-semibold">
          Appearance
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Your choice is saved on this device and applies straight away.
        </p>
        <div className="mt-4">
          <Label className="text-xs text-muted-foreground">Theme</Label>
          <div className="mt-2 flex flex-wrap gap-2">
            {choices.map((choice) => (
              <Button
                key={choice.value}
                variant={theme === choice.value ? "default" : "outline"}
                size="sm"
                aria-pressed={theme === choice.value}
                onClick={() => setTheme(choice.value)}
              >
                {choice.label}
              </Button>
            ))}
          </div>
        </div>
      </section>

      <div className="mt-6">
        <EmptyState
          title="Account settings open after sign in"
          description="Your name, contact details and security options will be editable here once sign in is switched on in the next release."
        />
      </div>
    </>
  );
}
