import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PlatformShell, FilterChips } from "@/components/platform-shell";
import { PageHeader, Panel, StatusPill } from "@/components/ui-kit";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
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
import { useApi, api } from "@/lib/api";
import type { CafeDto, BranchDto, SubscriptionDto } from "@/lib/api-types";

export const Route = createFileRoute("/platform/companies")({
  head: () => ({ meta: [{ title: "Cafes — Brewlytics Platform" }] }),
  component: () => (
    <PlatformShell>
      <CompaniesPage />
    </PlatformShell>
  ),
});

type Filter = "all" | "active" | "suspended";

function CompaniesPage() {
  const cafes = useApi<CafeDto[]>("/cafes");
  const branches = useApi<BranchDto[]>("/branches");
  const subs = useApi<SubscriptionDto[]>("/subscriptions");

  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [deleting, setDeleting] = useState<CafeDto | null>(null);

  const branchCount = useMemo(() => {
    const m = new Map<number, number>();
    (branches.data ?? []).forEach((b) =>
      m.set(b.cafeId, (m.get(b.cafeId) ?? 0) + 1),
    );
    return m;
  }, [branches.data]);

  const subStatus = useMemo(() => {
    const m = new Map<number, string>();
    (subs.data ?? []).forEach((s) => m.set(s.cafeId, s.status));
    return m;
  }, [subs.data]);

  const cafeList = cafes.data ?? [];

  const filtered = useMemo(() => {
    return cafeList
      .filter((c) => {
        const status = (subStatus.get(c.cafeId) ?? "active").toLowerCase();
        if (filter === "all") return true;
        if (filter === "active") return status !== "suspended";
        return status === "suspended";
      })
      .filter((c) => {
        const q = query.trim().toLowerCase();
        if (!q) return true;
        return (
          c.name.toLowerCase().includes(q) ||
          c.address.toLowerCase().includes(q)
        );
      });
  }, [cafeList, query, filter, subStatus]);

  async function confirmDelete() {
    if (!deleting) return;
    try {
      await api.delete(`/cafes/${deleting.cafeId}`);
      toast.success(`${deleting.name} deleted.`);
      setDeleting(null);
      cafes.refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to delete cafe.");
    }
  }

  return (
    <>
      <PageHeader
        title="Cafes"
        subtitle={`${cafeList.length} registered ${cafeList.length === 1 ? "cafe" : "cafes"} on the platform.`}
      />

      <Panel title="All Cafes">
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search cafe or address..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="pl-9"
            />
          </div>
          <FilterChips
            value={filter}
            onChange={setFilter}
            options={[
              { value: "all", label: "All" },
              { value: "active", label: "Active" },
              { value: "suspended", label: "Suspended" },
            ]}
          />
        </div>

        {cafes.error && (
          <p className="py-6 text-sm text-destructive">Failed to load cafes.</p>
        )}
        {cafes.loading && (
          <p className="py-6 text-sm text-muted-foreground">Loading…</p>
        )}
        {!cafes.loading && filtered.length === 0 && (
          <p className="py-12 text-center text-sm text-muted-foreground">
            {cafeList.length === 0 ? "No cafes registered yet." : "No cafes match your filters."}
          </p>
        )}

        {filtered.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="py-2 pr-3 font-medium">Cafe</th>
                  <th className="py-2 pr-3 font-medium">Address</th>
                  <th className="py-2 pr-3 font-medium">Branches</th>
                  <th className="py-2 pr-3 font-medium">Status</th>
                  <th className="py-2 pr-3" />
                </tr>
              </thead>
              <tbody>
                {filtered.map((c) => {
                  const status = (subStatus.get(c.cafeId) ?? "active").toLowerCase();
                  return (
                    <tr key={c.cafeId} className="border-b last:border-0">
                      <td className="py-3 pr-3">
                        <div className="font-medium">{c.name}</div>
                        <div className="text-xs text-muted-foreground">#{c.cafeId}</div>
                      </td>
                      <td className="py-3 pr-3 text-muted-foreground">{c.address}</td>
                      <td className="py-3 pr-3">{branchCount.get(c.cafeId) ?? 0}</td>
                      <td className="py-3 pr-3">
                        <StatusPill status={status === "suspended" ? "Suspended" : "Active"} />
                      </td>
                      <td className="py-3 pr-3 text-right">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-destructive"
                          onClick={() => setDeleting(c)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <AlertDialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete "{deleting?.name}"?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently remove the cafe and all related data. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
