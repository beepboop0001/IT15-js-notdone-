import { useMemo } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Building2, Users, DollarSign, TrendingUp } from "lucide-react";
import { PlatformShell } from "@/components/platform-shell";
import { PageHeader, KpiCard, Panel } from "@/components/ui-kit";
import { useApi } from "@/lib/api";
import { SUBSCRIPTION_PLANS_SIGNUP_API_PATH } from "@/lib/subscription-plans";
import type {
  CafeDto,
  BranchDto,
  SubscriptionDto,
  SubscriptionPlanDto,
} from "@/lib/api-types";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  LineChart,
  Line,
  Legend,
} from "recharts";

export const Route = createFileRoute("/platform/analytics")({
  head: () => ({ meta: [{ title: "Platform Analytics — Brewlytics" }] }),
  component: () => (
    <PlatformShell>
      <PlatformAnalytics />
    </PlatformShell>
  ),
});

function PlatformAnalytics() {
  const cafes = useApi<CafeDto[]>("/cafes");
  const branches = useApi<BranchDto[]>("/branches");
  const subs = useApi<SubscriptionDto[]>("/subscriptions");
  const plans = useApi<SubscriptionPlanDto[]>(SUBSCRIPTION_PLANS_SIGNUP_API_PATH);

  const cafeList = cafes.data ?? [];
  const branchList = branches.data ?? [];
  const subList = subs.data ?? [];
  const planList = plans.data ?? [];

  const planMap = useMemo(() => {
    const m = new Map<number, SubscriptionPlanDto>();
    planList.forEach((p) => m.set(p.planId, p));
    return m;
  }, [planList]);

  const stats = useMemo(() => {
    const active = subList.filter((s) => s.status.toLowerCase() === "active").length;
    const mrr = subList.reduce((sum, s) => {
      if (s.status.toLowerCase() !== "active") return sum;
      return sum + (planMap.get(s.planId)?.price ?? 0);
    }, 0);
    const arpu = active > 0 ? Math.round(mrr / active) : 0;
    return { active, branchTotal: branchList.length, mrr, arpu, total: cafeList.length };
  }, [cafeList, branchList, subList, planMap]);

  const planSeries = useMemo(
    () =>
      planList.map((p) => ({
        plan: p.planName,
        cafes: subList.filter((s) => s.planId === p.planId).length,
        mrr:
          subList.filter((s) => s.planId === p.planId && s.status.toLowerCase() === "active")
            .length * p.price,
      })),
    [planList, subList],
  );

  // Cumulative branches over last 6 months (cafe DTO has no createdAt)
  const growth = useMemo(() => {
    const months: { month: string; date: Date }[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      d.setDate(1);
      months.push({ month: d.toLocaleString("en", { month: "short" }), date: d });
    }
    return months.map(({ month, date }) => {
      const next = new Date(date);
      next.setMonth(date.getMonth() + 1);
      return {
        month,
        branches: branchList.filter((b) => new Date(b.createdAt) < next).length,
      };
    });
  }, [branchList]);

  return (
    <>
      <PageHeader title="Platform Analytics" subtitle="Network-wide growth, revenue, and adoption metrics." />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Total Cafes" value={String(stats.total)} icon={Building2} accent="primary" />
        <KpiCard label="Total Branches" value={String(stats.branchTotal)} icon={Users} accent="gold" />
        <KpiCard label="MRR" value={`$${stats.mrr.toLocaleString()}`} icon={DollarSign} accent="success" />
        <KpiCard label="ARPU" value={`$${stats.arpu}`} delta="per active cafe" icon={TrendingUp} accent="primary" />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Panel title="Cafes per Plan">
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={planSeries}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                <XAxis dataKey="plan" stroke="var(--muted-foreground)" fontSize={12} />
                <YAxis stroke="var(--muted-foreground)" fontSize={12} allowDecimals={false} />
                <Tooltip contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 8 }} />
                <Bar dataKey="cafes" fill="var(--primary)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel title="Cumulative Branch Growth">
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={growth}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                <XAxis dataKey="month" stroke="var(--muted-foreground)" fontSize={12} />
                <YAxis stroke="var(--muted-foreground)" fontSize={12} allowDecimals={false} />
                <Tooltip contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 8 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line type="monotone" dataKey="branches" stroke="var(--gold)" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      </div>

      <div className="mt-6">
        <Panel title="Revenue by Plan">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="py-2 pr-3 font-medium">Plan</th>
                  <th className="py-2 pr-3 font-medium">Cafes</th>
                  <th className="py-2 pr-3 font-medium">MRR</th>
                </tr>
              </thead>
              <tbody>
                {planSeries.map((p) => (
                  <tr key={p.plan} className="border-b last:border-0">
                    <td className="py-2.5 pr-3 font-medium">{p.plan}</td>
                    <td className="py-2.5 pr-3">{p.cafes}</td>
                    <td className="py-2.5 pr-3">${p.mrr.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>
    </>
  );
}
