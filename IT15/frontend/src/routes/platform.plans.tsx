import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Pencil, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { PlatformShell } from "@/components/platform-shell";
import { PageHeader, Panel } from "@/components/ui-kit";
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
import { useApi, api } from "@/lib/api";
import { SUBSCRIPTION_PLANS_SIGNUP_API_PATH } from "@/lib/subscription-plans";
import type { SubscriptionPlanDto, SubscriptionDto } from "@/lib/api-types";

export const Route = createFileRoute("/platform/plans")({
  head: () => ({ meta: [{ title: "Plans — Brewlytics Platform" }] }),
  component: () => (
    <PlatformShell>
      <PlansPage />
    </PlatformShell>
  ),
});

function parseFeatures(raw: string): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed.map(String);
  } catch {
    /* fall through */
  }
  return raw.split(/\r?\n|,/).map((s) => s.trim()).filter(Boolean);
}

function PlansPage() {
  /** Same payload and order as /register — single source of truth for “live” plans */
  const signupCatalog = useApi<SubscriptionPlanDto[]>(SUBSCRIPTION_PLANS_SIGNUP_API_PATH);
  const subs = useApi<SubscriptionDto[]>("/subscriptions");
  const [editing, setEditing] = useState<SubscriptionPlanDto | null>(null);
  const [adding, setAdding] = useState(false);

  const registrationPlans = signupCatalog.data ?? [];

  function refreshPlans() {
    signupCatalog.refresh();
  }

  const subscribers = useMemo(() => {
    const m = new Map<number, number>();
    (subs.data ?? []).forEach((s) =>
      m.set(s.planId, (m.get(s.planId) ?? 0) + 1),
    );
    return m;
  }, [subs.data]);

  async function handleSave(next: SubscriptionPlanDto) {
    try {
      await api.put(`/subscriptionplans/${next.planId}`, {
        planName: next.planName,
        price: next.price,
        durationDays: next.durationDays,
        features: next.features,
        maxEmployees: next.maxEmployees,
        maxBranches: next.maxBranches,
      });
      toast.success(`${next.planName} updated.`);
      setEditing(null);
      refreshPlans();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to update plan.");
    }
  }

  async function handleCreate(plan: Omit<SubscriptionPlanDto, "planId">) {
    try {
      await api.post("/subscriptionplans", {
        planName: plan.planName,
        price: plan.price,
        durationDays: plan.durationDays,
        features: plan.features,
        maxEmployees: plan.maxEmployees,
        maxBranches: plan.maxBranches,
        isArchived: false,
      });
      toast.success(`${plan.planName} created.`);
      setAdding(false);
      refreshPlans();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to create plan.");
    }
  }

  async function handleDelete(planId: number, planName: string) {
    if (
      !confirm(
        `Delete "${planName}"? This action cannot be undone.`,
      )
    )
      return;
    try {
      await api.delete(`/subscriptionplans/${planId}`);
      toast.success(`${planName} deleted.`);
      refreshPlans();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to delete plan.");
    }
  }

  return (
    <>
      <PageHeader
        title="Plans &amp; Pricing"
        subtitle="Live plans match the café registration page."
      />

      <div className="mb-4 flex justify-between items-center">
        <div></div>
        <Button onClick={() => setAdding(true)}>
          <Plus className="mr-1.5 h-4 w-4" /> Add Plan
        </Button>
      </div>

      {signupCatalog.error && (
        <Panel title="Error">
          <p className="text-sm text-destructive">
            Failed to load the registration catalog (plans shown to café owners).
          </p>
        </Panel>
      )}
      {signupCatalog.loading && (
        <Panel title="Loading">
          <p className="text-sm text-muted-foreground">Loading plans…</p>
        </Panel>
      )}

      <h2 className="mb-3 font-display text-lg font-semibold">Live on registration</h2>
      <p className="mb-4 text-sm text-muted-foreground">
        This list is loaded from the same API as the public signup form, in the same order.
      </p>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {registrationPlans.map((p) => {
          const features = parseFeatures(p.features);
          return (
            <Panel
              key={p.planId}
              title={p.planName}
              action={
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setEditing(p)}
                    className="text-destructive hover:text-destructive"
                  >
                    <Pencil className="mr-1.5 h-3.5 w-3.5" /> Edit
                  </Button>
                </div>
              }
            >
              <div className="font-display text-3xl font-semibold">${p.price}</div>
              <p className="mt-1 text-sm text-muted-foreground">
                {p.durationDays} day cycle · max {p.maxBranches} branch
                {p.maxBranches === 1 ? "" : "es"} · {p.maxEmployees} employees
              </p>
              <ul className="mt-4 space-y-1.5 text-sm">
                {features.map((f, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="mt-1 inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                    {f}
                  </li>
                ))}
              </ul>
              <div className="mt-4 border-t pt-3 text-xs text-muted-foreground">
                {subscribers.get(p.planId) ?? 0} subscriber
                {(subscribers.get(p.planId) ?? 0) === 1 ? "" : "s"}
              </div>
            </Panel>
          );
        })}
      </div>

      {editing && (
        <PlanEditor
          plan={editing}
          onClose={() => setEditing(null)}
          onSave={handleSave}
        />
      )}

      {adding && (
        <PlanCreator
          onClose={() => setAdding(false)}
          onCreate={handleCreate}
        />
      )}
    </>
  );
}

