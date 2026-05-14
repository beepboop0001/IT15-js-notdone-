import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Coffee, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordStrengthIndicator } from "@/components/password-strength";
import { validatePassword } from "@/lib/password-validator";
import { cn } from "@/lib/utils";
import {
  registerCompany,
  roleHome,
  useSession,
} from "@/lib/auth-store";
import { useApi } from "@/lib/api";
import { SUBSCRIPTION_PLANS_SIGNUP_API_PATH } from "@/lib/subscription-plans";
import type { SubscriptionPlanDto } from "@/lib/api-types";

export const Route = createFileRoute("/register")({
  head: () => ({
    meta: [
      { title: "Create your cafe account — Brewlytics" },
      {
        name: "description",
        content:
          "Sign your cafe up for Brewlytics. Manage POS, inventory, and analytics across every branch.",
      },
    ],
  }),
  validateSearch: (search: Record<string, unknown>) => {
    return {
      email: (search.email as string) || "",
    };
  },
  component: RegisterPage,
});

function parseFeatures(raw: string): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed.map(String);
  } catch {
    /* fall through */
  }
  return raw.split(/\r?\n|,/).map((s) => s.trim()).filter(Boolean);
}

function RegisterPage() {
  const navigate = useNavigate();
  const { user, ready } = useSession();
  const { email: verifiedEmail } = Route.useSearch();
  const { data: plans, loading: plansLoading, error: plansError } = useApi<
    SubscriptionPlanDto[]
  >(SUBSCRIPTION_PLANS_SIGNUP_API_PATH);

  const [cafeName, setCafeName] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [password, setPassword] = useState("");
  const [planId, setPlanId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  const passwordStrength = validatePassword(password);

  // Redirect if no verified email
  useEffect(() => {
    if (!verifiedEmail) {
      navigate({ to: "/verify-email" });
    }
  }, [verifiedEmail, navigate]);

  // Auto-select first plan once loaded
  useEffect(() => {
    if (plans && plans.length > 0 && planId === null) {
      setPlanId(plans[0].planId);
    }
  }, [plans, planId]);

  useEffect(() => {
    if (ready && user) navigate({ to: roleHome[user.role] });
  }, [ready, user, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!planId) {
      setError("Please select a subscription plan.");
      return;
    }
    if (!verifiedEmail) {
      setError("Email verification required.");
      return;
    }
    if (!passwordStrength.isValid) {
      setError("Password does not meet security requirements.");
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await registerCompany({
        cafeName: cafeName.trim(),
        ownerName: ownerName.trim(),
        email: verifiedEmail,
        password,
        planId,
        businessAddress: address.trim() || undefined,
        phone: phone.trim() || undefined,
      });
      setSuccess(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setSubmitting(false);
    }
  };

  if (success) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[var(--accent)] to-[var(--secondary)] px-4">
        <div className="max-w-md rounded-2xl border bg-card p-8 text-center shadow-sm">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-success/15">
            <Check className="h-8 w-8 text-success" />
          </div>
          <h1 className="font-display text-2xl font-semibold">Account Created!</h1>
          <p className="mt-3 text-sm text-muted-foreground">
            Your cafe account has been created successfully. You can now sign in and start using Brewlytics.
          </p>
          <Button asChild className="mt-6 w-full" size="lg">
            <Link to="/login">Go to Sign In</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-[var(--accent)] to-[var(--secondary)] px-4 py-10 lg:py-16">
      <div className="mx-auto max-w-5xl">
        <Link to="/" className="inline-flex items-center gap-2 text-foreground">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Coffee className="h-5 w-5" />
          </div>
          <span className="font-display text-2xl font-semibold">Brewlytics</span>
        </Link>

        <div className="mt-8 grid gap-8 lg:grid-cols-[1.1fr_1fr]">
          {/* Form */}
          <div className="rounded-2xl border bg-card p-6 shadow-sm lg:p-8">
            <h1 className="font-display text-3xl font-semibold">Create your cafe account</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Complete your cafe registration. Your account will be active immediately.
            </p>

            {verifiedEmail && (
              <div className="mt-4 rounded-lg border border-primary/40 bg-primary/10 px-3 py-2 text-sm">
                <strong>Verified Email:</strong> {verifiedEmail}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <Label htmlFor="cafe">Cafe Name</Label>
                <Input
                  id="cafe"
                  value={cafeName}
                  onChange={(e) => setCafeName(e.target.value)}
                  placeholder="Sunrise Coffee Co."
                  className="mt-1.5"
                  required
                />
              </div>
              <div>
                <Label htmlFor="owner">Owner Name</Label>
                <Input
                  id="owner"
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  placeholder="Jane Roaster"
                  className="mt-1.5"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="phone">Phone (optional)</Label>
                  <Input
                    id="phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+1 555-0100"
                    className="mt-1.5"
                  />
                </div>
                <div>
                  <Label htmlFor="address">Business Address</Label>
                  <Input
                    id="address"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="123 Coffee St."
                    className="mt-1.5"
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create a strong password"
                  className="mt-1.5"
                  required
                />
                {password && (
                  <div className="mt-3">
                    <PasswordStrengthIndicator password={password} />
                  </div>
                )}
              </div>

              {error && (
                <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                  {error}
                </div>
              )}

              <Button type="submit" size="lg" className="w-full" disabled={submitting || plansLoading || !passwordStrength.isValid}>
                {submitting ? "Creating account..." : "Create Cafe Account"}
              </Button>
              <p className="text-center text-sm text-muted-foreground">
                Already have an account?{" "}
                <Link to="/login" className="font-medium text-primary hover:underline">
                  Sign in
                </Link>
              </p>
            </form>
          </div>

          {/* Plan picker — loaded from API */}
          <div className="space-y-3">
            <div>
              <Label className="text-xs uppercase tracking-wide text-muted-foreground">
                Select Plan
              </Label>
              <p className="mt-1 text-sm text-muted-foreground">
                You can change or cancel anytime after approval.
              </p>
            </div>
            {plansLoading && (
              <p className="text-sm text-muted-foreground">Loading plans…</p>
            )}
            {plansError && (
              <p className="text-sm text-destructive">
                Could not load plans. Check that the API is running and try again.
              </p>
            )}
            {!plansLoading && !plansError && (plans?.length ?? 0) === 0 && (
              <p className="text-sm text-muted-foreground">
                No subscription plans are available yet. A platform administrator must add active
                plans first.
              </p>
            )}
            {(plans ?? []).map((p) => {
              const active = p.planId === planId;
              const features = parseFeatures(p.features);
              return (
                <button
                  key={p.planId}
                  type="button"
                  onClick={() => setPlanId(p.planId)}
                  className={cn(
                    "w-full rounded-xl border bg-card p-4 text-left transition-all",
                    active
                      ? "border-primary ring-2 ring-primary/30 shadow-sm"
                      : "hover:border-primary/40",
                  )}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-display text-lg font-semibold">{p.planName}</div>
                      <div className="text-xs text-muted-foreground">
                        {p.durationDays} day cycle · {p.maxBranches} branch{p.maxBranches > 1 ? "es" : ""} · {p.maxEmployees} employees
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-semibold">${p.price}</div>
                      {active && (
                        <div className="mt-1 inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                          <Check className="h-3 w-3" /> Selected
                        </div>
                      )}
                    </div>
                  </div>
                  {features.length > 0 && (
                    <ul className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1 text-xs text-muted-foreground">
                      {features.map((f) => (
                        <li key={f} className="flex items-center gap-1.5">
                          <Check className="h-3 w-3 text-primary" />
                          {f}
                        </li>
                      ))}
                    </ul>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
