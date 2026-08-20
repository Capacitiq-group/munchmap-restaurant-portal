import { createFileRoute } from "@tanstack/react-router";

import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/states";

export const Route = createFileRoute("/app/reviews")({
  head: () => ({
    meta: [
      { title: "Reviews — MunchMap for restaurants" },
      { name: "description", content: "Read what customers say about your restaurant." },
      { property: "og:title", content: "Reviews — MunchMap for restaurants" },
      { property: "og:description", content: "Read what customers say about your restaurant." },
    ],
  }),
  component: ReviewsPage,
});

function ReviewsPage() {
  return (
    <>
      <PageHeader title="Reviews" description="Customer reviews and your replies will show here." />
      <EmptyState
        title="No reviews to show"
        description="Reviews start arriving after you take your first orders. Set up your restaurant to get going."
      />
    </>
  );
}
