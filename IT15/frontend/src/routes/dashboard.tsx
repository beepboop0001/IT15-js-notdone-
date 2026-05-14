import { useMemo } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  DollarSign,
  ShoppingBag,
  AlertTriangle,
  TrendingUp,
} from "lucide-react";
import { ProtectedShell } from "@/components/protected-shell";
import { KpiCard, PageHeader, Panel, StatusPill } from "@/components/ui-kit";
import { useApi } from "@/lib/api";
import { useSession } from "@/lib/auth-store";
import type {
  OrderDto,
  OrderItemDto,
  ProductDto,
  InventoryItemDto,
  BranchDto,
} from "@/lib/api-types";

export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — Brewlytics" },
      { name: "description", content: "Overall business performance for your cafes." },
    ],
  }),
  component: DashboardPage,
});

const tooltipStyle = {
  contentStyle: {
    background: "var(--popover)",
    border: "1px solid var(--border)",
    borderRadius: 12,
    color: "var(--popover-foreground)",
    fontSize: 12,
  },
} as const;

function statusFor(qty: number, threshold: number): "Normal" | "Low" | "Critical" {
  if (qty <= threshold * 0.5) return "Critical";
  if (qty < threshold) return "Low";
  return "Normal";
}

function DashboardPage() {
  return (
    <ProtectedShell>
      <DashboardInner />
    </ProtectedShell>
  );
}

