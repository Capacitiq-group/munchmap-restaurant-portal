import { createFileRoute, Link } from "@tanstack/react-router";

import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/states";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/app/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — MunchMap for restaurants" },
      {
        name: "description",
        content: "The home screen for your MunchMap restaurant account.",
      },
      { property: "og:title", content: "Dashboard — MunchMap for restaurants" },
      {
        property: "og:description",
        content: "The home screen for your MunchMap restaurant account.",
      },
    ],
  }),
  component: DashboardPage,
});

function DashboardPage() {
  return (
    <>
      <PageHeader
        title="Dashboard"
        description="Your daily overview will appear here once your restaurant is set up."
      />
      <EmptyState
        title="Nothing to show yet"
        description="Your restaurant account has not been set up. Add your restaurant details first, then your orders, menu and reviews will show here."
        action={
          <Button asChild>
            <Link to="/app/onboarding">Add restaurant details</Link>
          </Button>
        }
      />
    </>
  );
}
