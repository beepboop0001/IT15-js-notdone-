import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Package, AlertTriangle, Plus, Eye, Pencil, Ban, CheckCircle } from "lucide-react";
import { toast } from "sonner";
import { ProtectedShell } from "@/components/protected-shell";
import { KpiCard, PageHeader, Panel, StatusPill } from "@/components/ui-kit";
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
import type { InventoryItemDto, BranchDto } from "@/lib/api-types";

export const Route = createFileRoute("/inventory/")({
  head: () => ({ meta: [{ title: "Inventory Items — Brewlytics" }] }),
  component: InventoryPage,
});

type StockStatus = "Normal" | "Low" | "Critical";

function statusFor(qty: number, threshold: number): StockStatus {
  if (qty <= threshold * 0.5) return "Critical";
  if (qty < threshold) return "Low";
  return "Normal";
}

function InventoryPage() {
  const { data, loading, error, refresh } = useApi<InventoryItemDto[]>("/inventoryitems");
  const [searchQuery, setSearchQuery] = useState("");
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<InventoryItemDto | null>(null);
  const [viewing, setViewing] = useState<InventoryItemDto | null>(null);

  const items = data ?? [];

  // Filter items based on search query
  const filteredItems = items.filter((item) => {
    const query = searchQuery.toLowerCase();
    return (
      item.name.toLowerCase().includes(query) ||
      item.branchName.toLowerCase().includes(query) ||
      item.unit.toLowerCase().includes(query) ||
      item.status.toLowerCase().includes(query)
    );
  });

  const total = items.length;
  const activeItems = items.filter((i) => i.status === "Active");
  const low = activeItems.filter((i) => statusFor(i.quantity, i.threshold) === "Low").length;
  const critical = activeItems.filter(
    (i) => statusFor(i.quantity, i.threshold) === "Critical"
  ).length;
  const out = activeItems.filter((i) => i.quantity === 0).length;

  async function handleToggleStatus(item: InventoryItemDto) {
    const newStatus = item.status === "Active" ? "Inactive" : "Active";
    try {
      await api.put(`/inventoryitems/${item.itemId}`, {
        BranchId: item.branchId,
        Name: item.name,
        Unit: item.unit,
        Quantity: item.quantity,
        Threshold: item.threshold,
        CostPerUnit: item.costPerUnit,
        Status: newStatus,
      });
      toast.success(`Item ${newStatus === "Active" ? "activated" : "deactivated"}.`);
      refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to update status.");
    }
  }

  async function handleDelete(item: InventoryItemDto) {
    if (!confirm(`Delete "${item.name}"? This action cannot be undone.`)) return;
    try {
      await api.delete(`/inventoryitems/${item.itemId}`);
      toast.success("Item deleted.");
      refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to delete item.");
    }
  }

  return (
    <ProtectedShell>
      <PageHeader
        title="Inventory Items"
        subtitle="Master list of all ingredients and supplies."
        actions={
          <Button onClick={() => setCreating(true)}>
            <Plus className="mr-1.5 h-4 w-4" /> New Item
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Total Items" value={String(total)} icon={Package} accent="primary" />
        <KpiCard
          label="Low Stock Items"
          value={String(low + critical)}
          delta={`${critical} critical`}
          trend="down"
          icon={AlertTriangle}
          accent="warning"
        />
        <KpiCard
          label="Out of Stock"
          value={String(out)}
          delta={out === 0 ? "All clear" : "Needs attention"}
          icon={Package}
          accent={out === 0 ? "success" : "warning"}
        />
        <KpiCard
          label="Active Items"
          value={String(activeItems.length)}
          icon={CheckCircle}
          accent="success"
        />
      </div>

      <Panel title="Search" className="mt-6">
        <Input
          placeholder="Search by name, branch, unit, or status..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </Panel>

      <Panel title="Inventory Items" className="mt-4">
        {error && <p className="py-6 text-sm text-destructive">Failed to load inventory.</p>}
        {loading && <p className="py-6 text-sm text-muted-foreground">Loading…</p>}
        {!loading && !error && filteredItems.length === 0 && (
          <p className="py-6 text-sm text-muted-foreground">
            {searchQuery ? "No items match your search." : "No inventory items yet."}
          </p>
        )}
        {filteredItems.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-xs uppercase text-muted-foreground">
                <tr className="border-b">
                  <th className="py-2 text-left font-medium">ID</th>
                  <th className="py-2 text-left font-medium">Item Name</th>
                  <th className="py-2 text-left font-medium">Branch</th>
                  <th className="py-2 text-left font-medium">Unit</th>
                  <th className="py-2 text-right font-medium">Current Stock</th>
                  <th className="py-2 text-right font-medium">Reorder Level</th>
                  <th className="py-2 text-right font-medium">Cost/Unit</th>
                  <th className="py-2 text-left font-medium">Stock Status</th>
                  <th className="py-2 text-left font-medium">Status</th>
                  <th className="py-2 text-left font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredItems.map((item) => {
                  const stockStatus = statusFor(item.quantity, item.threshold);
                  return (
                    <tr key={item.itemId} className="border-b last:border-0">
                      <td className="py-3 text-muted-foreground">{item.itemId}</td>
                      <td className="py-3 font-medium">{item.name}</td>
                      <td className="py-3 text-muted-foreground">{item.branchName}</td>
                      <td className="py-3 text-muted-foreground">{item.unit}</td>
                      <td className="py-3 text-right font-semibold">{item.quantity}</td>
                      <td className="py-3 text-right text-muted-foreground">{item.threshold}</td>
                      <td className="py-3 text-right">₱{item.costPerUnit.toFixed(2)}</td>
                      <td className="py-3">
                        <StatusPill status={stockStatus} />
                      </td>
                      <td className="py-3">
                        <StatusPill
                          status={item.status}
                          variant={item.status === "Active" ? "success" : "secondary"}
                        />
                      </td>
                      <td className="py-3">
                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => setViewing(item)}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => setEditing(item)}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => handleToggleStatus(item)}
                          >
                            {item.status === "Active" ? (
                              <Ban className="h-4 w-4 text-destructive" />
                            ) : (
                              <CheckCircle className="h-4 w-4 text-green-600" />
                            )}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      {creating && <ItemCreator onClose={() => setCreating(false)} onCreate={refresh} />}
      {editing && (
        <ItemEditor item={editing} onClose={() => setEditing(null)} onUpdate={refresh} />
      )}
      {viewing && <ItemViewer item={viewing} onClose={() => setViewing(null)} />}
    </ProtectedShell>
  );
}

