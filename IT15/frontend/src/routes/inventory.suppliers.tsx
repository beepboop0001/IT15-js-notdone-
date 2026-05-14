import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Plus, Pencil, Trash2, Eye, Ban, CheckCircle } from "lucide-react";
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
import type { SupplierDto } from "@/lib/api-types";

export const Route = createFileRoute("/inventory/suppliers")({
  head: () => ({ meta: [{ title: "Suppliers — Brewlytics" }] }),
  component: SuppliersPage,
});

function SuppliersPage() {
  const { data, loading, error, refresh } = useApi<SupplierDto[]>("/suppliers");
  const [searchQuery, setSearchQuery] = useState("");
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<SupplierDto | null>(null);
  const [viewing, setViewing] = useState<SupplierDto | null>(null);

  const suppliers = data ?? [];

  // Filter suppliers based on search query
  const filteredSuppliers = suppliers.filter((s) => {
    const query = searchQuery.toLowerCase();
    return (
      s.name.toLowerCase().includes(query) ||
      s.phoneNumber?.toLowerCase().includes(query) ||
      s.email?.toLowerCase().includes(query) ||
      s.address?.toLowerCase().includes(query)
    );
  });

  async function handleDelete(supplier: SupplierDto) {
    if (!confirm(`Delete supplier "${supplier.name}"? This action cannot be undone.`)) return;
    try {
      await api.delete(`/suppliers/${supplier.supplierId}`);
      toast.success("Supplier deleted.");
      refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to delete supplier.");
    }
  }

  async function handleToggleStatus(supplier: SupplierDto) {
    const newStatus = supplier.status === "Active" ? "Inactive" : "Active";
    try {
      await api.put(`/suppliers/${supplier.supplierId}`, {
        Name: supplier.name,
        PhoneNumber: supplier.phoneNumber,
        Email: supplier.email,
        Address: supplier.address,
        PaymentTerms: supplier.paymentTerms,
        Status: newStatus,
      });
      toast.success(`Supplier ${newStatus === "Active" ? "activated" : "deactivated"}.`);
      refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to update supplier status.");
    }
  }

  return (
    <ProtectedShell>
      <PageHeader
        title="Suppliers"
        subtitle="Manage vendors that supply ingredients and packaging."
        actions={
          <Button onClick={() => setCreating(true)}>
            <Plus className="mr-1.5 h-4 w-4" /> Add Supplier
          </Button>
        }
      />

      <Panel title="Search" className="mb-4">
        <Input
          placeholder="Search by supplier name, phone, email, or address..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </Panel>

      <Panel title="All Suppliers">
        {error && <p className="py-6 text-sm text-destructive">Failed to load suppliers.</p>}
        {loading && <p className="py-6 text-sm text-muted-foreground">Loading…</p>}
        {!loading && !error && filteredSuppliers.length === 0 && (
          <p className="py-6 text-sm text-muted-foreground">
            {searchQuery ? "No suppliers match your search." : "No suppliers yet."}
          </p>
        )}
        {filteredSuppliers.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-xs uppercase text-muted-foreground">
                <tr className="border-b">
                  <th className="py-2 text-left font-medium">ID</th>
                  <th className="py-2 text-left font-medium">Name</th>
                  <th className="py-2 text-left font-medium">Phone</th>
                  <th className="py-2 text-left font-medium">Email</th>
                  <th className="py-2 text-left font-medium">Payment Terms</th>
                  <th className="py-2 text-left font-medium">Status</th>
                  <th className="py-2 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredSuppliers.map((s) => (
                  <tr key={s.supplierId} className="border-b last:border-0">
                    <td className="py-3 font-medium">S-{s.supplierId}</td>
                    <td className="py-3">{s.name}</td>
                    <td className="py-3 text-muted-foreground">{s.phoneNumber || "—"}</td>
                    <td className="py-3 text-muted-foreground">{s.email || "—"}</td>
                    <td className="py-3 text-muted-foreground">{s.paymentTerms || "—"}</td>
                    <td className="py-3">
                      <StatusPill status={s.status === "Active" ? "Active" : "Inactive"} />
                    </td>
                    <td className="py-3">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setViewing(s)}
                          title="View Details"
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setEditing(s)}
                          title="Edit"
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleToggleStatus(s)}
                          title={s.status === "Active" ? "Deactivate" : "Activate"}
                        >
                          {s.status === "Active" ? (
                            <Ban className="h-4 w-4 text-warning" />
                          ) : (
                            <CheckCircle className="h-4 w-4 text-success" />
                          )}
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDelete(s)}
                          title="Delete"
                          className="text-destructive hover:text-destructive"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      {creating && <SupplierCreator onClose={() => setCreating(false)} onCreate={refresh} />}
      {editing && (
        <SupplierEditor supplier={editing} onClose={() => setEditing(null)} onSave={refresh} />
      )}
      {viewing && <SupplierViewer supplier={viewing} onClose={() => setViewing(null)} />}
    </ProtectedShell>
  );
}

