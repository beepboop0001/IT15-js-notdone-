import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Coffee } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { loginUser, roleHome, useSession } from "@/lib/auth-store";
import coffeeHero from "@/assets/coffee-hero.jpg";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Sign in — Brewlytics" },
      { name: "description", content: "Sign in to your Brewlytics account." },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const { user, ready } = useSession();
  const [selectedRole, setSelectedRole] = useState<"Owner" | "Manager" | "Accountant" | "Cashier">(
    "Owner",
  );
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
      const sessionUser = await loginUser(username.trim(), password, selectedRole);
      
      // Redirect to role home - password change modal will show if needed
      navigate({ to: roleHome[sessionUser.role] });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-screen w-full lg:grid-cols-2">
      {/* Hero */}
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
              Brew smarter. Pour faster. Grow further.
            </h2>
            <p className="mt-3 text-muted-foreground">
              Multi-branch POS, inventory, finance and AI sales prediction — all in one
              warm place.
            </p>
          </div>
        </div>
        <div className="text-xs text-muted-foreground">© Brewlytics 2026</div>
      </div>

      {/* Form */}
      <div className="flex items-center justify-center px-6 py-12 lg:px-12">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-2 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <Coffee className="h-5 w-5" />
            </div>
            <span className="font-display text-2xl font-semibold">Brewlytics</span>
          </div>

          <h1 className="font-display text-3xl font-semibold">Sign in to your cafe</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Enter the username/email used for your account.
          </p>

          <div className="mt-6 grid grid-cols-4 gap-2">
            {(["Owner", "Manager", "Accountant", "Cashier"] as const).map((role) => (
              <button
                key={role}
                type="button"
                onClick={() => setSelectedRole(role)}
                className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                  selectedRole === role
                    ? "border-primary bg-primary text-primary-foreground"
                    : "bg-card hover:bg-accent"
                }`}
              >
                {role}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <Label htmlFor="username">Username</Label>
              <Input
                id="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="your.username"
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
              <Link to="/forgot-password" className="text-sm font-medium text-primary hover:underline">
                Forgot password?
              </Link>
            </div>
            <Button type="submit" className="w-full" size="lg" disabled={submitting}>
              {submitting ? "Signing in…" : "Sign In"}
            </Button>
            <p className="text-center text-sm text-muted-foreground">
              Don't have an account?{" "}
              <Link to="/verify-email" className="font-medium text-primary hover:underline">
                Create cafe account
              </Link>
            </p>

            <div className="relative my-2">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t" />
              </div>
              <div className="relative flex justify-center">
                <span className="bg-background px-2 text-[10px] uppercase tracking-widest text-muted-foreground">
                  Brewlytics staff
                </span>
              </div>
            </div>
            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={() => navigate({ to: "/platform-login" })}
            >
              Sign in as Platform Admin
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
