import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Plus, Eye, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { ProtectedShell } from "@/components/protected-shell";
import { PageHeader, Panel, StatusPill } from "@/components/ui-kit";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
import type { StockOutDto, InventoryItemDto } from "@/lib/api-types";

export const Route = createFileRoute("/inventory/stock-out")({
  head: () => ({ meta: [{ title: "Stock Out — Brewlytics" }] }),
  component: StockOutPage,
});

const REASON_OPTIONS = [
  { value: "Damage", label: "Damage" },
  { value: "Expired", label: "Expired" },
  { value: "Waste", label: "Waste" },
  { value: "Internal Use", label: "Internal Use" },
  { value: "Correction", label: "Correction" },
];

function StockOutPage() {
  const { data, loading, error, refresh } = useApi<StockOutDto[]>("/stockouts");
  const [searchQuery, setSearchQuery] = useState("");
  const [creating, setCreating] = useState(false);
  const [viewing, setViewing] = useState<StockOutDto | null>(null);

  const stockOuts = data ?? [];

  // Filter stock outs based on search query
  const filteredStockOuts = stockOuts.filter((so) => {
    const query = searchQuery.toLowerCase();
    return (
      so.branchName.toLowerCase().includes(query) ||
      so.recordedByName.toLowerCase().includes(query) ||
      so.remarks.toLowerCase().includes(query) ||
      so.items.some((item) => item.reason.toLowerCase().includes(query)) ||
      `so-${so.stockOutId}`.includes(query)
    );
  });

  async function handleDelete(stockOut: StockOutDto) {
    if (
      !confirm(
        `Delete stock-out record SO-${stockOut.stockOutId}? This action cannot be undone.`
      )
    )
      return;
    try {
      await api.delete(`/stockouts/${stockOut.stockOutId}`);
      toast.success("Stock-out record deleted.");
      refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to delete stock-out.");
    }
  }

  return (
    <ProtectedShell>
      <PageHeader
        title="Stock Out"
        subtitle="Record inventory reductions not caused by sales (damage, expired, waste, etc.)."
        actions={
          <Button onClick={() => setCreating(true)}>
            <Plus className="mr-1.5 h-4 w-4" /> New Stock Out
          </Button>
        }
      />

      <Panel title="Search" className="mb-4">
        <Input
          placeholder="Search by SO number, branch, reason, or remarks..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </Panel>

      {error && (
        <Panel title="Error">
          <p className="text-sm text-destructive">Failed to load stock-out records.</p>
        </Panel>
      )}
      {loading && (
        <Panel title="Loading">
          <p className="text-sm text-muted-foreground">Loading records…</p>
        </Panel>
      )}
      {!loading && !error && filteredStockOuts.length === 0 && (
        <Panel title="No Records">
          <p className="text-sm text-muted-foreground">
            {searchQuery ? "No records match your search." : "No stock-out records yet."}
          </p>
        </Panel>
      )}

      <div className="space-y-4">
        {filteredStockOuts.map((stockOut) => {
          return (
            <Panel
              key={stockOut.stockOutId}
              title={`SO-${stockOut.stockOutId} · ${stockOut.branchName}`}
              action={<StatusPill status="Removed" variant="destructive" />}
            >
              <div className="mb-4 grid grid-cols-2 gap-3 text-sm md:grid-cols-3">
                <div>
                  <div className="text-xs uppercase tracking-wider text-muted-foreground">
                    Date Removed
                  </div>
                  <div className="font-medium">
                    {new Date(stockOut.dateRemoved).toLocaleDateString()}
                  </div>
                </div>
                <div>
                  <div className="text-xs uppercase tracking-wider text-muted-foreground">
                    Recorded By
                  </div>
                  <div className="font-medium">{stockOut.recordedByName}</div>
                </div>
                <div>
                  <div className="text-xs uppercase tracking-wider text-muted-foreground">
                    Total Items
                  </div>
                  <div className="font-medium">{stockOut.items.length}</div>
                </div>
              </div>

              {stockOut.items && stockOut.items.length > 0 && (
                <div className="mb-4 overflow-x-auto rounded-lg border">
                  <table className="w-full text-sm">
                    <thead className="bg-muted/50 text-xs uppercase text-muted-foreground">
                      <tr>
                        <th className="px-3 py-2 text-left font-medium">Item</th>
                        <th className="px-3 py-2 text-right font-medium">Qty Removed</th>
                        <th className="px-3 py-2 text-left font-medium">Unit</th>
                        <th className="px-3 py-2 text-left font-medium">Reason</th>
                      </tr>
                    </thead>
                    <tbody>
                      {stockOut.items.map((item) => (
                        <tr key={item.stockOutItemId} className="border-t">
                          <td className="px-3 py-2">{item.itemName}</td>
                          <td className="px-3 py-2 text-right">{item.quantityRemoved}</td>
                          <td className="px-3 py-2 text-muted-foreground">{item.unit}</td>
                          <td className="px-3 py-2">
                            <span className="inline-flex items-center rounded-full bg-destructive/10 px-2 py-0.5 text-xs font-medium text-destructive">
                              {item.reason}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {stockOut.remarks && stockOut.remarks !== "—" && (
                <div className="mb-4 rounded-lg bg-muted/30 p-3 text-sm">
                  <span className="font-medium">Remarks:</span> {stockOut.remarks}
                </div>
              )}

              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={() => setViewing(stockOut)}>
                  <Eye className="mr-1.5 h-3.5 w-3.5" /> View Details
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleDelete(stockOut)}
                  className="text-destructive hover:text-destructive"
                >
                  <Trash2 className="mr-1.5 h-3.5 w-3.5" /> Delete
                </Button>
              </div>
            </Panel>
          );
        })}
      </div>

      {creating && <StockOutCreator onClose={() => setCreating(false)} onCreate={refresh} />}
      {viewing && <StockOutViewer stockOut={viewing} onClose={() => setViewing(null)} />}
    </ProtectedShell>
  );
}

interface StockOutItemInput {
  itemId: number;
  quantityRemoved: number;
  reason: string;
}

function StockOutCreator({
  onClose,
  onCreate,
}: {
  onClose: () => void;
  onCreate: () => void;
}) {
  const { user } = useSession();
  const inventory = useApi<InventoryItemDto[]>("/inventoryitems");

  const [remarks, setRemarks] = useState("");
  const [items, setItems] = useState<StockOutItemInput[]>([
    { itemId: 0, quantityRemoved: 1, reason: "Damage" },
  ]);
  const [submitting, setSubmitting] = useState(false);

  const availableItems = inventory.data ?? [];

  function addItem() {
    setItems([...items, { itemId: 0, quantityRemoved: 1, reason: "Damage" }]);
  }

  function removeItem(index: number) {
    setItems(items.filter((_, i) => i !== index));
  }

  function updateItem(index: number, field: keyof StockOutItemInput, value: any) {
    const updated = [...items];
    updated[index] = { ...updated[index], [field]: value };
    setItems(updated);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (items.length === 0 || items.some((i) => i.itemId === 0)) {
      toast.error("Please add at least one valid item.");
      return;
    }

    setSubmitting(true);
    try {
      await api.post("/stockouts", {
        BranchId: user?.branchId,
        Remarks: remarks || null,
        Items: items.map((i) => ({
          ItemId: i.itemId,
          QuantityRemoved: i.quantityRemoved,
          Reason: i.reason,
        })),
      });
      toast.success("Stock-out recorded. Inventory updated.");
      onCreate();
      onClose();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to record stock-out.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Record Stock Out</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div>
            <Label htmlFor="remarks">Remarks (Optional)</Label>
            <Textarea
              id="remarks"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Notes about this removal..."
              className="mt-1.5"
              rows={2}
            />
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <Label>Items Removed *</Label>
              <Button type="button" variant="outline" size="sm" onClick={addItem}>
                <Plus className="mr-1.5 h-3.5 w-3.5" /> Add Item
              </Button>
            </div>
            <div className="space-y-2">
              {items.map((item, index) => (
                <div key={index} className="grid grid-cols-5 gap-2">
                  <div className="col-span-2">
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
                            {inv.name} ({inv.unit}) - Stock: {inv.quantity}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <Input
                    type="number"
                    placeholder="Qty"
                    value={item.quantityRemoved}
                    onChange={(e) =>
                      updateItem(index, "quantityRemoved", parseFloat(e.target.value) || 0)
                    }
                    min="0"
                    step="0.01"
                  />
                  <Select
                    value={item.reason}
                    onValueChange={(v) => updateItem(index, "reason", v)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Reason" />
                    </SelectTrigger>
                    <SelectContent>
                      {REASON_OPTIONS.map((r) => (
                        <SelectItem key={r.value} value={r.value}>
                          {r.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => removeItem(index)}
                    disabled={items.length === 1}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Recording…" : "Record Stock Out"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function StockOutViewer({
  stockOut,
  onClose,
}: {
  stockOut: StockOutDto;
  onClose: () => void;
}) {
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle>Stock Out Details</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="text-xs text-muted-foreground">Stock Out ID</Label>
              <p className="text-sm font-medium mt-1">SO-{stockOut.stockOutId}</p>
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Status</Label>
              <div className="mt-1">
                <StatusPill status="Removed" variant="destructive" />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="text-xs text-muted-foreground">Branch</Label>
              <p className="text-sm font-medium mt-1">{stockOut.branchName}</p>
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Recorded By</Label>
              <p className="text-sm font-medium mt-1">{stockOut.recordedByName}</p>
            </div>
          </div>

          <div>
            <Label className="text-xs text-muted-foreground">Date Removed</Label>
            <p className="text-sm font-medium mt-1">
              {new Date(stockOut.dateRemoved).toLocaleDateString("en-US", {
                year: "numeric",
                month: "long",
                day: "numeric",
              })}
            </p>
          </div>

          {stockOut.remarks && stockOut.remarks !== "—" && (
            <div>
              <Label className="text-xs text-muted-foreground">Remarks</Label>
              <p className="text-sm font-medium mt-1">{stockOut.remarks}</p>
            </div>
          )}

          <div>
            <Label className="text-xs text-muted-foreground mb-2 block">Items Removed</Label>
            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full text-sm">
                <thead className="bg-muted/50 text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2 text-left font-medium">Item</th>
                    <th className="px-3 py-2 text-right font-medium">Qty Removed</th>
                    <th className="px-3 py-2 text-left font-medium">Unit</th>
                    <th className="px-3 py-2 text-left font-medium">Reason</th>
                  </tr>
                </thead>
                <tbody>
                  {stockOut.items.map((item) => (
                    <tr key={item.stockOutItemId} className="border-t">
                      <td className="px-3 py-2">{item.itemName}</td>
                      <td className="px-3 py-2 text-right">{item.quantityRemoved}</td>
                      <td className="px-3 py-2 text-muted-foreground">{item.unit}</td>
                      <td className="px-3 py-2">
                        <span className="inline-flex items-center rounded-full bg-destructive/10 px-2 py-0.5 text-xs font-medium text-destructive">
                          {item.reason}
                        </span>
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
