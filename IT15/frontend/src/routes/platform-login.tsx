import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Coffee } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { loginUser, roleHome, signOut, useSession } from "@/lib/auth-store";
import coffeeHero from "@/assets/coffee-hero.jpg";

export const Route = createFileRoute("/platform-login")({
  head: () => ({
    meta: [
      { title: "Platform Admin Sign In — Brewlytics" },
      { name: "description", content: "Sign in to the Brewlytics Platform Admin console." },
    ],
  }),
  component: PlatformLoginPage,
});

function PlatformLoginPage() {
  const navigate = useNavigate();
  const { user, ready } = useSession();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (ready && user) {
      // Always redirect to role home - password change modal will show if needed
      navigate({ to: roleHome[user.role] });
    }
  }, [ready, user, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const sessionUser = await loginUser(username.trim(), password);
      if (sessionUser.role !== "SuperAdmin" && sessionUser.role !== "platform") {
        signOut();
        setError("This login is for Platform Admin only.");
        return;
      }
      
      // Redirect to platform - password change modal will show if needed
      navigate({ to: "/platform" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-screen w-full lg:grid-cols-2">
      <div className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-[var(--accent)] to-[var(--secondary)] p-10 lg:flex">
        <div className="flex items-center gap-2 text-foreground">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Coffee className="h-5 w-5" />
          </div>
          <span className="font-display text-2xl font-semibold">Brewlytics</span>
        </div>
        <div className="relative">
          <img
            src={coffeeHero}
            alt="Cup of coffee with beans"
            width={1024}
            height={1024}
            className="mx-auto w-full max-w-md drop-shadow-xl"
          />
          <div className="mt-6 max-w-md">
            <h2 className="font-display text-3xl font-semibold leading-tight">
              Platform admin access
            </h2>
            <p className="mt-3 text-muted-foreground">
              Sign in with your platform admin credentials to manage subscriptions and cafes.
            </p>
          </div>
        </div>
        <div className="text-xs text-muted-foreground">© Brewlytics 2026</div>
      </div>

      <div className="flex items-center justify-center px-6 py-12 lg:px-12">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-2 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <Coffee className="h-5 w-5" />
            </div>
            <span className="font-display text-2xl font-semibold">Brewlytics</span>
          </div>

          <h1 className="font-display text-3xl font-semibold">Platform Admin Sign In</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Use a SuperAdmin account to access the platform console.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <Label htmlFor="username">Username</Label>
              <Input
                id="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="platform.admin"
                className="mt-1.5"
                required
              />
            </div>
            <div>
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1.5"
                required
              />
            </div>

            {error && (
              <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {error}
              </div>
            )}

            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 text-sm text-muted-foreground">
                <Checkbox defaultChecked /> Remember me
              </label>
            </div>
            <Button type="submit" className="w-full" size="lg" disabled={submitting}>
              {submitting ? "Signing in…" : "Sign In to Platform"}
            </Button>
            <p className="text-center text-sm text-muted-foreground">
              Not a platform admin?{" "}
              <Link to="/login" className="font-medium text-primary hover:underline">
                Back to cafe sign in
              </Link>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
