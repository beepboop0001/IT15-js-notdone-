import { createFileRoute, Link } from "@tanstack/react-router";
import { ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSession, roleHome } from "@/lib/auth-store";

export const Route = createFileRoute("/unauthorized")({
  head: () => ({
    meta: [
      { title: "Unauthorized — Brewlytics" },
      { name: "description", content: "You don't have access to this page." },
    ],
  }),
  component: UnauthorizedPage,
});

function UnauthorizedPage() {
  const { user } = useSession();
  const home = user ? roleHome[user.role] : "/login";
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-6">
      <div className="max-w-md text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
          <ShieldAlert className="h-7 w-7" />
        </div>
        <h1 className="font-display text-3xl font-semibold">Access denied</h1>
        <p className="mt-2 text-muted-foreground">
          Your role ({user?.role ?? "guest"}) doesn't have permission to view this page.
          Please contact your cafe owner if you think this is a mistake.
        </p>
        <Button asChild className="mt-6">
          <Link to={home}>Back to {user ? "your dashboard" : "sign in"}</Link>
        </Button>
      </div>
    </div>
  );
}
