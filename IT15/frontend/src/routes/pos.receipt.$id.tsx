import { useMemo } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Printer } from "lucide-react";
import { ProtectedShell } from "@/components/protected-shell";
import { Button } from "@/components/ui/button";
import { useApi } from "@/lib/api";
import type {
  OrderDto,
  OrderItemDto,
  ProductDto,
  ReceiptDto,
} from "@/lib/api-types";

export const Route = createFileRoute("/pos/receipt/$id")({
  head: () => ({ meta: [{ title: "Receipt — Brewlytics" }] }),
  component: ReceiptPage,
});

function ReceiptPage() {
  const { id } = Route.useParams();
  const order = useApi<OrderDto>(`/orders/${id}`);
  const allItems = useApi<OrderItemDto[]>("/orderitems");
  const products = useApi<ProductDto[]>("/products");
  const receipts = useApi<ReceiptDto[]>("/receipts");

  const productMap = useMemo(() => {
    const m = new Map<number, ProductDto>();
    (products.data ?? []).forEach((p) => m.set(p.productId, p));
    return m;
  }, [products.data]);

  const items = useMemo(
    () =>
      (allItems.data ?? []).filter((it) => it.orderId === Number(id)),
    [allItems.data, id],
  );

  const receipt = useMemo(
    () => (receipts.data ?? []).find((r) => r.orderId === Number(id)),
    [receipts.data, id],
  );

  const subtotal = items.reduce((s, i) => s + i.subTotal, 0);
  const total = order.data?.totalAmount ?? subtotal;
  const tax = Math.max(0, total - subtotal);

  return (
    <ProtectedShell>
      <div className="mb-4 flex items-center justify-between">
        <Button asChild variant="ghost" size="sm">
          <Link to="/pos/history">
            <ArrowLeft className="mr-1.5 h-4 w-4" /> Back to history
          </Link>
        </Button>
        <Button variant="outline" size="sm" onClick={() => window.print()}>
          <Printer className="mr-1.5 h-4 w-4" /> Print
        </Button>
      </div>

      <div className="mx-auto max-w-md rounded-2xl border bg-card p-6 shadow-[var(--shadow-soft)]">
        <div className="text-center">
          <h1 className="font-display text-2xl font-semibold">Brewlytics</h1>
          <p className="text-xs text-muted-foreground">
            Branch #{order.data?.branchId ?? "—"}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Receipt {receipt?.receiptNumber ?? `#${id}`} ·{" "}
            {order.data?.orderDate
              ? new Date(order.data.orderDate).toLocaleString()
              : "—"}
          </p>
        </div>

        <div className="my-4 border-t border-dashed" />

        {order.loading || allItems.loading ? (
          <p className="py-4 text-center text-sm text-muted-foreground">Loading…</p>
        ) : items.length === 0 ? (
          <p className="py-4 text-center text-sm text-muted-foreground">
            No items on this order.
          </p>
        ) : (
          <table className="w-full text-sm">
            <tbody>
              {items.map((it) => {
                const p = productMap.get(it.productId);
                return (
                  <tr key={it.orderItemId}>
                    <td className="py-1">
                      {it.quantity} × {p?.name ?? `Product #${it.productId}`}
                    </td>
                    <td className="py-1 text-right">${it.subTotal.toFixed(2)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}

        <div className="my-4 border-t border-dashed" />

        <div className="space-y-1 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Subtotal</span>
            <span>${subtotal.toFixed(2)}</span>
          </div>
          {tax > 0 && (
            <div className="flex justify-between">
              <span className="text-muted-foreground">Tax</span>
              <span>${tax.toFixed(2)}</span>
            </div>
          )}
          <div className="flex justify-between border-t pt-2 font-semibold">
            <span>Total</span>
            <span>${total.toFixed(2)}</span>
          </div>
        </div>

        <div className="my-4 border-t border-dashed" />

        <div className="space-y-1 text-xs text-muted-foreground">
          <div className="flex justify-between">
            <span>Cashier</span>
            <span>User #{order.data?.userId ?? "—"}</span>
          </div>
        </div>

        <p className="mt-6 text-center text-xs text-muted-foreground">
          Thank you for your visit!
        </p>
      </div>
    </ProtectedShell>
  );
}
