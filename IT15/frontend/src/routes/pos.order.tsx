import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Minus, Plus, Trash2, CreditCard, X, AlertTriangle, Wallet, Smartphone, CheckCircle } from "lucide-react";
import { ProtectedShell } from "@/components/protected-shell";
import { PageHeader, Panel } from "@/components/ui-kit";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useApi, api } from "@/lib/api";
import { useSession } from "@/lib/auth-store";
import { toast } from "sonner";
import type { ProductDto } from "@/lib/api-types";

export const Route = createFileRoute("/pos/order")({
  head: () => ({ meta: [{ title: "POS — Brewlytics" }] }),
  component: PosOrder,
});

interface CartItem {
  id: number;
  name: string;
  price: number;
  qty: number;
}

function PosOrder() {
  return (
    <ProtectedShell>
      <PosOrderInner />
    </ProtectedShell>
  );
}

function PosOrderInner() {
  const { user } = useSession();
  const { data, loading, error } = useApi<ProductDto[]>("/products");
  // Filter to only show branch-specific products (exclude cafe templates)
  const products = (data ?? []).filter(p => p.branchId);

  const [cart, setCart] = useState<CartItem[]>([]);
  const [cat, setCat] = useState<string>("All");
  const [submitting, setSubmitting] = useState(false);
  const [showLowStockWarning, setShowLowStockWarning] = useState(false);
  const [showPaymentDialog, setShowPaymentDialog] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<"cash" | "gcash" | null>(null);
  const [showGCashQR, setShowGCashQR] = useState(false);
  const [showSuccessDialog, setShowSuccessDialog] = useState(false);
  const [completedOrderId, setCompletedOrderId] = useState<number | null>(null);
  const [completedOrderTotal, setCompletedOrderTotal] = useState<number>(0);

  const cats = ["All", ...Array.from(new Set(products.map((p) => p.category)))];
  const filtered = products.filter((p) => cat === "All" || p.category === cat);

  const subtotal = useMemo(() => cart.reduce((s, c) => s + c.price * c.qty, 0), [cart]);
  const tax = subtotal * 0.08;
  const total = subtotal + tax;

  // Check if cart has low stock items
  const lowStockItems = useMemo(() => {
    return cart.filter(c => {
      const product = products.find(p => p.productId === c.id);
      return product?.stockStatus === "low";
    });
  }, [cart, products]);

  const add = (id: number) => {
    const p = products.find((x) => x.productId === id);
    if (!p) return;
    setCart((c) => {
      const ex = c.find((x) => x.id === id);
      if (ex) return c.map((x) => (x.id === id ? { ...x, qty: x.qty + 1 } : x));
      return [...c, { id: p.productId, name: p.name, price: p.price, qty: 1 }];
    });
  };
  const dec = (id: number) =>
    setCart((c) =>
      c.flatMap((x) => (x.id === id ? (x.qty > 1 ? [{ ...x, qty: x.qty - 1 }] : []) : [x])),
    );
  const remove = (id: number) => setCart((c) => c.filter((x) => x.id !== id));

  async function charge() {
    if (cart.length === 0) return;
    
    // Check for low stock items
    if (lowStockItems.length > 0) {
      setShowLowStockWarning(true);
      return;
    }
    
    // Show payment method selection
    setShowPaymentDialog(true);
  }

  async function handlePaymentMethodSelect(method: "cash" | "gcash") {
    setPaymentMethod(method);
    setShowPaymentDialog(false);
    
    if (method === "gcash") {
      // Show GCash QR code
      setShowGCashQR(true);
    } else {
      // Process cash payment immediately
      await processOrder(method);
    }
  }

  async function handleGCashConfirm() {
    setShowGCashQR(false);
    await processOrder("gcash");
  }

  async function processOrder(method: "cash" | "gcash") {
    const branchId = user?.branchId ? Number(user.branchId) : null;
    const userId = user?.userId ? Number(user.userId) : null;
    
    if (!branchId || Number.isNaN(branchId)) {
      toast.error("No branch selected for this session.");
      return;
    }
    if (!userId || Number.isNaN(userId)) {
      toast.error("User session invalid.");
      return;
    }
    
    // Store total before clearing cart
    const orderTotal = Number(total.toFixed(2));
    
    setSubmitting(true);
    try {
      const order = await api.post<{ orderId: number }>("/orders", {
        branchId,
        userId,
        totalAmount: orderTotal,
      });
      
      // Create order items
      await Promise.all(
        cart.map((c) =>
          api.post("/orderitems", {
            orderId: order.orderId,
            productId: c.id,
            quantity: c.qty,
            unitPrice: c.price,
            subTotal: Number((c.price * c.qty).toFixed(2)),
          }),
        ),
      );
      
      // Create receipt
      await api.post("/receipts", {
        orderId: order.orderId,
        receiptNumber: `R-${order.orderId}-${Date.now().toString().slice(-4)}`,
      });
      
      // Show success dialog with stored values
      setCompletedOrderId(order.orderId);
      setCompletedOrderTotal(orderTotal);
      setShowSuccessDialog(true);
      setCart([]);
      setShowLowStockWarning(false);
      setPaymentMethod(null);
    } catch (e) {
      console.error("Order processing error:", e);
      toast.error(e instanceof Error ? e.message : "Failed to charge order.");
    } finally {
      setSubmitting(false);
    }
  }

  function handleNewOrder() {
    setShowSuccessDialog(false);
    setCompletedOrderId(null);
    setCompletedOrderTotal(0);
  }

  function handleViewReceipt() {
    if (completedOrderId) {
      window.open(`/pos/receipt/${completedOrderId}`, "_blank");
    }
  }

  return (
    <>
      <PageHeader
        title={`POS — New Order`}
        subtitle="Build the order, then charge payment."
        branch={user ? `${user.branchName} — ${user.name}` : undefined}
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Panel title="Menu">
            {error && <p className="py-6 text-sm text-destructive">Failed to load products.</p>}
            {loading && <p className="py-6 text-sm text-muted-foreground">Loading menu…</p>}
            {!loading && !error && products.length === 0 && (
              <p className="py-6 text-sm text-muted-foreground">No products available.</p>
            )}
            {products.length > 0 && (
              <>
                <div className="mb-4 flex flex-wrap gap-2">
                  {cats.map((c) => (
                    <button
                      key={c}
                      onClick={() => setCat(c)}
                      className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                        cat === c
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted text-muted-foreground hover:bg-accent"
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
                  {filtered.map((p) => {
                    const stockStatus = p.stockStatus || "ok";
                    const isLowStock = stockStatus === "low";
                    const isOutOfStock = stockStatus === "out";
                    
                    return (
                      <button
                        key={p.productId}
                        onClick={() => !isOutOfStock && add(p.productId)}
                        disabled={isOutOfStock}
                        className={`group relative flex flex-col items-start rounded-xl border bg-card p-4 text-left transition-all ${
                          isOutOfStock
                            ? "cursor-not-allowed opacity-50"
                            : "hover:-translate-y-0.5 hover:border-primary hover:shadow-[var(--shadow-elevated)]"
                        }`}
                      >
                        {/* Stock Status Badge */}
                        {isOutOfStock && (
                          <div className="absolute top-2 right-2 rounded-full bg-destructive px-2 py-0.5 text-[10px] font-semibold text-destructive-foreground">
                            OUT OF STOCK
                          </div>
                        )}
                        {isLowStock && !isOutOfStock && (
                          <div className="absolute top-2 right-2 rounded-full bg-warning px-2 py-0.5 text-[10px] font-semibold text-warning-foreground">
                            LOW STOCK
                          </div>
                        )}
                        
                        <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-xl bg-gradient-to-br from-[var(--accent)] to-[var(--secondary)] text-2xl">
                          {p.category === "Coffee" ? "☕" : p.category === "Pastry" ? "🥐" : "🥪"}
                        </div>
                        <div className="text-sm font-medium">{p.name}</div>
                        <div className="mt-1 text-xs text-muted-foreground">{p.category}</div>
                        <div className="mt-2 font-semibold text-primary">₱{p.price.toFixed(2)}</div>
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </Panel>
        </div>

        <Panel title="Order Summary">
          {cart.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No items yet. Tap a product to add.
            </p>
          ) : (
            <ul className="divide-y">
              {cart.map((c) => (
                <li key={c.id} className="flex items-center gap-3 py-3">
                  <div className="flex-1 min-w-0">
                    <div className="truncate text-sm font-medium">{c.name}</div>
                    <div className="text-xs text-muted-foreground">
                      ₱{c.price.toFixed(2)} each
                    </div>
                  </div>
                  <div className="flex items-center gap-1 rounded-lg border">
                    <button
                      onClick={() => dec(c.id)}
                      className="p-1.5 text-muted-foreground hover:text-foreground"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-6 text-center text-sm font-medium">{c.qty}</span>
                    <button
                      onClick={() => add(c.id)}
                      className="p-1.5 text-muted-foreground hover:text-foreground"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="w-16 text-right text-sm font-semibold">
                    ₱{(c.price * c.qty).toFixed(2)}
                  </div>
                  <button
                    onClick={() => remove(c.id)}
                    className="p-1 text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-4 space-y-1.5 border-t pt-4 text-sm">
            <div className="flex justify-between text-muted-foreground">
              <span>Subtotal</span>
              <span>₱{subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-muted-foreground">
              <span>Tax (8%)</span>
              <span>₱{tax.toFixed(2)}</span>
            </div>
            <div className="flex justify-between border-t pt-2 font-display text-lg font-semibold">
              <span>Total</span>
              <span>₱{total.toFixed(2)}</span>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2">
            <Button variant="outline" onClick={() => setCart([])} disabled={submitting}>
              <X className="mr-1.5 h-4 w-4" /> Cancel
            </Button>
            <Button onClick={charge} disabled={submitting || cart.length === 0}>
              <CreditCard className="mr-1.5 h-4 w-4" />
              {submitting ? "Charging…" : "Charge"}
            </Button>
          </div>
        </Panel>
      </div>

      {/* Low Stock Warning Dialog */}
      <Dialog open={showLowStockWarning} onOpenChange={setShowLowStockWarning}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-warning" />
              Low Stock Warning
            </DialogTitle>
            <DialogDescription>
              Some items in your cart have low inventory levels. Do you want to proceed with this order?
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <p className="text-sm font-medium mb-2">Items with low stock:</p>
            <ul className="space-y-1">
              {lowStockItems.map((item) => (
                <li key={item.id} className="text-sm text-muted-foreground flex items-center gap-2">
                  <AlertTriangle className="h-3.5 w-3.5 text-warning" />
                  {item.name} (Qty: {item.qty})
                </li>
              ))}
            </ul>
            <p className="text-xs text-muted-foreground mt-4">
              Continuing with this order may result in insufficient inventory for future orders.
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowLowStockWarning(false)}>
              Cancel
            </Button>
            <Button onClick={() => { setShowLowStockWarning(false); setShowPaymentDialog(true); }}>
              Proceed to Payment
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Payment Method Selection Dialog */}
      <Dialog open={showPaymentDialog} onOpenChange={setShowPaymentDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Select Payment Method</DialogTitle>
            <DialogDescription>
              Choose how the customer will pay for this order
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-4 py-6">
            <button
              onClick={() => handlePaymentMethodSelect("cash")}
              className="flex flex-col items-center gap-3 rounded-xl border-2 border-border bg-card p-6 transition-all hover:border-primary hover:shadow-md"
            >
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-success/10">
                <Wallet className="h-8 w-8 text-success" />
              </div>
              <div className="text-center">
                <div className="font-semibold">Cash</div>
                <div className="text-xs text-muted-foreground">Physical payment</div>
              </div>
            </button>

            <button
              onClick={() => handlePaymentMethodSelect("gcash")}
              className="flex flex-col items-center gap-3 rounded-xl border-2 border-border bg-card p-6 transition-all hover:border-primary hover:shadow-md"
            >
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-blue-500/10">
                <Smartphone className="h-8 w-8 text-blue-500" />
              </div>
              <div className="text-center">
                <div className="font-semibold">GCash</div>
                <div className="text-xs text-muted-foreground">QR Code payment</div>
              </div>
            </button>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowPaymentDialog(false)}>
              Cancel
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* GCash QR Code Dialog */}
      <Dialog open={showGCashQR} onOpenChange={setShowGCashQR}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Smartphone className="h-5 w-5 text-blue-500" />
              GCash Payment
            </DialogTitle>
            <DialogDescription>
              Scan the QR code to complete payment
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col items-center gap-4 py-6">
            {/* QR Code Placeholder */}
            <div className="flex h-64 w-64 items-center justify-center rounded-xl border-2 border-dashed border-border bg-muted">
              <div className="text-center">
                <Smartphone className="mx-auto h-12 w-12 text-muted-foreground mb-2" />
                <p className="text-sm font-medium">GCash QR Code</p>
                <p className="text-xs text-muted-foreground mt-1">Amount: ₱{total.toFixed(2)}</p>
              </div>
            </div>
            <div className="text-center">
              <p className="text-lg font-bold">₱{total.toFixed(2)}</p>
              <p className="text-xs text-muted-foreground mt-1">
                Ask customer to scan and confirm payment
              </p>
            </div>
          </div>
          <DialogFooter className="flex-col sm:flex-col gap-2">
            <Button onClick={handleGCashConfirm} disabled={submitting} className="w-full">
              <CheckCircle className="mr-2 h-4 w-4" />
              {submitting ? "Processing..." : "Confirm Payment Received"}
            </Button>
            <Button variant="outline" onClick={() => setShowGCashQR(false)} disabled={submitting} className="w-full">
              Cancel
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Success Dialog */}
      <Dialog open={showSuccessDialog} onOpenChange={setShowSuccessDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-success">
              <CheckCircle className="h-6 w-6" />
              Order Completed Successfully!
            </DialogTitle>
            <DialogDescription>
              The order has been processed and inventory has been updated
            </DialogDescription>
          </DialogHeader>
          <div className="py-6 text-center">
            <div className="mb-4">
              <p className="text-sm text-muted-foreground">Order Number</p>
              <p className="text-3xl font-bold text-primary">#{completedOrderId}</p>
            </div>
            <div className="rounded-lg bg-muted p-4">
              <div className="flex justify-between text-sm mb-2">
                <span className="text-muted-foreground">Payment Method:</span>
                <span className="font-medium capitalize">{paymentMethod}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Total Amount:</span>
                <span className="font-bold text-lg">₱{completedOrderTotal.toFixed(2)}</span>
              </div>
            </div>
          </div>
          <DialogFooter className="flex-col sm:flex-col gap-2">
            <Button onClick={handleViewReceipt} variant="outline" className="w-full">
              <CreditCard className="mr-2 h-4 w-4" />
              View Receipt
            </Button>
            <Button onClick={handleNewOrder} className="w-full">
              Start New Order
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
