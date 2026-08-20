import { Outlet, createFileRoute, Link } from "@tanstack/react-router";

import { ThemeToggle } from "@/components/theme-toggle";

/** Public layout. Sign in itself is implemented in the next build phase. */
export const Route = createFileRoute("/auth")({
  component: AuthLayout,
});

function AuthLayout() {
  return (
    <div className="min-h-screen bg-background">
      <header className="flex items-center justify-between border-b bg-surface px-4 py-3">
        <Link to="/auth/login" className="flex items-center gap-2">
          <span className="grid size-7 place-items-center rounded-md bg-primary text-xs font-bold text-primary-foreground">
            MM
          </span>
          <span className="text-sm font-semibold">MunchMap for restaurants</span>
        </Link>
        <ThemeToggle />
      </header>
      <main className="px-4 py-10 sm:px-6">
        <div className="mx-auto w-full max-w-md">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