function SupplierCreator({ onClose, onCreate }: { onClose: () => void; onCreate: () => void }) {
  const [name, setName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [paymentTerms, setPaymentTerms] = useState("Cash");
  const [status, setStatus] = useState("Active");
  const [submitting, setSubmitting] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post("/suppliers", {
        Name: name.trim(),
        PhoneNumber: phoneNumber.trim(),
        Email: email.trim(),
        Address: address.trim(),
        PaymentTerms: paymentTerms,
        Status: status,
      });
      toast.success(`Supplier "${name}" created.`);
      onCreate();
      onClose();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to create supplier.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Add Supplier</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="name">Supplier Name *</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="ABC Trading Co."
                className="mt-1.5"
                required
              />
            </div>
            <div>
              <Label htmlFor="phone">Phone Number *</Label>
              <Input
                id="phone"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                placeholder="+63 912 345 6789"
                className="mt-1.5"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="supplier@example.com"
                className="mt-1.5"
              />
            </div>
            <div>
              <Label htmlFor="payment">Payment Terms</Label>
              <Select value={paymentTerms} onValueChange={setPaymentTerms}>
                <SelectTrigger className="mt-1.5">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Cash">Cash</SelectItem>
                  <SelectItem value="15 days">15 days</SelectItem>
                  <SelectItem value="30 days">30 days</SelectItem>
                  <SelectItem value="45 days">45 days</SelectItem>
                  <SelectItem value="60 days">60 days</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <Label htmlFor="address">Address</Label>
            <Textarea
              id="address"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="123 Main St, City, Province"
              className="mt-1.5"
              rows={3}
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

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Creating…" : "Create Supplier"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function SupplierEditor({
  supplier,
  onClose,
  onSave,
}: {
  supplier: SupplierDto;
  onClose: () => void;
  onSave: () => void;
}) {
  const [name, setName] = useState(supplier.name);
  const [phoneNumber, setPhoneNumber] = useState(supplier.phoneNumber || "");
  const [email, setEmail] = useState(supplier.email || "");
  const [address, setAddress] = useState(supplier.address || "");
  const [paymentTerms, setPaymentTerms] = useState(supplier.paymentTerms || "Cash");
  const [status, setStatus] = useState(supplier.status || "Active");
  const [submitting, setSubmitting] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.put(`/suppliers/${supplier.supplierId}`, {
        Name: name.trim(),
        PhoneNumber: phoneNumber.trim(),
        Email: email.trim(),
        Address: address.trim(),
        PaymentTerms: paymentTerms,
        Status: status,
      });
      toast.success(`Supplier "${name}" updated.`);
      onSave();
      onClose();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to update supplier.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Edit Supplier</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="ename">Supplier Name *</Label>
              <Input
                id="ename"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1.5"
                required
              />
            </div>
            <div>
              <Label htmlFor="ephone">Phone Number *</Label>
              <Input
                id="ephone"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                className="mt-1.5"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="eemail">Email</Label>
              <Input
                id="eemail"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1.5"
              />
            </div>
            <div>
              <Label htmlFor="epayment">Payment Terms</Label>
              <Select value={paymentTerms} onValueChange={setPaymentTerms}>
                <SelectTrigger className="mt-1.5">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Cash">Cash</SelectItem>
                  <SelectItem value="15 days">15 days</SelectItem>
                  <SelectItem value="30 days">30 days</SelectItem>
                  <SelectItem value="45 days">45 days</SelectItem>
                  <SelectItem value="60 days">60 days</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <Label htmlFor="eaddress">Address</Label>
            <Textarea
              id="eaddress"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="mt-1.5"
              rows={3}
            />
          </div>

          <div>
            <Label htmlFor="estatus">Status</Label>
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

function SupplierViewer({ supplier, onClose }: { supplier: SupplierDto; onClose: () => void }) {
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Supplier Details</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="text-xs text-muted-foreground">Supplier ID</Label>
              <p className="text-sm font-medium mt-1">S-{supplier.supplierId}</p>
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Status</Label>
              <div className="mt-1">
                <StatusPill status={supplier.status === "Active" ? "Active" : "Inactive"} />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="text-xs text-muted-foreground">Supplier Name</Label>
              <p className="text-sm font-medium mt-1">{supplier.name}</p>
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Phone Number</Label>
              <p className="text-sm font-medium mt-1">{supplier.phoneNumber || "—"}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="text-xs text-muted-foreground">Email</Label>
              <p className="text-sm font-medium mt-1">{supplier.email || "—"}</p>
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Payment Terms</Label>
              <p className="text-sm font-medium mt-1">{supplier.paymentTerms || "—"}</p>
            </div>
          </div>

          <div>
            <Label className="text-xs text-muted-foreground">Address</Label>
            <p className="text-sm font-medium mt-1">{supplier.address || "—"}</p>
          </div>

          <div>
            <Label className="text-xs text-muted-foreground">Created Date</Label>
            <p className="text-sm font-medium mt-1">
              {supplier.createdDate
                ? new Date(supplier.createdDate).toLocaleDateString("en-US", {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })
                : "—"}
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
