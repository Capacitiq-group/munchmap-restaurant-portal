import { createFileRoute } from "@tanstack/react-router";

import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/states";

export const Route = createFileRoute("/app/orders")({
  head: () => ({
    meta: [
      { title: "Orders — MunchMap for restaurants" },
      { name: "description", content: "See and handle the orders customers place with you." },
      { property: "og:title", content: "Orders — MunchMap for restaurants" },
      {
        property: "og:description",
        content: "See and handle the orders customers place with you.",
      },
    ],
  }),
  component: OrdersPage,
});

function OrdersPage() {
  return (
    <>
      <PageHeader title="Orders" description="Incoming and past orders will be listed here." />
      <EmptyState
        title="Orders are not switched on yet"
        description="You cannot receive orders until your restaurant is set up and your menu is published. Start with your restaurant details."
      />
    </>
  );
}
