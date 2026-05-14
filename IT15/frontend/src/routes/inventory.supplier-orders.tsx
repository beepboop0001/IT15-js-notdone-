import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Plus, Pencil, Ban, CheckCircle, Eye, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { ProtectedShell } from "@/components/protected-shell";
import { PageHeader, Panel, StatusPill } from "@/components/ui-kit";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useApi, api } from "@/lib/api";
import { useSession } from "@/lib/auth-store";
import type {
  SupplierDto,
  SupplierOrderDto,
  InventoryItemDto,
} from "@/lib/api-types";

export const Route = createFileRoute("/inventory/supplier-orders")({
  head: () => ({ meta: [{ title: "Supplier Orders — Brewlytics" }] }),
  component: SupplierOrdersPage,
});

function SupplierOrdersPage() {
  const { data, loading, error, refresh } = useApi<SupplierOrderDto[]>("/supplierorders");
  const [searchQuery, setSearchQuery] = useState("");
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<SupplierOrderDto | null>(null);
  const [viewing, setViewing] = useState<SupplierOrderDto | null>(null);

  const orders = data ?? [];

  // Filter orders based on search query
  const filteredOrders = orders.filter((o) => {
    const query = searchQuery.toLowerCase();
    return (
      o.supplierName.toLowerCase().includes(query) ||
      o.branchName.toLowerCase().includes(query) ||
      o.status.toLowerCase().includes(query) ||
      `po-${o.supplierOrderId}`.includes(query)
    );
  });

  async function handleCancel(order: SupplierOrderDto) {
    if (!confirm(`Cancel purchase order PO-${order.supplierOrderId}?`)) return;
    try {
      await api.post(`/supplierorders/${order.supplierOrderId}/cancel`, {});
      toast.success("Purchase order cancelled.");
      refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to cancel order.");
    }
  }

  async function handleReceive(order: SupplierOrderDto) {
    if (
      !confirm(
        `Mark PO-${order.supplierOrderId} as received? This will add ${order.items.length} items to inventory.`
      )
    )
      return;
    try {
      await api.post(`/supplierorders/${order.supplierOrderId}/receive`, {});
      toast.success("Purchase order received. Inventory updated.");
      refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to receive order.");
    }
  }

  async function handleDelete(order: SupplierOrderDto) {
    if (
      !confirm(
        `Delete purchase order PO-${order.supplierOrderId}? This action cannot be undone.`
      )
    )
      return;
    try {
      await api.delete(`/supplierorders/${order.supplierOrderId}`);
      toast.success("Purchase order deleted.");
      refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to delete order.");
    }
  }

  return (
    <ProtectedShell>
      <PageHeader
        title="Supplier Orders"
        subtitle="Purchase orders for inventory procurement from suppliers."
        actions={
          <Button onClick={() => setCreating(true)}>
            <Plus className="mr-1.5 h-4 w-4" /> New Purchase Order
          </Button>
        }
      />

      <Panel title="Search" className="mb-4">
        <Input
          placeholder="Search by PO number, supplier, branch, or status..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </Panel>

      {error && (
        <Panel title="Error">
          <p className="text-sm text-destructive">Failed to load supplier orders.</p>
        </Panel>
      )}
      {loading && (
        <Panel title="Loading">
          <p className="text-sm text-muted-foreground">Loading orders…</p>
        </Panel>
      )}
      {!loading && !error && filteredOrders.length === 0 && (
        <Panel title="No Orders">
          <p className="text-sm text-muted-foreground">
            {searchQuery ? "No orders match your search." : "No supplier orders yet."}
          </p>
        </Panel>
      )}

      <div className="space-y-4">
        {filteredOrders.map((order) => (
          <Panel
            key={order.supplierOrderId}
            title={`PO-${order.supplierOrderId} · ${order.supplierName}`}
            action={<StatusPill status={order.status} />}
          >
            <div className="mb-4 grid grid-cols-2 gap-3 text-sm md:grid-cols-4">
              <div>
                <div className="text-xs uppercase tracking-wider text-muted-foreground">
                  Branch
                </div>
                <div className="font-medium">{order.branchName}</div>
              </div>
              <div>
                <div className="text-xs uppercase tracking-wider text-muted-foreground">
                  Order Date
                </div>
                <div className="font-medium">
                  {new Date(order.orderDate).toLocaleDateString()}
                </div>
              </div>
              <div>
                <div className="text-xs uppercase tracking-wider text-muted-foreground">
                  Expected Delivery
                </div>
                <div className="font-medium">
                  {order.expectedDelivery
                    ? new Date(order.expectedDelivery).toLocaleDateString()
                    : "—"}
                </div>
              </div>
              <div>
                <div className="text-xs uppercase tracking-wider text-muted-foreground">
                  Total Amount
                </div>
                <div className="font-semibold">₱{order.totalAmount.toFixed(2)}</div>
              </div>
            </div>

            {order.items && order.items.length > 0 && (
              <div className="mb-4 overflow-x-auto rounded-lg border">
                <table className="w-full text-sm">
                  <thead className="bg-muted/50 text-xs uppercase text-muted-foreground">
                    <tr>
                      <th className="px-3 py-2 text-left font-medium">Item</th>
                      <th className="px-3 py-2 text-right font-medium">Qty</th>
                      <th className="px-3 py-2 text-left font-medium">Unit</th>
                      <th className="px-3 py-2 text-right font-medium">Unit Cost</th>
                      <th className="px-3 py-2 text-right font-medium">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {order.items.map((item) => (
                      <tr key={item.supplierOrderItemId} className="border-t">
                        <td className="px-3 py-2">{item.itemName}</td>
                        <td className="px-3 py-2 text-right">{item.quantity}</td>
                        <td className="px-3 py-2 text-muted-foreground">{item.unit}</td>
                        <td className="px-3 py-2 text-right">₱{item.cost.toFixed(2)}</td>
                        <td className="px-3 py-2 text-right font-medium">
                          ₱{item.subtotal.toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => setViewing(order)}>
                <Eye className="mr-1.5 h-3.5 w-3.5" /> View Details
              </Button>
              {order.status === "Pending" && (
                <>
                  <Button variant="outline" size="sm" onClick={() => setEditing(order)}>
                    <Pencil className="mr-1.5 h-3.5 w-3.5" /> Edit
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleReceive(order)}
                    className="text-success hover:text-success"
                  >
                    <CheckCircle className="mr-1.5 h-3.5 w-3.5" /> Receive
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleCancel(order)}
                    className="text-warning hover:text-warning"
                  >
                    <Ban className="mr-1.5 h-3.5 w-3.5" /> Cancel
                  </Button>
                </>
              )}
              {order.status === "Cancelled" && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleDelete(order)}
                  className="text-destructive hover:text-destructive"
                >
                  <Trash2 className="mr-1.5 h-3.5 w-3.5" /> Delete
                </Button>
              )}
            </div>
          </Panel>
        ))}
      </div>

      {creating && <POCreator onClose={() => setCreating(false)} onCreate={refresh} />}
      {editing && (
        <POEditor order={editing} onClose={() => setEditing(null)} onSave={refresh} />
      )}
      {viewing && <POViewer order={viewing} onClose={() => setViewing(null)} />}
    </ProtectedShell>
  );
}

interface POItem {
  itemId: number;
  quantity: number;
  cost: number;
}

function POCreator({ onClose, onCreate }: { onClose: () => void; onCreate: () => void }) {
  const { user } = useSession();
  const suppliers = useApi<SupplierDto[]>("/suppliers");
  const inventory = useApi<InventoryItemDto[]>("/inventoryitems");

  const [supplierId, setSupplierId] = useState("");
  const [expectedDelivery, setExpectedDelivery] = useState("");
  const [items, setItems] = useState<POItem[]>([{ itemId: 0, quantity: 1, cost: 0 }]);
  const [submitting, setSubmitting] = useState(false);

  const activeSuppliers = (suppliers.data ?? []).filter((s) => s.status === "Active");
  const availableItems = inventory.data ?? [];

  function addItem() {
    setItems([...items, { itemId: 0, quantity: 1, cost: 0 }]);
  }

  function removeItem(index: number) {
    setItems(items.filter((_, i) => i !== index));
  }

  function updateItem(index: number, field: keyof POItem, value: number) {
    const updated = [...items];
    updated[index] = { ...updated[index], [field]: value };
    setItems(updated);
  }

  const totalAmount = items.reduce((sum, item) => sum + item.quantity * item.cost, 0);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!supplierId) {
      toast.error("Please select a supplier.");
      return;
    }
    if (items.length === 0 || items.some((i) => i.itemId === 0)) {
      toast.error("Please add at least one valid item.");
      return;
    }

    setSubmitting(true);
    try {
      await api.post("/supplierorders", {
        SupplierId: parseInt(supplierId),
        BranchId: user?.branchId,
        ExpectedDelivery: expectedDelivery || null,
        Items: items.map((i) => ({
          ItemId: i.itemId,
          Quantity: i.quantity,
          Cost: i.cost,
        })),
      });
      toast.success("Purchase order created.");
      onCreate();
      onClose();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to create purchase order.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create Purchase Order</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="supplier">Supplier *</Label>
              <Select value={supplierId} onValueChange={setSupplierId}>
                <SelectTrigger className="mt-1.5">
                  <SelectValue placeholder="Select supplier" />
                </SelectTrigger>
                <SelectContent>
                  {activeSuppliers.map((s) => (
                    <SelectItem key={s.supplierId} value={s.supplierId.toString()}>
                      {s.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="delivery">Expected Delivery</Label>
              <Input
                id="delivery"
                type="date"
                value={expectedDelivery}
                onChange={(e) => setExpectedDelivery(e.target.value)}
                className="mt-1.5"
              />
            </div>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <Label>Order Items *</Label>
              <Button type="button" variant="outline" size="sm" onClick={addItem}>
                <Plus className="mr-1.5 h-3.5 w-3.5" /> Add Item
              </Button>
            </div>
            <div className="space-y-2">
              {items.map((item, index) => (
                <div key={index} className="flex gap-2 items-end">
                  <div className="flex-1">
                    <Select
                      value={item.itemId.toString()}
                      onValueChange={(v) => updateItem(index, "itemId", parseInt(v))}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select item" />
                      </SelectTrigger>
                      <SelectContent>
                        {availableItems.map((inv) => (
                          <SelectItem key={inv.itemId} value={inv.itemId.toString()}>
                            {inv.name} ({inv.unit})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="w-24">
                    {index === 0 && <Label className="text-xs mb-1 block">Quantity</Label>}
                    <Input
                      type="number"
                      placeholder="Qty"
                      value={item.quantity}
                      onChange={(e) =>
                        updateItem(index, "quantity", parseFloat(e.target.value) || 0)
                      }
                      min="0"
                      step="0.01"
                    />
                  </div>
                  <div className="w-32">
                    {index === 0 && <Label className="text-xs mb-1 block">Unit Cost</Label>}
                    <Input
                      type="number"
                      placeholder="Cost"
                      value={item.cost}
                      onChange={(e) => updateItem(index, "cost", parseFloat(e.target.value) || 0)}
                      min="0"
                      step="0.01"
                    />
                  </div>
                  <div className="flex w-32 items-center justify-end px-3 text-sm font-medium h-10">
                    ₱{(item.quantity * item.cost).toFixed(2)}
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => removeItem(index)}
                    disabled={items.length === 1}
                    className="h-10"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
            <div className="mt-3 flex justify-end text-sm">
              <span className="font-semibold">Total: ₱{totalAmount.toFixed(2)}</span>
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Creating…" : "Create Purchase Order"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function POEditor({
  order,
  onClose,
  onSave,
}: {
  order: SupplierOrderDto;
  onClose: () => void;
  onSave: () => void;
}) {
  const suppliers = useApi<SupplierDto[]>("/suppliers");
  const inventory = useApi<InventoryItemDto[]>("/inventoryitems");

  const [supplierId, setSupplierId] = useState(order.supplierId.toString());
  const [expectedDelivery, setExpectedDelivery] = useState(
    order.expectedDelivery ? order.expectedDelivery.split("T")[0] : ""
  );
  const [items, setItems] = useState<POItem[]>(
    order.items.map((i) => ({ itemId: i.itemId, quantity: i.quantity, cost: i.cost }))
  );
  const [submitting, setSubmitting] = useState(false);

  const activeSuppliers = (suppliers.data ?? []).filter((s) => s.status === "Active");
  const availableItems = inventory.data ?? [];

  function addItem() {
    setItems([...items, { itemId: 0, quantity: 1, cost: 0 }]);
  }

  function removeItem(index: number) {
    setItems(items.filter((_, i) => i !== index));
  }

  function updateItem(index: number, field: keyof POItem, value: number) {
    const updated = [...items];
    updated[index] = { ...updated[index], [field]: value };
    setItems(updated);
  }

  const totalAmount = items.reduce((sum, item) => sum + item.quantity * item.cost, 0);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!supplierId) {
      toast.error("Please select a supplier.");
      return;
    }
    if (items.length === 0 || items.some((i) => i.itemId === 0)) {
      toast.error("Please add at least one valid item.");
      return;
    }

    setSubmitting(true);
    try {
      await api.put(`/supplierorders/${order.supplierOrderId}`, {
        SupplierId: parseInt(supplierId),
        BranchId: order.branchId,
        ExpectedDelivery: expectedDelivery || null,
        Items: items.map((i) => ({
          ItemId: i.itemId,
          Quantity: i.quantity,
          Cost: i.cost,
        })),
      });
      toast.success("Purchase order updated.");
      onSave();
      onClose();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to update purchase order.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Purchase Order PO-{order.supplierOrderId}</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="esupplier">Supplier *</Label>
              <Select value={supplierId} onValueChange={setSupplierId}>
                <SelectTrigger className="mt-1.5">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {activeSuppliers.map((s) => (
                    <SelectItem key={s.supplierId} value={s.supplierId.toString()}>
                      {s.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="edelivery">Expected Delivery</Label>
              <Input
                id="edelivery"
                type="date"
                value={expectedDelivery}
                onChange={(e) => setExpectedDelivery(e.target.value)}
                className="mt-1.5"
              />
            </div>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <Label>Order Items *</Label>
              <Button type="button" variant="outline" size="sm" onClick={addItem}>
                <Plus className="mr-1.5 h-3.5 w-3.5" /> Add Item
              </Button>
            </div>
            <div className="space-y-2">
              {items.map((item, index) => (
                <div key={index} className="flex gap-2 items-end">
                  <div className="flex-1">
                    <Select
                      value={item.itemId.toString()}
                      onValueChange={(v) => updateItem(index, "itemId", parseInt(v))}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select item" />
                      </SelectTrigger>
                      <SelectContent>
                        {availableItems.map((inv) => (
                          <SelectItem key={inv.itemId} value={inv.itemId.toString()}>
                            {inv.name} ({inv.unit})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="w-24">
                    {index === 0 && <Label className="text-xs mb-1 block">Quantity</Label>}
                    <Input
                      type="number"
                      placeholder="Qty"
                      value={item.quantity}
                      onChange={(e) =>
                        updateItem(index, "quantity", parseFloat(e.target.value) || 0)
                      }
                      min="0"
                      step="0.01"
                    />
                  </div>
                  <div className="w-32">
                    {index === 0 && <Label className="text-xs mb-1 block">Unit Cost</Label>}
                    <Input
                      type="number"
                      placeholder="Cost"
                      value={item.cost}
                      onChange={(e) => updateItem(index, "cost", parseFloat(e.target.value) || 0)}
                      min="0"
                      step="0.01"
                    />
                  </div>
                  <div className="flex w-32 items-center justify-end px-3 text-sm font-medium h-10">
                    ₱{(item.quantity * item.cost).toFixed(2)}
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => removeItem(index)}
                    disabled={items.length === 1}
                    className="h-10"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
            <div className="mt-3 flex justify-end text-sm">
              <span className="font-semibold">Total: ₱{totalAmount.toFixed(2)}</span>
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Saving…" : "Save Changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function POViewer({ order, onClose }: { order: SupplierOrderDto; onClose: () => void }) {
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>Purchase Order Details</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="text-xs text-muted-foreground">PO Number</Label>
              <p className="text-sm font-medium mt-1">PO-{order.supplierOrderId}</p>
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Status</Label>
              <div className="mt-1">
                <StatusPill status={order.status} />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="text-xs text-muted-foreground">Supplier</Label>
              <p className="text-sm font-medium mt-1">{order.supplierName}</p>
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Branch</Label>
              <p className="text-sm font-medium mt-1">{order.branchName}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="text-xs text-muted-foreground">Order Date</Label>
              <p className="text-sm font-medium mt-1">
                {new Date(order.orderDate).toLocaleDateString("en-US", {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </p>
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Expected Delivery</Label>
              <p className="text-sm font-medium mt-1">
                {order.expectedDelivery
                  ? new Date(order.expectedDelivery).toLocaleDateString("en-US", {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    })
                  : "—"}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="text-xs text-muted-foreground">Created By</Label>
              <p className="text-sm font-medium mt-1">{order.createdByName}</p>
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Total Amount</Label>
              <p className="text-sm font-semibold mt-1">₱{order.totalAmount.toFixed(2)}</p>
            </div>
          </div>

          <div>
            <Label className="text-xs text-muted-foreground mb-2 block">Order Items</Label>
            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full text-sm">
                <thead className="bg-muted/50 text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2 text-left font-medium">Item</th>
                    <th className="px-3 py-2 text-right font-medium">Qty</th>
                    <th className="px-3 py-2 text-left font-medium">Unit</th>
                    <th className="px-3 py-2 text-right font-medium">Unit Cost</th>
                    <th className="px-3 py-2 text-right font-medium">Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  {order.items.map((item) => (
                    <tr key={item.supplierOrderItemId} className="border-t">
                      <td className="px-3 py-2">{item.itemName}</td>
                      <td className="px-3 py-2 text-right">{item.quantity}</td>
                      <td className="px-3 py-2 text-muted-foreground">{item.unit}</td>
                      <td className="px-3 py-2 text-right">₱{item.cost.toFixed(2)}</td>
                      <td className="px-3 py-2 text-right font-medium">
                        ₱{item.subtotal.toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button onClick={onClose}>Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
