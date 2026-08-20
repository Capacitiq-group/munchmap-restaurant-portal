import { createFileRoute } from "@tanstack/react-router";

import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/states";

export const Route = createFileRoute("/app/menu")({
  head: () => ({
    meta: [
      { title: "Menu — MunchMap for restaurants" },
      { name: "description", content: "Build and update the menu customers order from." },
      { property: "og:title", content: "Menu — MunchMap for restaurants" },
      {
        property: "og:description",
        content: "Build and update the menu customers order from.",
      },
    ],
  }),
  component: MenuPage,
});

function MenuPage() {
  return (
    <>
      <PageHeader title="Menu" description="Your dishes, prices and categories will live here." />
      <EmptyState
        title="Menu tools are not ready yet"
        description="Menu items cannot be added until your restaurant account is set up and sign in is switched on. Finish setup first and this page will open."
      />
    </>
  );
}