function ItemCreator({ onClose, onCreate }: { onClose: () => void; onCreate: () => void }) {
  const { user } = useSession();
  const branches = useApi<BranchDto[]>("/branches");

  const [branchId, setBranchId] = useState(user?.branchId?.toString() || "");
  const [name, setName] = useState("");
  const [unit, setUnit] = useState("kg");
  const [threshold, setThreshold] = useState("10");
  const [costPerUnit, setCostPerUnit] = useState("0");
  const [status, setStatus] = useState("Active");
  const [submitting, setSubmitting] = useState(false);

  const availableBranches = (branches.data ?? []).filter((b) => b.isActive);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!branchId || !name.trim()) {
      toast.error("Branch and item name are required.");
      return;
    }

    setSubmitting(true);
    try {
      await api.post("/inventoryitems", {
        BranchId: parseInt(branchId),
        Name: name.trim(),
        Unit: unit,
        Quantity: 0, // Always start with 0, use Stock In to add inventory
        Threshold: parseFloat(threshold) || 0,
        CostPerUnit: parseFloat(costPerUnit) || 0,
        Status: status,
      });
      toast.success("Inventory item created.");
      onCreate();
      onClose();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to create item.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Create Inventory Item</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="branch">Branch *</Label>
              <Select value={branchId} onValueChange={setBranchId}>
                <SelectTrigger className="mt-1.5">
                  <SelectValue placeholder="Select branch" />
                </SelectTrigger>
                <SelectContent>
                  {availableBranches.map((b) => (
                    <SelectItem key={b.branchId} value={b.branchId.toString()}>
                      {b.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="name">Item Name *</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Coffee Beans"
                className="mt-1.5"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <Label htmlFor="unit">Unit *</Label>
              <Select value={unit} onValueChange={setUnit}>
                <SelectTrigger className="mt-1.5">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="kg">kg</SelectItem>
                  <SelectItem value="g">g</SelectItem>
                  <SelectItem value="L">L</SelectItem>
                  <SelectItem value="ml">ml</SelectItem>
                  <SelectItem value="cups">cups</SelectItem>
                  <SelectItem value="pcs">pcs</SelectItem>
                  <SelectItem value="box">box</SelectItem>
                  <SelectItem value="pack">pack</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="threshold">Reorder Level</Label>
              <Input
                id="threshold"
                type="number"
                value={threshold}
                onChange={(e) => setThreshold(e.target.value)}
                placeholder="10"
                className="mt-1.5"
                step="0.01"
                min="0"
              />
            </div>
            <div>
              <Label htmlFor="cost">Cost Per Unit (₱)</Label>
              <Input
                id="cost"
                type="number"
                value={costPerUnit}
                onChange={(e) => setCostPerUnit(e.target.value)}
                placeholder="0.00"
                className="mt-1.5 col-span-1"
                step="0.01"
                min="0"
              />
            </div>
          </div>

          <div className="rounded-lg bg-blue-50 p-3 text-sm text-blue-900">
            <strong>Note:</strong> Initial quantity will be set to 0. Use Stock In to add inventory.
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="status">Status</Label>
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger className="mt-1.5">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Active">Active</SelectItem>
                  <SelectItem value="Inactive">Inactive</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Creating…" : "Create Item"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ItemEditor({
  item,
  onClose,
  onUpdate,
}: {
  item: InventoryItemDto;
  onClose: () => void;
  onUpdate: () => void;
}) {
  const branches = useApi<BranchDto[]>("/branches");

  const [branchId, setBranchId] = useState(item.branchId.toString());
  const [name, setName] = useState(item.name);
  const [unit, setUnit] = useState(item.unit);
  const [threshold, setThreshold] = useState(item.threshold.toString());
  const [costPerUnit, setCostPerUnit] = useState(item.costPerUnit.toString());
  const [status, setStatus] = useState(item.status);
  const [submitting, setSubmitting] = useState(false);

  const availableBranches = (branches.data ?? []).filter((b) => b.isActive);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!branchId || !name.trim()) {
      toast.error("Branch and item name are required.");
      return;
    }

    setSubmitting(true);
    try {
      await api.put(`/inventoryitems/${item.itemId}`, {
        BranchId: parseInt(branchId),
        Name: name.trim(),
        Unit: unit,
        Quantity: item.quantity, // Keep existing quantity, cannot be edited
        Threshold: parseFloat(threshold) || 0,
        CostPerUnit: parseFloat(costPerUnit) || 0,
        Status: status,
      });
      toast.success("Inventory item updated.");
      onUpdate();
      onClose();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to update item.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Edit Inventory Item</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="branch">Branch *</Label>
              <Select value={branchId} onValueChange={setBranchId}>
                <SelectTrigger className="mt-1.5">
                  <SelectValue placeholder="Select branch" />
                </SelectTrigger>
                <SelectContent>
                  {availableBranches.map((b) => (
                    <SelectItem key={b.branchId} value={b.branchId.toString()}>
                      {b.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="name">Item Name *</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Coffee Beans"
                className="mt-1.5"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <Label htmlFor="unit">Unit *</Label>
              <Select value={unit} onValueChange={setUnit}>
                <SelectTrigger className="mt-1.5">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="kg">kg</SelectItem>
                  <SelectItem value="g">g</SelectItem>
                  <SelectItem value="L">L</SelectItem>
                  <SelectItem value="ml">ml</SelectItem>
                  <SelectItem value="cups">cups</SelectItem>
                  <SelectItem value="pcs">pcs</SelectItem>
                  <SelectItem value="box">box</SelectItem>
                  <SelectItem value="pack">pack</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="quantity">Current Quantity (Read-Only)</Label>
              <Input
                id="quantity"
                type="number"
                value={item.quantity}
                disabled
                className="mt-1.5 bg-muted cursor-not-allowed"
              />
            </div>
            <div>
              <Label htmlFor="threshold">Reorder Level</Label>
              <Input
                id="threshold"
                type="number"
                value={threshold}
                onChange={(e) => setThreshold(e.target.value)}
                placeholder="10"
                className="mt-1.5"
                step="0.01"
                min="0"
              />
            </div>
          </div>

          <div className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
            <strong>Note:</strong> Quantity cannot be edited directly. Use Stock In/Out transactions to adjust inventory.
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="cost">Cost Per Unit (₱)</Label>
              <Input
                id="cost"
                type="number"
                value={costPerUnit}
                onChange={(e) => setCostPerUnit(e.target.value)}
                placeholder="0.00"
                className="mt-1.5"
                step="0.01"
                min="0"
              />
            </div>
            <div>
              <Label htmlFor="status">Status</Label>
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger className="mt-1.5">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Active">Active</SelectItem>
                  <SelectItem value="Inactive">Inactive</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Updating…" : "Update Item"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ItemViewer({ item, onClose }: { item: InventoryItemDto; onClose: () => void }) {
  const stockStatus = statusFor(item.quantity, item.threshold);

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Inventory Item Details</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="text-xs text-muted-foreground">Item ID</Label>
              <p className="text-sm font-medium mt-1">{item.itemId}</p>
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Status</Label>
              <div className="mt-1">
                <StatusPill
                  status={item.status}
                  variant={item.status === "Active" ? "success" : "secondary"}
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="text-xs text-muted-foreground">Item Name</Label>
              <p className="text-sm font-medium mt-1">{item.name}</p>
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Branch</Label>
              <p className="text-sm font-medium mt-1">{item.branchName}</p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <Label className="text-xs text-muted-foreground">Unit</Label>
              <p className="text-sm font-medium mt-1">{item.unit}</p>
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Current Stock</Label>
              <p className="text-sm font-medium mt-1">{item.quantity}</p>
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Reorder Level</Label>
              <p className="text-sm font-medium mt-1">{item.threshold}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="text-xs text-muted-foreground">Cost Per Unit</Label>
              <p className="text-sm font-medium mt-1">₱{item.costPerUnit.toFixed(2)}</p>
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Stock Status</Label>
              <div className="mt-1">
                <StatusPill status={stockStatus} />
              </div>
            </div>
          </div>

          <div>
            <Label className="text-xs text-muted-foreground">Total Value</Label>
            <p className="text-sm font-medium mt-1">
              ₱{(item.quantity * item.costPerUnit).toFixed(2)}
            </p>
          </div>
        </div>
        <DialogFooter>
          <Button onClick={onClose}>Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
