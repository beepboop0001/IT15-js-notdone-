import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Pencil, Ban, Plus, RotateCcw } from "lucide-react";
import { ProtectedShell } from "@/components/protected-shell";
import { PageHeader, Panel, StatusPill } from "@/components/ui-kit";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { useSession } from "@/lib/auth-store";
import { useApi, api } from "@/lib/api";
import type { BranchDto } from "@/lib/api-types";

export const Route = createFileRoute("/admin/branches")({
  head: () => ({ meta: [{ title: "Branch Management — Brewlytics" }] }),
  component: () => (
    <ProtectedShell>
      <BranchManagement />
    </ProtectedShell>
  ),
});

function BranchManagement() {
  const { user } = useSession();
  const cafeId = user?.cafeId ?? null;
  const { data, loading, error, refresh } = useApi<BranchDto[]>("/branches");

  const branches = useMemo(
    () =>
      (data ?? []).filter((b) => (cafeId ? b.cafeId === cafeId : true)),
    [data, cafeId],
  );

  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<BranchDto | null>(null);
  const [deactivating, setDeactivating] = useState<BranchDto | null>(null);

  async function handleCreate(name: string) {
    if (!cafeId) {
      toast.error("No cafe in session.");
      return;
    }
    if (!name.trim()) return toast.error("Branch name is required.");
    try {
      await api.post("/branches", { 
        CafeId: cafeId, 
        Name: name.trim(), 
        ManagerName: null,
        ManagerId: null
      });
      toast.success(`Branch "${name}" created.`);
      setCreateOpen(false);
      refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to create branch.");
    }
  }

  async function handleRename(name: string) {
    if (!editing) return;
    if (!name.trim()) return toast.error("Branch name is required.");
    try {
      await api.put(`/branches/${editing.branchId}`, {
        CafeId: editing.cafeId,
        Name: name.trim(),
        ManagerName: editing.managerName || null,
        ManagerId: editing.managerId || null
      });
      toast.success("Branch updated.");
      setEditing(null);
      refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to update branch.");
    }
  }

  async function handleDeactivate(reason: string) {
    if (!deactivating) return;
    if (!reason.trim()) return toast.error("Deactivation reason is required.");
    try {
      await api.put(`/branches/${deactivating.branchId}/deactivate`, { Reason: reason.trim() });
      toast.success(`Branch "${deactivating.name}" deactivated.`);
      setDeactivating(null);
      refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not deactivate branch.");
    }
  }

  async function handleActivate(branch: BranchDto) {
    try {
      await api.put(`/branches/${branch.branchId}/activate`, {});
      toast.success(`Branch "${branch.name}" reactivated.`);
      refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not reactivate branch.");
    }
  }

  return (
    <>
      <PageHeader
        title="Branch Management"
        subtitle={`${branches.length} ${branches.length === 1 ? "branch" : "branches"}`}
        actions={
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="mr-1.5 h-4 w-4" /> Add Branch
          </Button>
        }
      />

      {error && <p className="py-6 text-sm text-destructive">Failed to load branches.</p>}
      {loading && <p className="py-6 text-sm text-muted-foreground">Loading…</p>}

      {!loading && branches.length === 0 ? (
        <Panel title="No branches yet">
          <p className="text-sm text-muted-foreground">
            Add your first branch to start tracking sales and inventory per location.
          </p>
        </Panel>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {branches.map((b) => (
            <Panel key={b.branchId} title={b.name}>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Manager</span>
                  <div className="flex flex-col items-end gap-1">
                    {b.managers && b.managers.length > 0 ? (
                      b.managers.map((manager) => (
                        <span key={manager.userId} className="font-medium">
                          {manager.name}
                        </span>
                      ))
                    ) : (
                      <span className="font-medium">—</span>
                    )}
                  </div>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Created</span>
                  <span className="font-medium">
                    {new Date(b.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Status</span>
                  <StatusPill status={b.isActive ? "Active" : "Inactive"} />
                </div>
                {!b.isActive && b.deactivationReason && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Reason</span>
                    <span className="font-medium text-xs">{b.deactivationReason}</span>
                  </div>
                )}
              </div>
              <div className="mt-4 flex justify-end gap-2">
                {b.isActive ? (
                  <>
                    <Button variant="outline" size="sm" onClick={() => setEditing(b)}>
                      <Pencil className="mr-1.5 h-3.5 w-3.5" /> Edit
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-destructive"
                      onClick={() => setDeactivating(b)}
                    >
                      <Ban className="mr-1.5 h-3.5 w-3.5" /> Deactivate
                    </Button>
                  </>
                ) : (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleActivate(b)}
                  >
                    <RotateCcw className="mr-1.5 h-3.5 w-3.5" /> Reactivate
                  </Button>
                )}
              </div>
            </Panel>
          ))}
        </div>
      )}

      <BranchDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        title="Add Branch"
        description="Create a new location for your cafe."
        submitLabel="Create Branch"
        onSubmit={handleCreate}
      />

      <BranchDialog
        open={!!editing}
        onOpenChange={(o) => !o && setEditing(null)}
        title="Edit Branch"
        description="Update this branch's name."
        submitLabel="Save Changes"
        defaultName={editing?.name ?? ""}
        onSubmit={handleRename}
      />

      <DeactivateDialog
        open={!!deactivating}
        onOpenChange={(o) => !o && setDeactivating(null)}
        branchName={deactivating?.name ?? ""}
        onConfirm={handleDeactivate}
      />
    </>
  );
}

interface BranchDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  submitLabel: string;
  defaultName?: string;
  onSubmit: (name: string) => void;
}

function BranchDialog({
  open,
  onOpenChange,
  title,
  description,
  submitLabel,
  defaultName = "",
  onSubmit,
}: BranchDialogProps) {
  const [name, setName] = useState(defaultName);

  useMemo(() => {
    if (open) {
      setName(defaultName);
    }
  }, [open, defaultName]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit(name);
          }}
          className="space-y-4"
        >
          <div>
            <Label htmlFor="branch-name">Branch Name</Label>
            <Input
              id="branch-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Downtown"
              className="mt-1.5"
              required
              autoFocus
            />
            <p className="mt-1.5 text-xs text-muted-foreground">
              Managers are assigned to branches in Employee Accounts.
            </p>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit">{submitLabel}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

interface DeactivateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  branchName: string;
  onConfirm: (reason: string) => void;
}

function DeactivateDialog({
  open,
  onOpenChange,
  branchName,
  onConfirm,
}: DeactivateDialogProps) {
  const [reason, setReason] = useState("");

  useMemo(() => {
    if (open) {
      setReason("");
    }
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Deactivate "{branchName}"?</DialogTitle>
          <DialogDescription>
            This branch will be marked as inactive but kept for historical records.
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onConfirm(reason);
          }}
          className="space-y-4"
        >
          <div>
            <Label htmlFor="deactivation-reason">Reason for Deactivation</Label>
            <Textarea
              id="deactivation-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g., Loss, Low profit, Not profitable, Low performance"
              className="mt-1.5"
              rows={3}
              required
              autoFocus
            />
            <p className="mt-1.5 text-xs text-muted-foreground">
              Common reasons: Loss, Low profit, Not profitable, Low performance
            </p>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="destructive">
              Deactivate Branch
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
