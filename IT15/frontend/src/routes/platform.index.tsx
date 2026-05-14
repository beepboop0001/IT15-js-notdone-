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
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";

export const Route = createFileRoute("/platform/")({
  head: () => ({ meta: [{ title: "Platform Overview — Brewlytics" }] }),
  component: () => (
    <PlatformShell>
      <PlatformOverview />
    </PlatformShell>
  ),
});

function PlatformOverview() {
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
    return {
      total: cafeList.length,
      active,
      branchTotal: branchList.length,
      mrr,
    };
  }, [cafeList, subList, planMap, branchList]);

  // Signups over last 6 months — branches have createdAt; cafes don't in the DTO.
  const signupSeries = useMemo(() => {
    const buckets = new Map<string, number>();
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      buckets.set(d.toLocaleString("en", { month: "short" }), 0);
    }
    branchList.forEach((b) => {
      const key = new Date(b.createdAt).toLocaleString("en", { month: "short" });
      if (buckets.has(key)) buckets.set(key, (buckets.get(key) ?? 0) + 1);
    });
    return [...buckets.entries()].map(([month, signups]) => ({ month, signups }));
  }, [branchList]);

  const planDist = useMemo(
    () =>
      planList.map((p) => ({
        name: p.planName,
        value: subList.filter((s) => s.planId === p.planId).length,
      })),
    [planList, subList],
  );

  const PIE_COLORS = ["var(--primary)", "var(--gold)", "var(--success)"];

  return (
    <>
      <PageHeader
        title="Platform Overview"
        subtitle="Health of the entire Brewlytics network."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Total Cafes" value={String(stats.total)} delta={`${stats.active} active`} icon={Building2} accent="primary" />
        <KpiCard label="Total Branches" value={String(stats.branchTotal)} icon={Users} accent="gold" />
        <KpiCard label="Estimated MRR" value={`$${stats.mrr.toLocaleString()}`} icon={DollarSign} accent="success" />
        <KpiCard label="Active Subscriptions" value={String(stats.active)} icon={TrendingUp} accent="primary" />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Panel title="New Branches (last 6 months)" className="lg:col-span-2">
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={signupSeries}>
                <defs>
                  <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.4} />
                    <stop offset="100%" stopColor="var(--primary)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                <XAxis dataKey="month" stroke="var(--muted-foreground)" fontSize={12} />
                <YAxis stroke="var(--muted-foreground)" fontSize={12} allowDecimals={false} />
                <Tooltip contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 8 }} />
                <Area type="monotone" dataKey="signups" stroke="var(--primary)" fill="url(#g1)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel title="Plan Distribution">
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={planDist} dataKey="value" nameKey="name" innerRadius={50} outerRadius={80} paddingAngle={2}>
                  {planDist.map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Tooltip contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 8 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      </div>
    </>
  );
}
