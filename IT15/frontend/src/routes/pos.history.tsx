import { createFileRoute, Link } from "@tanstack/react-router";
import { ProtectedShell } from "@/components/protected-shell";
import { PageHeader, Panel } from "@/components/ui-kit";
import { Input } from "@/components/ui/input";
import { useApi } from "@/lib/api";
import { sortByDateDesc } from "@/lib/date-utils";
import type { OrderDto } from "@/lib/api-types";

export const Route = createFileRoute("/pos/history")({
  head: () => ({ meta: [{ title: "Order History — Brewlytics" }] }),
  component: PosHistoryPage,
});

function PosHistoryPage() {
  const { data, loading, error } = useApi<OrderDto[]>("/orders");
  const orders = data ?? [];
  
  // Sort by date (latest to oldest)
  const sortedOrders = sortByDateDesc(orders, "orderDate");

  return (
    <ProtectedShell>
      <PageHeader title="Order History" subtitle="Browse past transactions (latest to oldest)." />
      <Panel title="Filters" className="mb-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <Input type="date" />
          <Input placeholder="Branch ID" />
          <Input placeholder="Cashier (User ID)" />
        </div>
      </Panel>
      <Panel title="Orders">
        {error && <p className="py-6 text-sm text-destructive">Failed to load orders.</p>}
        {loading && <p className="py-6 text-sm text-muted-foreground">Loading…</p>}
        {!loading && !error && sortedOrders.length === 0 && (
          <p className="py-6 text-sm text-muted-foreground">No orders yet.</p>
        )}
        {sortedOrders.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-xs uppercase text-muted-foreground">
                <tr className="border-b">
                  <th className="py-2 text-left font-medium">Order ID</th>
                  <th className="py-2 text-left font-medium">Date</th>
                  <th className="py-2 text-left font-medium">Cashier</th>
                  <th className="py-2 text-left font-medium">Branch</th>
                  <th className="py-2 text-right font-medium">Total</th>
                </tr>
              </thead>
              <tbody>
                {sortedOrders.map((t) => (
                  <tr key={t.orderId} className="border-b last:border-0 hover:bg-muted/40">
                    <td className="py-3 font-medium">
                      <Link
                        to="/pos/receipt/$id"
                        params={{ id: String(t.orderId) }}
                        className="text-primary hover:underline"
                      >
                        #{t.orderId}
                      </Link>
                    </td>
                    <td className="py-3 text-muted-foreground">
                      {new Date(t.orderDate).toLocaleString()}
                    </td>
                    <td className="py-3">User #{t.userId}</td>
                    <td className="py-3 text-muted-foreground">#{t.branchId}</td>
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
    </ProtectedShell>
  );
}
