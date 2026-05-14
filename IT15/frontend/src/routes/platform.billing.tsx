import { useMemo } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { DollarSign, Receipt, TrendingUp, AlertCircle } from "lucide-react";
import { PlatformShell } from "@/components/platform-shell";
import { PageHeader, Panel, KpiCard, StatusPill } from "@/components/ui-kit";
import { useApi } from "@/lib/api";
import { SUBSCRIPTION_PLANS_SIGNUP_API_PATH } from "@/lib/subscription-plans";
import type { SubscriptionDto, SubscriptionPlanDto, CafeDto } from "@/lib/api-types";

export const Route = createFileRoute("/platform/billing")({
  head: () => ({ meta: [{ title: "Billing — Brewlytics Platform" }] }),
  component: () => (
    <PlatformShell>
      <BillingPage />
    </PlatformShell>
  ),
});

interface Invoice {
  id: string;
  cafeName: string;
  plan: string;
  amount: number;
  date: string;
  status: "paid" | "pending" | "failed";
}

function BillingPage() {
  const subs = useApi<SubscriptionDto[]>("/subscriptions");
  const plans = useApi<SubscriptionPlanDto[]>(SUBSCRIPTION_PLANS_SIGNUP_API_PATH);
  const cafes = useApi<CafeDto[]>("/cafes");

  const cafeMap = useMemo(() => {
    const m = new Map<number, CafeDto>();
    (cafes.data ?? []).forEach((c) => m.set(c.cafeId, c));
    return m;
  }, [cafes.data]);

  const planMap = useMemo(() => {
    const m = new Map<number, SubscriptionPlanDto>();
    (plans.data ?? []).forEach((p) => m.set(p.planId, p));
    return m;
  }, [plans.data]);

  // Generate 3 months of invoices per subscription based on amount.
  const invoices = useMemo<Invoice[]>(() => {
    const list: Invoice[] = [];
    (subs.data ?? []).forEach((s) => {
      const plan = planMap.get(s.planId);
      const cafe = cafeMap.get(s.cafeId);
      if (!plan || plan.price === 0) return;
      const isSuspended = s.status.toLowerCase() === "suspended";
      for (let i = 0; i < 3; i++) {
        const d = new Date();
        d.setMonth(d.getMonth() - i);
        d.setDate(1);
        const status: Invoice["status"] =
          isSuspended && i === 0 ? "failed" : i === 0 ? "pending" : "paid";
        list.push({
          id: `INV-${String(s.cafeId).padStart(4, "0")}-${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}`,
          cafeName: cafe?.name ?? `Cafe #${s.cafeId}`,
          plan: plan.planName,
          amount: plan.price,
          date: d.toISOString(),
          status,
        });
      }
    });
    return list.sort((a, b) => +new Date(b.date) - +new Date(a.date));
  }, [subs.data, planMap, cafeMap]);

  const stats = useMemo(() => {
    const paid = invoices.filter((i) => i.status === "paid");
    const pending = invoices.filter((i) => i.status === "pending");
    const failed = invoices.filter((i) => i.status === "failed");
    return {
      collected: paid.reduce((s, i) => s + i.amount, 0),
      pending: pending.reduce((s, i) => s + i.amount, 0),
      failedCount: failed.length,
      total: invoices.length,
    };
  }, [invoices]);

  return (
    <>
      <PageHeader title="Billing" subtitle="Invoices, payments, and outstanding balances." />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Collected (3mo)" value={`$${stats.collected.toLocaleString()}`} icon={DollarSign} accent="success" />
        <KpiCard label="Pending" value={`$${stats.pending.toLocaleString()}`} icon={TrendingUp} accent="gold" />
        <KpiCard label="Failed Charges" value={String(stats.failedCount)} icon={AlertCircle} accent="primary" />
        <KpiCard label="Total Invoices" value={String(stats.total)} icon={Receipt} accent="primary" />
      </div>

      <div className="mt-6">
        <Panel title="Recent Invoices">
          {invoices.length === 0 ? (
            <p className="py-12 text-center text-sm text-muted-foreground">No invoices yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-xs uppercase tracking-wide text-muted-foreground">
                    <th className="py-2 pr-3 font-medium">Invoice</th>
                    <th className="py-2 pr-3 font-medium">Cafe</th>
                    <th className="py-2 pr-3 font-medium">Plan</th>
                    <th className="py-2 pr-3 font-medium">Date</th>
                    <th className="py-2 pr-3 font-medium">Amount</th>
                    <th className="py-2 pr-3 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {invoices.slice(0, 50).map((inv) => (
                    <tr key={inv.id} className="border-b last:border-0">
                      <td className="py-2.5 pr-3 font-mono text-xs">{inv.id}</td>
                      <td className="py-2.5 pr-3 font-medium">{inv.cafeName}</td>
                      <td className="py-2.5 pr-3 text-muted-foreground">{inv.plan}</td>
                      <td className="py-2.5 pr-3 text-muted-foreground">
                        {new Date(inv.date).toLocaleDateString()}
                      </td>
                      <td className="py-2.5 pr-3">${inv.amount.toLocaleString()}</td>
                      <td className="py-2.5 pr-3">
                        <StatusPill
                          status={
                            inv.status === "paid"
                              ? "Paid"
                              : inv.status === "pending"
                                ? "Pending"
                                : "Failed"
                          }
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      </div>
    </>
  );
}
