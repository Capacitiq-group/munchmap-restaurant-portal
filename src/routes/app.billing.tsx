import { createFileRoute } from "@tanstack/react-router";

import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/states";

export const Route = createFileRoute("/app/billing")({
  head: () => ({
    meta: [
      { title: "Billing — MunchMap for restaurants" },
      { name: "description", content: "Your MunchMap plan, invoices and payment details." },
      { property: "og:title", content: "Billing — MunchMap for restaurants" },
      { property: "og:description", content: "Your MunchMap plan, invoices and payment details." },
    ],
  }),
  component: BillingPage,
});

function BillingPage() {
  return (
    <>
      <PageHeader title="Billing" description="Your plan, invoices and payment method." />
      <EmptyState
        title="Billing is not switched on yet"
        description="There is nothing to pay while your account is being set up. Payment details can be added once your restaurant goes live."
      />
    </>
  );
}