function DashboardInner() {
  const { user } = useSession();
  const orders = useApi<OrderDto[]>("/orders");
  const orderItems = useApi<OrderItemDto[]>("/orderitems");
  const products = useApi<ProductDto[]>("/products");
  const inventory = useApi<InventoryItemDto[]>("/inventoryitems");
  const branches = useApi<BranchDto[]>("/branches");

  const orderList = orders.data ?? [];

  // Today's KPIs
  const today = new Date();
  const todays = orderList.filter((o) => {
    const d = new Date(o.orderDate);
    return d.toDateString() === today.toDateString();
  });
  const totalRevenue = todays.reduce((s, o) => s + o.totalAmount, 0);

  // Sales trend last 7 days
  const salesTrend = useMemo(() => {
    const days: { day: string; sales: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      d.setHours(0, 0, 0, 0);
      const next = new Date(d);
      next.setDate(d.getDate() + 1);
      const sales = orderList
        .filter((o) => {
          const od = new Date(o.orderDate);
          return od >= d && od < next;
        })
        .reduce((s, o) => s + o.totalAmount, 0);
      days.push({
        day: d.toLocaleString("en", { weekday: "short" }),
        sales,
      });
    }
    return days;
  }, [orderList]);

  // Top products
  const productMap = useMemo(() => {
    const m = new Map<number, ProductDto>();
    (products.data ?? []).forEach((p) => m.set(p.productId, p));
    return m;
  }, [products.data]);

  const topProducts = useMemo(() => {
    const totals = new Map<number, { sold: number; revenue: number }>();
    (orderItems.data ?? []).forEach((it) => {
      const cur = totals.get(it.productId) ?? { sold: 0, revenue: 0 };
      cur.sold += it.quantity;
      cur.revenue += it.subTotal;
      totals.set(it.productId, cur);
    });
    return [...totals.entries()]
      .map(([pid, v]) => ({
        name: productMap.get(pid)?.name ?? `Product #${pid}`,
        ...v,
      }))
      .sort((a, b) => b.sold - a.sold)
      .slice(0, 5);
  }, [orderItems.data, productMap]);

  // Branch performance
  const branchMap = useMemo(() => {
    const m = new Map<number, string>();
    (branches.data ?? []).forEach((b) => m.set(b.branchId, b.name));
    return m;
  }, [branches.data]);

  const branchPerformance = useMemo(() => {
    const totals = new Map<number, { revenue: number; orders: number }>();
    orderList.forEach((o) => {
      const cur = totals.get(o.branchId) ?? { revenue: 0, orders: 0 };
      cur.revenue += o.totalAmount;
      cur.orders += 1;
      totals.set(o.branchId, cur);
    });
    return [...totals.entries()]
      .map(([bid, v]) => ({
        branch: branchMap.get(bid) ?? `#${bid}`,
        ...v,
      }))
      .sort((a, b) => b.revenue - a.revenue);
  }, [orderList, branchMap]);

  // Inventory alerts
  const invList = inventory.data ?? [];
  const lowItems = invList
    .map((i) => ({ ...i, status: statusFor(i.quantity, i.threshold) }))
    .filter((i) => i.status !== "Normal");
  const criticalCount = lowItems.filter((i) => i.status === "Critical").length;

  // Recent transactions
  const recent = [...orderList]
    .sort((a, b) => +new Date(b.orderDate) - +new Date(a.orderDate))
    .slice(0, 6);

  return (
    <>
      <PageHeader
        title="Dashboard"
        subtitle="Today's performance across all branches."
        branch={user ? `${user.branchName} — ${user.name}` : undefined}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        <KpiCard
          label="Today's Revenue"
          value={`₱${totalRevenue.toFixed(2)}`}
          delta={`${todays.length} orders`}
          icon={DollarSign}
          accent="primary"
        />
        <KpiCard
          label="Today's Orders"
          value={String(todays.length)}
          icon={ShoppingBag}
          accent="gold"
        />
        <KpiCard
          label="Inventory Alerts"
          value={`${lowItems.length} Low`}
          delta={`${criticalCount} critical`}
          trend="down"
          icon={AlertTriangle}
          accent="warning"
        />
        <KpiCard
          label="Total Orders"
          value={String(orderList.length)}
          icon={TrendingUp}
          accent="success"
        />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Panel title="Sales Trend (last 7 days)" className="lg:col-span-2">
          <div className="h-64 sm:h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={salesTrend} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id="grad-sales" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.4} />
                    <stop offset="100%" stopColor="var(--primary)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="day" stroke="var(--muted-foreground)" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="var(--muted-foreground)" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip {...tooltipStyle} />
                <Area type="monotone" dataKey="sales" stroke="var(--primary)" strokeWidth={2.5} fill="url(#grad-sales)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel title="Top Selling Products">
          {topProducts.length === 0 ? (
            <p className="py-6 text-sm text-muted-foreground">No sales data yet.</p>
          ) : (
            <ul className="space-y-3">
              {topProducts.map((p) => (
                <li key={p.name} className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent text-accent-foreground text-sm font-semibold shrink-0">
                      {p.name.charAt(0)}
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium">{p.name}</div>
                      <div className="text-xs text-muted-foreground">{p.sold} sold</div>
                    </div>
                  </div>
                  <div className="text-sm font-semibold shrink-0">₱{p.revenue.toLocaleString()}</div>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Panel title="Branch Performance" className="lg:col-span-2">
          <div className="h-56 sm:h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={branchPerformance} margin={{ top: 10, right: 10, left: -10 }}>
                <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="branch" stroke="var(--muted-foreground)" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="var(--muted-foreground)" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip {...tooltipStyle} />
                <Bar dataKey="revenue" fill="var(--gold)" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel title="Low Stock Items">
          {lowItems.length === 0 ? (
            <p className="py-6 text-sm text-muted-foreground">All stock levels healthy.</p>
          ) : (
            <ul className="space-y-2.5">
              {lowItems.slice(0, 5).map((i) => (
                <li key={i.itemId} className="flex items-center justify-between text-sm">
                  <div>
                    <div className="font-medium">{i.name}</div>
                    <div className="text-xs text-muted-foreground">
                      {i.quantity} {i.unit} / min {i.threshold}
                    </div>
                  </div>
                  <StatusPill status={i.status} />
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <Panel title="Recent Transactions" className="mt-6">
        {recent.length === 0 ? (
          <p className="py-6 text-sm text-muted-foreground">No transactions yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-xs uppercase text-muted-foreground">
                <tr className="border-b">
                  <th className="py-2 text-left font-medium">Order ID</th>
                  <th className="py-2 text-left font-medium">Time</th>
                  <th className="py-2 text-left font-medium">Cashier</th>
                  <th className="py-2 text-left font-medium">Branch</th>
                  <th className="py-2 text-right font-medium">Total</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((t) => (
                  <tr key={t.orderId} className="border-b last:border-0">
                    <td className="py-3 font-medium">#{t.orderId}</td>
                    <td className="py-3 text-muted-foreground">
                      {new Date(t.orderDate).toLocaleTimeString()}
                    </td>
                    <td className="py-3">User #{t.userId}</td>
                    <td className="py-3 text-muted-foreground">
                      {branchMap.get(t.branchId) ?? `#${t.branchId}`}
                    </td>
                    <td className="py-3 text-right font-semibold">
                      ₱{t.totalAmount.toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </>
  );
}
