import { Outlet, createFileRoute } from "@tanstack/react-router";

import { AppShell } from "@/components/app-shell";

/**
 * Application layout.
 *
 * Route protection is intentionally NOT implemented in this build. The next
 * build phase adds an authentication check in beforeLoad here, which will
 * cover every /app/* route at once.
 */
export const Route = createFileRoute("/app")({
  component: AppLayout,
});

function AppLayout() {
  return (
    <AppShell>
      <Outlet />
    </AppShell>
  );
}
