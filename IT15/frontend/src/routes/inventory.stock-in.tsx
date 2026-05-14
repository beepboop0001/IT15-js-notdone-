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
import type {
  SupplierDto,
  SupplierOrderDto,
  StockInDto,
  InventoryItemDto,
} from "@/lib/api-types";

export const Route = createFileRoute("/inventory/stock-in")({
  head: () => ({ meta: [{ title: "Stock In — Brewlytics" }] }),
  component: StockInPage,
});

function StockInPage() {
  const { data, loading, error, refresh } = useApi<StockInDto[]>("/stockins");
  const [searchQuery, setSearchQuery] = useState("");
  const [creating, setCreating] = useState(false);
  const [viewing, setViewing] = useState<StockInDto | null>(null);

  const stockIns = data ?? [];

  // Filter stock ins based on search query
  const filteredStockIns = stockIns.filter((si) => {
    const query = searchQuery.toLowerCase();
    return (
      si.supplierName.toLowerCase().includes(query) ||
      si.branchName.toLowerCase().includes(query) ||
      si.receivedByName.toLowerCase().includes(query) ||
      si.remarks.toLowerCase().includes(query) ||
      `si-${si.stockInId}`.includes(query)
    );
  });

  async function handleDelete(stockIn: StockInDto) {
    if (
      !confirm(
        `Delete stock-in record SI-${stockIn.stockInId}? This action cannot be undone.`
      )
    )
      return;
    try {
      await api.delete(`/stockins/${stockIn.stockInId}`);
      toast.success("Stock-in record deleted.");
      refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to delete stock-in.");
    }
  }

  return (
    <ProtectedShell>
      <PageHeader
        title="Stock In"
        subtitle="Record inventory received from suppliers."
        actions={
          <Button onClick={() => setCreating(true)}>
            <Plus className="mr-1.5 h-4 w-4" /> New Stock In
          </Button>
        }
      />

      <Panel title="Search" className="mb-4">
        <Input
          placeholder="Search by SI number, supplier, branch, or remarks..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </Panel>

      {error && (
        <Panel title="Error">
          <p className="text-sm text-destructive">Failed to load stock-in records.</p>
        </Panel>
      )}
      {loading && (
        <Panel title="Loading">
          <p className="text-sm text-muted-foreground">Loading records…</p>
        </Panel>
      )}
      {!loading && !error && filteredStockIns.length === 0 && (
        <Panel title="No Records">
          <p className="text-sm text-muted-foreground">
            {searchQuery ? "No records match your search." : "No stock-in records yet."}
          </p>
        </Panel>
      )}

      <div className="space-y-4">
        {filteredStockIns.map((stockIn) => {
          const totalCost = stockIn.items.reduce((sum, item) => sum + item.totalCost, 0);
          return (
            <Panel
              key={stockIn.stockInId}
              title={`SI-${stockIn.stockInId} · ${stockIn.supplierName}`}
              action={<StatusPill status="Received" />}
            >
              <div className="mb-4 grid grid-cols-2 gap-3 text-sm md:grid-cols-4">
                <div>
                  <div className="text-xs uppercase tracking-wider text-muted-foreground">
                    Branch
                  </div>
                  <div className="font-medium">{stockIn.branchName}</div>
                </div>
                <div>
                  <div className="text-xs uppercase tracking-wider text-muted-foreground">
                    Date Received
                  </div>
                  <div className="font-medium">
                    {new Date(stockIn.dateReceived).toLocaleDateString()}
                  </div>
                </div>
                <div>
                  <div className="text-xs uppercase tracking-wider text-muted-foreground">
                    Received By
                  </div>
                  <div className="font-medium">{stockIn.receivedByName}</div>
                </div>
                <div>
                  <div className="text-xs uppercase tracking-wider text-muted-foreground">
                    Total Cost
                  </div>
                  <div className="font-semibold">₱{totalCost.toFixed(2)}</div>
                </div>
              </div>

              {stockIn.items && stockIn.items.length > 0 && (
                <div className="mb-4 overflow-x-auto rounded-lg border">
                  <table className="w-full text-sm">
                    <thead className="bg-muted/50 text-xs uppercase text-muted-foreground">
                      <tr>
                        <th className="px-3 py-2 text-left font-medium">Item</th>
                        <th className="px-3 py-2 text-right font-medium">Qty</th>
                        <th className="px-3 py-2 text-left font-medium">Unit</th>
                        <th className="px-3 py-2 text-right font-medium">Unit Cost</th>
                        <th className="px-3 py-2 text-right font-medium">Total</th>
                        <th className="px-3 py-2 text-left font-medium">Expiry</th>
                        <th className="px-3 py-2 text-left font-medium">Batch</th>
                      </tr>
                    </thead>
                    <tbody>
                      {stockIn.items.map((item) => (
                        <tr key={item.stockInItemId} className="border-t">
                          <td className="px-3 py-2">{item.itemName}</td>
                          <td className="px-3 py-2 text-right">{item.quantityReceived}</td>
                          <td className="px-3 py-2 text-muted-foreground">{item.unit}</td>
                          <td className="px-3 py-2 text-right">₱{item.unitCost.toFixed(2)}</td>
                          <td className="px-3 py-2 text-right font-medium">
                            ₱{item.totalCost.toFixed(2)}
                          </td>
                          <td className="px-3 py-2 text-muted-foreground">
                            {item.expirationDate
                              ? new Date(item.expirationDate).toLocaleDateString()
                              : "—"}
                          </td>
                          <td className="px-3 py-2 text-muted-foreground">
                            {item.batchNumber}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {stockIn.remarks && stockIn.remarks !== "—" && (
                <div className="mb-4 rounded-lg bg-muted/30 p-3 text-sm">
                  <span className="font-medium">Remarks:</span> {stockIn.remarks}
                </div>
              )}

              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={() => setViewing(stockIn)}>
                  <Eye className="mr-1.5 h-3.5 w-3.5" /> View Details
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleDelete(stockIn)}
                  className="text-destructive hover:text-destructive"
                >
                  <Trash2 className="mr-1.5 h-3.5 w-3.5" /> Delete
                </Button>
              </div>
            </Panel>
          );
        })}
      </div>

      {creating && <StockInCreator onClose={() => setCreating(false)} onCreate={refresh} />}
      {viewing && <StockInViewer stockIn={viewing} onClose={() => setViewing(null)} />}
    </ProtectedShell>
  );
}

interface StockInItemInput {
  itemId: number;
  quantityReceived: number;
  unitCost: number;
  expirationDate: string;
  batchNumber: string;
}

function StockInCreator({ onClose, onCreate }: { onClose: () => void; onCreate: () => void }) {
  const { user } = useSession();
  const [supplierId, setSupplierId] = useState("");
  const [supplierOrderId, setSupplierOrderId] = useState("");
  const [remarks, setRemarks] = useState("");
  const [items, setItems] = useState<StockInItemInput[]>([
    { itemId: 0, quantityReceived: 1, unitCost: 0, expirationDate: "", batchNumber: "" },
  ]);
  const [submitting, setSubmitting] = useState(false);

  // Load data only when dialog is open
  const suppliers = useApi<SupplierDto[]>("/suppliers");
  const supplierOrders = useApi<SupplierOrderDto[]>("/supplierorders");
  const inventory = useApi<InventoryItemDto[]>("/inventoryitems");

  const activeSuppliers = (suppliers.data ?? []).filter((s) => s.status === "Active");
  const pendingOrders = (supplierOrders.data ?? []).filter((so) => so.status === "Pending");
  const availableItems = inventory.data ?? [];

  // Auto-fill items when PO is selected
  function handlePOChange(poId: string) {
    setSupplierOrderId(poId);
    
    if (poId && poId !== "0") {
      const selectedPO = pendingOrders.find(po => po.supplierOrderId.toString() === poId);
      if (selectedPO && selectedPO.items && selectedPO.items.length > 0) {
        // Auto-fill supplier
        setSupplierId(selectedPO.supplierId.toString());
        // Auto-fill items from the PO
        const autoFilledItems = selectedPO.items.map(item => ({
          itemId: item.itemId,
          quantityReceived: item.quantity,
          unitCost: item.cost,
          expirationDate: "",
          batchNumber: ""
        }));
        setItems(autoFilledItems);
      }
    } else {
      // Reset to empty item if "None" is selected
      setItems([{ itemId: 0, quantityReceived: 1, unitCost: 0, expirationDate: "", batchNumber: "" }]);
    }
  }

  function addItem() {
    setItems([
      ...items,
      { itemId: 0, quantityReceived: 1, unitCost: 0, expirationDate: "", batchNumber: "" },
    ]);
  }

  function removeItem(index: number) {
    setItems(items.filter((_, i) => i !== index));
  }

  function updateItem(index: number, field: keyof StockInItemInput, value: any) {
    const updated = [...items];
    updated[index] = { ...updated[index], [field]: value };
    setItems(updated);
  }

  const totalCost = items.reduce((sum, item) => sum + item.quantityReceived * item.unitCost, 0);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (items.length === 0 || items.some((i) => i.itemId === 0)) {
      toast.error("Please add at least one valid item.");
      return;
    }

    setSubmitting(true);
    try {
      await api.post("/stockins", {
        BranchId: user?.branchId,
        SupplierId: supplierId && supplierId !== "0" ? parseInt(supplierId) : null,
        SupplierOrderId: supplierOrderId && supplierOrderId !== "0" ? parseInt(supplierOrderId) : null,
        Remarks: remarks || null,
        Items: items.map((i) => ({
          ItemId: i.itemId,
          QuantityReceived: i.quantityReceived,
          UnitCost: i.unitCost,
          ExpirationDate: i.expirationDate || null,
          BatchNumber: i.batchNumber || null,
        })),
      });
      toast.success("Stock-in recorded. Inventory updated.");
      onCreate();
      onClose();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to record stock-in.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Record Stock In</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="supplier">Supplier</Label>
              <Select value={supplierId} onValueChange={setSupplierId}>
                <SelectTrigger className="mt-1.5">
                  <SelectValue placeholder="Select supplier" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="0">None</SelectItem>
                  {activeSuppliers.map((s) => (
                    <SelectItem key={s.supplierId} value={s.supplierId.toString()}>
                      {s.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="po">Related PO</Label>
              <Select value={supplierOrderId} onValueChange={handlePOChange}>
                <SelectTrigger className="mt-1.5">
                  <SelectValue placeholder="Select PO" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="0">None</SelectItem>
                  {pendingOrders.map((so) => (
                    <SelectItem key={so.supplierOrderId} value={so.supplierOrderId.toString()}>
                      PO-{so.supplierOrderId} ({so.supplierName})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <Label htmlFor="remarks">Remarks (Optional)</Label>
            <Textarea
              id="remarks"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Notes about this delivery..."
              className="mt-1.5"
              rows={2}
            />
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <Label>Items Received *</Label>
              <Button type="button" variant="outline" size="sm" onClick={addItem}>
                <Plus className="mr-1.5 h-3.5 w-3.5" /> Add Item
              </Button>
            </div>
            <div className="space-y-2">
              {items.map((item, index) => (
                <div key={index} className="grid grid-cols-7 gap-2 items-end">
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
                            {inv.name} ({inv.unit})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    {index === 0 && <Label className="text-xs mb-1 block">Quantity</Label>}
                    <Input
                      type="number"
                      placeholder="Qty"
                      value={item.quantityReceived}
                      onChange={(e) =>
                        updateItem(index, "quantityReceived", parseFloat(e.target.value) || 0)
                      }
                      min="0"
                      step="0.01"
                    />
                  </div>
                  <div>
                    {index === 0 && <Label className="text-xs mb-1 block">Unit Cost</Label>}
                    <Input
                      type="number"
                      placeholder="Cost"
                      value={item.unitCost}
                      onChange={(e) =>
                        updateItem(index, "unitCost", parseFloat(e.target.value) || 0)
                      }
                      min="0"
                      step="0.01"
                    />
                  </div>
                  <div>
                    {index === 0 && <Label className="text-xs mb-1 block">Expiry Date</Label>}
                    <Input
                      type="date"
                      placeholder="Expiry"
                      value={item.expirationDate}
                      onChange={(e) => updateItem(index, "expirationDate", e.target.value)}
                    />
                  </div>
                  <div>
                    {index === 0 && <Label className="text-xs mb-1 block">Batch #</Label>}
                    <Input
                      type="text"
                      placeholder="Batch #"
                      value={item.batchNumber}
                      onChange={(e) => updateItem(index, "batchNumber", e.target.value)}
                    />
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
              <span className="font-semibold">Total Cost: ₱{totalCost.toFixed(2)}</span>
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Recording…" : "Record Stock In"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function StockInViewer({ stockIn, onClose }: { stockIn: StockInDto; onClose: () => void }) {
  const totalCost = stockIn.items.reduce((sum, item) => sum + item.totalCost, 0);

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle>Stock In Details</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="text-xs text-muted-foreground">Stock In ID</Label>
              <p className="text-sm font-medium mt-1">SI-{stockIn.stockInId}</p>
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Status</Label>
              <div className="mt-1">
                <StatusPill status="Received" />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="text-xs text-muted-foreground">Supplier</Label>
              <p className="text-sm font-medium mt-1">{stockIn.supplierName}</p>
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Branch</Label>
              <p className="text-sm font-medium mt-1">{stockIn.branchName}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="text-xs text-muted-foreground">Date Received</Label>
              <p className="text-sm font-medium mt-1">
                {new Date(stockIn.dateReceived).toLocaleDateString("en-US", {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </p>
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Received By</Label>
              <p className="text-sm font-medium mt-1">{stockIn.receivedByName}</p>
            </div>
          </div>

          {stockIn.supplierOrderId && (
            <div>
              <Label className="text-xs text-muted-foreground">Related Purchase Order</Label>
              <p className="text-sm font-medium mt-1">PO-{stockIn.supplierOrderId}</p>
            </div>
          )}

          {stockIn.remarks && stockIn.remarks !== "—" && (
            <div>
              <Label className="text-xs text-muted-foreground">Remarks</Label>
              <p className="text-sm font-medium mt-1">{stockIn.remarks}</p>
            </div>
          )}

          <div>
            <Label className="text-xs text-muted-foreground mb-2 block">Items Received</Label>
            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full text-sm">
                <thead className="bg-muted/50 text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2 text-left font-medium">Item</th>
                    <th className="px-3 py-2 text-right font-medium">Qty</th>
                    <th className="px-3 py-2 text-left font-medium">Unit</th>
                    <th className="px-3 py-2 text-right font-medium">Unit Cost</th>
                    <th className="px-3 py-2 text-right font-medium">Total</th>
                    <th className="px-3 py-2 text-left font-medium">Expiry</th>
                    <th className="px-3 py-2 text-left font-medium">Batch</th>
                  </tr>
                </thead>
                <tbody>
                  {stockIn.items.map((item) => (
                    <tr key={item.stockInItemId} className="border-t">
                      <td className="px-3 py-2">{item.itemName}</td>
                      <td className="px-3 py-2 text-right">{item.quantityReceived}</td>
                      <td className="px-3 py-2 text-muted-foreground">{item.unit}</td>
                      <td className="px-3 py-2 text-right">₱{item.unitCost.toFixed(2)}</td>
                      <td className="px-3 py-2 text-right font-medium">
                        ₱{item.totalCost.toFixed(2)}
                      </td>
                      <td className="px-3 py-2 text-muted-foreground">
                        {item.expirationDate
                          ? new Date(item.expirationDate).toLocaleDateString()
                          : "—"}
                      </td>
                      <td className="px-3 py-2 text-muted-foreground">{item.batchNumber}</td>
                    </tr>
                  ))}
                  <tr className="border-t bg-muted/30 font-semibold">
                    <td colSpan={4} className="px-3 py-2 text-right">
                      Total Cost:
                    </td>
                    <td className="px-3 py-2 text-right">₱{totalCost.toFixed(2)}</td>
                    <td colSpan={2}></td>
                  </tr>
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
