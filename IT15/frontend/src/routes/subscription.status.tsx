import { createFileRoute } from "@tanstack/react-router";
import { Calendar, CreditCard, TrendingUp } from "lucide-react";
import { ProtectedShell } from "@/components/protected-shell";
import { PageHeader, Panel, StatusPill } from "@/components/ui-kit";
import { Button } from "@/components/ui/button";
import { useApi } from "@/lib/api";
import { useSession } from "@/lib/auth-store";
import type { SubscriptionDto, SubscriptionPlanDto } from "@/lib/api-types";

export const Route = createFileRoute("/subscription/status")({
  head: () => ({ meta: [{ title: "Subscription Status — Brewlytics" }] }),
  component: () => (
    <ProtectedShell>
      <SubscriptionStatusPage />
    </ProtectedShell>
  ),
});

function SubscriptionStatusPage() {
  const { user } = useSession();
  const { data: subscriptions, loading: subsLoading } = useApi<SubscriptionDto[]>("/subscriptions");
  const { data: plans } = useApi<SubscriptionPlanDto[]>("/subscriptionplans");

  const activeSub = subscriptions?.find(
    (s) => s.cafeId === user?.cafeId && (s.status === "Active" || s.status === "Pending")
  );
  const plan = plans?.find((p) => p.planId === activeSub?.planId);

  const daysRemaining = activeSub?.endDate
    ? Math.max(0, Math.ceil((new Date(activeSub.endDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24)))
    : 0;

  const isExpired = activeSub?.status === "Expired" || (activeSub?.endDate && new Date(activeSub.endDate) < new Date());

  return (
    <>
      <PageHeader
        title="Subscription Status & Billing"
        subtitle="Manage your cafe's subscription plan and billing information"
      />

      {subsLoading && (
        <Panel title="Loading">
          <p className="text-sm text-muted-foreground">Loading subscription details...</p>
        </Panel>
      )}

      {!subsLoading && !activeSub && (
        <Panel title="No Active Subscription">
          <p className="text-sm text-muted-foreground mb-4">
            You don't have an active subscription. Contact support to activate your plan.
          </p>
        </Panel>
      )}

      {!subsLoading && activeSub && plan && (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-6">
            <Panel title="Current Plan">
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-3">
                    <h3 className="font-display text-2xl font-semibold">{plan.planName}</h3>
                    <StatusPill
                      status={
                        isExpired
                          ? "Expired"
                          : activeSub.status === "Pending"
                          ? "Pending"
                          : activeSub.status === "Cancelled"
                          ? "Cancelled"
                          : "Active"
                      }
                    />
                  </div>
                  <p className="mt-2 text-sm text-muted-foreground">
                    {plan.maxBranches === 999 ? "Unlimited" : `Up to ${plan.maxBranches}`} branches ·{" "}
                    {plan.maxEmployees === 999 ? "Unlimited" : `${plan.maxEmployees}`} employees
                  </p>
                </div>
                <div className="text-right">
                  <div className="font-display text-3xl font-semibold">₱{plan.price}</div>
                  <p className="text-sm text-muted-foreground">per {plan.durationDays} days</p>
                </div>
              </div>

              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <div className="flex items-start gap-3 rounded-lg border bg-card p-4">
                  <Calendar className="h-5 w-5 text-primary mt-0.5" />
                  <div>
                    <p className="text-xs text-muted-foreground">Start Date</p>
                    <p className="font-medium">
                      {activeSub.startDate
                        ? new Date(activeSub.startDate).toLocaleDateString()
                        : "—"}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3 rounded-lg border bg-card p-4">
                  <Calendar className="h-5 w-5 text-primary mt-0.5" />
                  <div>
                    <p className="text-xs text-muted-foreground">End Date</p>
                    <p className="font-medium">
                      {activeSub.endDate
                        ? new Date(activeSub.endDate).toLocaleDateString()
                        : "—"}
                    </p>
                  </div>
                </div>
              </div>

              {!isExpired && daysRemaining > 0 && (
                <div className="mt-4 rounded-lg border bg-muted/50 p-4">
                  <p className="text-sm">
                    <span className="font-semibold">{daysRemaining} days</span> remaining in your
                    current billing cycle
                  </p>
                </div>
              )}

              {isExpired && (
                <div className="mt-4 rounded-lg border border-destructive/40 bg-destructive/10 p-4">
                  <p className="text-sm text-destructive font-medium">
                    Your subscription has expired. Renew now to continue using Brewlytics.
                  </p>
                </div>
              )}
            </Panel>

            <Panel title="Plan Features">
              <ul className="space-y-2">
                {JSON.parse(plan.features || "[]").map((feature: string, i: number) => (
                  <li key={i} className="flex items-start gap-2 text-sm">
                    <span className="mt-1.5 inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                    {feature}
                  </li>
                ))}
              </ul>
            </Panel>
          </div>

          <div className="space-y-6">
            <Panel title="Actions">
              <div className="space-y-3">
                {isExpired && (
                  <Button className="w-full" size="lg">
                    <CreditCard className="mr-2 h-4 w-4" />
                    Renew Subscription
                  </Button>
                )}
                <Button variant="outline" className="w-full">
                  <TrendingUp className="mr-2 h-4 w-4" />
                  Upgrade Plan
                </Button>
              </div>
            </Panel>

            <Panel title="Billing Information">
              <div className="space-y-3 text-sm">
                <div>
                  <p className="text-muted-foreground">Payment Reference</p>
                  <p className="font-medium">{activeSub.paymentReference || "—"}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Requested At</p>
                  <p className="font-medium">
                    {activeSub.requestedAt
                      ? new Date(activeSub.requestedAt).toLocaleDateString()
                      : "—"}
                  </p>
                </div>
              </div>
            </Panel>
          </div>
        </div>
      )}
    </>
  );
}
