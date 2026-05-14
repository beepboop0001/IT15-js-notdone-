import { createFileRoute, Navigate } from "@tanstack/react-router";
import { useSession, roleHome } from "@/lib/auth-store";

export const Route = createFileRoute("/")({
  component: Index,
});

function Index() {
  const { user, ready } = useSession();
  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }
  return user ? <Navigate to={roleHome[user.role]} /> : <Navigate to="/landing" />;
}