function PlanEditor({
  plan,
  onClose,
  onSave,
}: {
  plan: SubscriptionPlanDto;
  onClose: () => void;
  onSave: (p: SubscriptionPlanDto) => void;
}) {
  const [name, setName] = useState(plan.planName);
  const [price, setPrice] = useState(String(plan.price));
  const [duration, setDuration] = useState(String(plan.durationDays));
  const [maxEmployees, setMaxEmployees] = useState(String(plan.maxEmployees));
  const [maxBranches, setMaxBranches] = useState(String(plan.maxBranches));
  const [features, setFeatures] = useState<string[]>(parseFeatures(plan.features));
  const [draft, setDraft] = useState("");

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!name.trim() || !price.trim()) {
      toast.error("Name and price are required.");
      return;
    }
    onSave({
      ...plan,
      planName: name.trim(),
      price: Number(price),
      durationDays: Number(duration) || plan.durationDays,
      features: JSON.stringify(features.filter((f) => f.trim())),
      maxEmployees: Number(maxEmployees) || plan.maxEmployees,
      maxBranches: Number(maxBranches) || plan.maxBranches,
    });
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit "{plan.planName}" plan</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="pname">Name</Label>
              <Input id="pname" value={name} onChange={(e) => setName(e.target.value)} className="mt-1.5" required />
            </div>
            <div>
              <Label htmlFor="pprice">Price ($)</Label>
              <Input id="pprice" type="number" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} className="mt-1.5" required />
            </div>
          </div>
          <div>
            <Label htmlFor="pdur">Duration (days)</Label>
            <Input id="pdur" type="number" value={duration} onChange={(e) => setDuration(e.target.value)} className="mt-1.5" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="pemp">Max employees</Label>
              <Input
                id="pemp"
                type="number"
                min={1}
                value={maxEmployees}
                onChange={(e) => setMaxEmployees(e.target.value)}
                className="mt-1.5"
              />
            </div>
            <div>
              <Label htmlFor="pbr">Max branches</Label>
              <Input
                id="pbr"
                type="number"
                min={1}
                value={maxBranches}
                onChange={(e) => setMaxBranches(e.target.value)}
                className="mt-1.5"
              />
            </div>
          </div>
          <div>
            <Label>Features</Label>
            <div className="mt-1.5 space-y-2">
              {features.map((f, i) => (
                <div key={i} className="flex items-center gap-2">
                  <Input
                    value={f}
                    onChange={(e) =>
                      setFeatures(features.map((x, j) => (j === i ? e.target.value : x)))
                    }
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => setFeatures(features.filter((_, j) => j !== i))}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ))}
              <div className="flex items-center gap-2">
                <Input
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Add a feature..."
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      if (draft.trim()) {
                        setFeatures([...features, draft.trim()]);
                        setDraft("");
                      }
                    }
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => {
                    if (draft.trim()) {
                      setFeatures([...features, draft.trim()]);
                      setDraft("");
                    }
                  }}
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit">Save Changes</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function PlanCreator({
  onClose,
  onCreate,
}: {
  onClose: () => void;
  onCreate: (p: Omit<SubscriptionPlanDto, "planId">) => void;
}) {
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [duration, setDuration] = useState("30");
  const [features, setFeatures] = useState<string[]>([]);
  const [maxEmployees, setMaxEmployees] = useState("5");
  const [maxBranches, setMaxBranches] = useState("1");
  const [draft, setDraft] = useState("");

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!name.trim() || !price.trim()) {
      toast.error("Name and price are required.");
      return;
    }
    onCreate({
      planName: name.trim(),
      price: Number(price),
      durationDays: Number(duration) || 30,
      features: JSON.stringify(features.filter((f) => f.trim())),
      maxEmployees: Number(maxEmployees) || 5,
      maxBranches: Number(maxBranches) || 1,
      isArchived: false,
    });
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create New Plan</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="cname">Name</Label>
              <Input id="cname" value={name} onChange={(e) => setName(e.target.value)} className="mt-1.5" required />
            </div>
            <div>
              <Label htmlFor="cprice">Price ($)</Label>
              <Input id="cprice" type="number" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} className="mt-1.5" required />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="cdur">Duration (days)</Label>
              <Input id="cdur" type="number" value={duration} onChange={(e) => setDuration(e.target.value)} className="mt-1.5" />
            </div>
            <div>
              <Label htmlFor="cemp">Max Employees</Label>
              <Input id="cemp" type="number" value={maxEmployees} onChange={(e) => setMaxEmployees(e.target.value)} className="mt-1.5" />
            </div>
          </div>
          <div>
            <Label htmlFor="cbr">Max Branches</Label>
            <Input id="cbr" type="number" value={maxBranches} onChange={(e) => setMaxBranches(e.target.value)} className="mt-1.5" />
          </div>
          <div>
            <Label>Features</Label>
            <div className="mt-1.5 space-y-2">
              {features.map((f, i) => (
                <div key={i} className="flex items-center gap-2">
                  <Input
                    value={f}
                    onChange={(e) =>
                      setFeatures(features.map((x, j) => (j === i ? e.target.value : x)))
                    }
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => setFeatures(features.filter((_, j) => j !== i))}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ))}
              <div className="flex items-center gap-2">
                <Input
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Add a feature..."
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      if (draft.trim()) {
                        setFeatures([...features, draft.trim()]);
                        setDraft("");
                      }
                    }
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => {
                    if (draft.trim()) {
                      setFeatures([...features, draft.trim()]);
                      setDraft("");
                    }
                  }}
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit">Create Plan</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}