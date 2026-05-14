import { useMemo } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { DollarSign, Users, ShoppingBag, TrendingUp } from "lucide-react";
import { ProtectedShell } from "@/components/protected-shell";
import { KpiCard, PageHeader, Panel } from "@/components/ui-kit";
import { useApi } from "@/lib/api";
import type {
  OrderDto,
  OrderItemDto,
  ProductDto,
  BranchDto,
} from "@/lib/api-types";

export const Route = createFileRoute("/analytics/sales")({
  head: () => ({ meta: [{ title: "Sales Analytics — Brewlytics" }] }),
  component: SalesAnalyticsPage,
});

function SalesAnalyticsPage() {
  const orders = useApi<OrderDto[]>("/orders");
  const items = useApi<OrderItemDto[]>("/orderitems");
  const products = useApi<ProductDto[]>("/products");
  const branches = useApi<BranchDto[]>("/branches");

  const orderList = orders.data ?? [];
  const totalRevenue = orderList.reduce((s, o) => s + o.totalAmount, 0);
  const totalOrders = orderList.length;
  const avgOrder = totalOrders ? totalRevenue / totalOrders : 0;

  // Monthly trend (last 9 months)
  const monthlySales = useMemo(() => {
    const buckets: { month: string; sales: number; key: string }[] = [];
    for (let i = 8; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      d.setDate(1);
      buckets.push({
        month: d.toLocaleString("en", { month: "short" }),
        sales: 0,
        key: `${d.getFullYear()}-${d.getMonth()}`,
      });
    }
    orderList.forEach((o) => {
      const d = new Date(o.orderDate);
      const key = `${d.getFullYear()}-${d.getMonth()}`;
      const b = buckets.find((x) => x.key === key);
      if (b) b.sales += o.totalAmount;
    });
    return buckets.map(({ month, sales }) => ({ month, sales }));
  }, [orderList]);

  // Branch performance
  const branchMap = useMemo(() => {
    const m = new Map<number, string>();
    (branches.data ?? []).forEach((b) => m.set(b.branchId, b.name));
    return m;
  }, [branches.data]);

  const branchPerformance = useMemo(() => {
    const totals = new Map<number, number>();
    orderList.forEach((o) => {
      totals.set(o.branchId, (totals.get(o.branchId) ?? 0) + o.totalAmount);
    });
    return [...totals.entries()]
      .map(([bid, revenue]) => ({
        branch: branchMap.get(bid) ?? `#${bid}`,
        revenue,
      }))
      .sort((a, b) => b.revenue - a.revenue);
  }, [orderList, branchMap]);

  // Top products
  const productMap = useMemo(() => {
    const m = new Map<number, ProductDto>();
    (products.data ?? []).forEach((p) => m.set(p.productId, p));
    return m;
  }, [products.data]);

  const topProducts = useMemo(() => {
    const totals = new Map<number, number>();
    (items.data ?? []).forEach((it) => {
      totals.set(it.productId, (totals.get(it.productId) ?? 0) + it.quantity);
    });
    return [...totals.entries()]
      .map(([pid, sold]) => ({
        name: productMap.get(pid)?.name ?? `#${pid}`,
        sold,
      }))
      .sort((a, b) => b.sold - a.sold)
      .slice(0, 8);
  }, [items.data, productMap]);

  return (
    <ProtectedShell>
      <PageHeader title="Sales Analytics" subtitle="Trends, top products, and branch revenue." />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Total Revenue"
          value={`$${totalRevenue.toLocaleString()}`}
          icon={DollarSign}
          accent="primary"
        />
        <KpiCard label="Total Orders" value={String(totalOrders)} icon={ShoppingBag} accent="gold" />
        <KpiCard
          label="Avg Order Value"
          value={`$${avgOrder.toFixed(2)}`}
          icon={TrendingUp}
          accent="success"
        />
        <KpiCard
          label="Branches"
          value={String(branches.data?.length ?? 0)}
          icon={Users}
          accent="warning"
        />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Panel title="Monthly Sales Trend" className="lg:col-span-2">
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlySales} margin={{ top: 10, right: 10, left: -10 }}>
                <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="month" stroke="var(--muted-foreground)" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="var(--muted-foreground)" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 12, fontSize: 12 }} />
                <Line type="monotone" dataKey="sales" stroke="var(--primary)" strokeWidth={2.5} dot={{ r: 4, fill: "var(--gold)" }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel title="Branch Performance">
          {branchPerformance.length === 0 ? (
            <p className="py-6 text-sm text-muted-foreground">No branch data.</p>
          ) : (
            <ul className="space-y-3">
              {branchPerformance.map((b) => {
                const max = Math.max(...branchPerformance.map((x) => x.revenue), 1);
                const pct = (b.revenue / max) * 100;
                return (
                  <li key={b.branch}>
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium">{b.branch}</span>
                      <span className="font-semibold">${b.revenue.toLocaleString()}</span>
                    </div>
                    <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[var(--primary)] to-[var(--gold)]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>
      </div>

      <Panel title="Top Selling Products" className="mt-6">
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={topProducts} margin={{ top: 10, right: 10, left: -10 }}>
              <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="name" stroke="var(--muted-foreground)" fontSize={12} tickLine={false} axisLine={false} />
              <YAxis stroke="var(--muted-foreground)" fontSize={12} tickLine={false} axisLine={false} />
              <Tooltip contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 12, fontSize: 12 }} />
              <Bar dataKey="sold" fill="var(--primary)" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Panel>
    </ProtectedShell>
  );
}
