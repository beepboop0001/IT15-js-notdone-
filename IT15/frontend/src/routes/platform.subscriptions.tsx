import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Search, Calendar } from "lucide-react";
import { PlatformShell, FilterChips } from "@/components/platform-shell";
import { PageHeader, Panel, StatusPill } from "@/components/ui-kit";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { useApi, api } from "@/lib/api";
import { SUBSCRIPTION_PLANS_SIGNUP_API_PATH } from "@/lib/subscription-plans";
import { toast } from "sonner";
import type { SubscriptionDto, SubscriptionPlanDto, CafeDto } from "@/lib/api-types";

export const Route = createFileRoute("/platform/subscriptions")({
  head: () => ({ meta: [{ title: "Subscriptions — Brewlytics Platform" }] }),
  component: () => (
    <PlatformShell>
      <SubscriptionsPage />
    </PlatformShell>
  ),
});

type StatusFilter = "all" | "active" | "suspended";

function SubscriptionsPage() {
  const subs = useApi<SubscriptionDto[]>("/subscriptions");
  const plans = useApi<SubscriptionPlanDto[]>(SUBSCRIPTION_PLANS_SIGNUP_API_PATH);
  const cafes = useApi<CafeDto[]>("/cafes");

  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [editingDates, setEditingDates] = useState<SubscriptionDto | null>(null);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const cafeMap = useMemo(() => {
    const m = new Map<number, CafeDto>();
    (cafes.data ?? []).forEach((c) => m.set(c.cafeId, c));
    return m;
  }, [cafes.data]);

  const planMap = useMemo(() => {
    const m = new Map<number, SubscriptionPlanDto>();
    (plans.data ?? []).forEach((p) => m.set(p.planId, p));
    return m;
  }, [plans.data]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (subs.data ?? []).filter((s) => {
      const sStatus = s.status.toLowerCase();
      if (status === "active" && sStatus === "suspended") return false;
      if (status === "suspended" && sStatus !== "suspended") return false;
      if (!q) return true;
      const cafe = cafeMap.get(s.cafeId);
      return (
        cafe?.name.toLowerCase().includes(q) ||
        cafe?.address.toLowerCase().includes(q)
      );
    });
  }, [subs.data, status, query, cafeMap]);

  async function changePlan(sub: SubscriptionDto, planId: number) {
    try {
      await api.put(`/subscriptions/${sub.subscriptionId}`, {
        cafeId: sub.cafeId,
        planId,
        status: sub.status,
        paymentReference: sub.paymentReference,
        startDate: sub.startDate,
        endDate: sub.endDate,
      });
      toast.success("Plan updated");
      subs.refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to update.");
    }
  }

  function openDateEditor(sub: SubscriptionDto) {
    setEditingDates(sub);
    setStartDate(sub.startDate ? new Date(sub.startDate).toISOString().split("T")[0] : "");
    setEndDate(sub.endDate ? new Date(sub.endDate).toISOString().split("T")[0] : "");
  }

  async function saveDates() {
    if (!editingDates) return;
    try {
      await api.put(`/subscriptions/${editingDates.subscriptionId}`, {
        cafeId: editingDates.cafeId,
        planId: editingDates.planId,
        status: editingDates.status,
        paymentReference: editingDates.paymentReference,
        startDate: startDate ? new Date(startDate).toISOString() : null,
        endDate: endDate ? new Date(endDate).toISOString() : null,
      });
      toast.success("Subscription dates updated");
      setEditingDates(null);
      subs.refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to update dates.");
    }
  }

  return (
    <>
      <PageHeader title="Subscriptions" subtitle="Every active subscription across the network." />

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search cafes…"
            className="pl-9"
          />
        </div>
        <FilterChips
          value={status}
          onChange={setStatus}
          options={[
            { value: "all", label: "All" },
            { value: "active", label: "Active" },
            { value: "suspended", label: "Suspended" },
          ]}
        />
      </div>

      <Panel title={`${filtered.length} subscriptions`}>
        {subs.loading && <p className="py-6 text-sm text-muted-foreground">Loading…</p>}
        {subs.error && <p className="py-6 text-sm text-destructive">Failed to load subscriptions.</p>}
        {!subs.loading && !subs.error && filtered.length === 0 && (
          <p className="py-12 text-center text-sm text-muted-foreground">
            No subscriptions match your filters.
          </p>
        )}
        {filtered.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="py-2 pr-3 font-medium">Cafe</th>
                  <th className="py-2 pr-3 font-medium">Status</th>
                  <th className="py-2 pr-3 font-medium">Plan</th>
                  <th className="py-2 pr-3 font-medium">Started</th>
                  <th className="py-2 pr-3 font-medium">Ends</th>
                  <th className="py-2 pr-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((s) => {
                  const cafe = cafeMap.get(s.cafeId);
                  return (
                    <tr key={s.subscriptionId} className="border-b last:border-0">
                      <td className="py-2.5 pr-3">
                        <div className="font-medium">{cafe?.name ?? `Cafe #${s.cafeId}`}</div>
                        <div className="text-xs text-muted-foreground">{cafe?.address ?? ""}</div>
                      </td>
                      <td className="py-2.5 pr-3">
                        <StatusPill status={s.status.toLowerCase() === "suspended" ? "Suspended" : "Active"} />
                      </td>
                      <td className="py-2.5 pr-3">
                        <Select
                          value={String(s.planId)}
                          onValueChange={(v) => changePlan(s, Number(v))}
                        >
                          <SelectTrigger className="h-8 w-44">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {(plans.data ?? []).map((p) => (
                              <SelectItem key={p.planId} value={String(p.planId)}>
                                {p.planName} — ${p.price}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <div className="mt-1 text-xs text-muted-foreground">
                          ${planMap.get(s.planId)?.price ?? "—"}
                        </div>
                      </td>
                      <td className="py-2.5 pr-3 text-muted-foreground">
                        {s.startDate ? new Date(s.startDate).toLocaleDateString() : "Not set"}
                      </td>
                      <td className="py-2.5 pr-3 text-muted-foreground">
                        {s.endDate ? new Date(s.endDate).toLocaleDateString() : "Not set"}
                      </td>
                      <td className="py-2.5 pr-3">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openDateEditor(s)}
                        >
                          <Calendar className="mr-1 h-3 w-3" />
                          Edit Dates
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

      {/* Date Editor Dialog */}
      <Dialog open={!!editingDates} onOpenChange={(open) => !open && setEditingDates(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Subscription Dates</DialogTitle>
            <DialogDescription>
              Update the start and end dates for {cafeMap.get(editingDates?.cafeId ?? 0)?.name}'s subscription.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label htmlFor="startDate">Start Date</Label>
              <Input
                id="startDate"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="mt-1.5"
              />
            </div>
            <div>
              <Label htmlFor="endDate">End Date</Label>
              <Input
                id="endDate"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="mt-1.5"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingDates(null)}>
              Cancel
            </Button>
            <Button onClick={saveDates}>
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
