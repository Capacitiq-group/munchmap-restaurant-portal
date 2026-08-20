import { createFileRoute } from "@tanstack/react-router";

import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/states";

export const Route = createFileRoute("/app/onboarding")({
  head: () => ({
    meta: [
      { title: "Set up your restaurant — MunchMap" },
      { name: "description", content: "Add your restaurant details to start using MunchMap." },
      { property: "og:title", content: "Set up your restaurant — MunchMap" },
      {
        property: "og:description",
        content: "Add your restaurant details to start using MunchMap.",
      },
    ],
  }),
  component: OnboardingPage,
});

function OnboardingPage() {
  return (
    <>
      <PageHeader
        title="Set up your restaurant"
        description="The setup steps for your restaurant will live on this page."
      />
      <EmptyState
        title="Setup opens in the next release"
        description="Restaurant details, opening hours and documents are not ready yet. You will be able to complete setup here as soon as sign in is switched on."
      />
    </>
  );
}
