import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Plus, Ban, CheckCircle, Eye } from "lucide-react";
import { toast } from "sonner";
import { ProtectedShell } from "@/components/protected-shell";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useApi, api } from "@/lib/api";
import { useSession } from "@/lib/auth-store";
import type { UserDto, BranchDto, SubscriptionDto, SubscriptionPlanDto } from "@/lib/api-types";

export const Route = createFileRoute("/admin/accountant")({
  head: () => ({ meta: [{ title: "Accountant Account — Brewlytics" }] }),
  component: () => (
    <ProtectedShell>
      <AccountantAccountPage />
    </ProtectedShell>
  ),
});

function AccountantAccountPage() {
  const { user } = useSession();
  const accountants = useApi<UserDto[]>("/users");
  const branches = useApi<BranchDto[]>("/branches");
  const subscriptions = useApi<SubscriptionDto[]>("/subscriptions");
  const plans = useApi<SubscriptionPlanDto[]>("/subscriptionplans");

  const [creating, setCreating] = useState(false);
  const [deactivating, setDeactivating] = useState<UserDto | null>(null);
  const [viewing, setViewing] = useState<UserDto | null>(null);

  const activeSub = subscriptions.data?.find(
    (s) => s.cafeId === user?.cafeId && s.status === "Active"
  );
  const plan = plans.data?.find((p) => p.planId === activeSub?.planId);

  // Only Professional and Enterprise plans can have accountants
  const canHaveAccountant = plan?.planName === "Professional" || plan?.planName === "Enterprise";

  const accountantList = (accountants.data ?? []).filter(
    (m) => m.cafeId === user?.cafeId && m.role === "Accountant"
  );

  const currentCount = accountantList.length;
  const maxAccountants = 1; // Only one accountant allowed
  const canAddMore = currentCount < maxAccountants && canHaveAccountant;

  function refreshAccountants() {
    accountants.refresh();
  }

  async function handleDeactivate(reason: string) {
    if (!deactivating) return;
    try {
      await api.put(`/users/${deactivating.userId}/deactivate`, {
        reason: reason.trim(),
        deactivatedAt: new Date().toISOString()
      });
      toast.success(`${deactivating.name} deactivated.`);
      setDeactivating(null);
      refreshAccountants();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to deactivate.");
    }
  }

  async function handleActivate(userId: number, name: string) {
    try {
      await api.put(`/users/${userId}/activate`, {});
      toast.success(`${name} activated.`);
      refreshAccountants();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to activate.");
    }
  }

  // If plan doesn't support accountant, show upgrade message
  if (!canHaveAccountant) {
    return (
      <>
        <PageHeader
          title="Accountant Account"
          subtitle="Manage your cafe's accountant account"
        />
        <Panel title="Upgrade Required">
          <p className="text-sm text-muted-foreground">
            Accountant accounts are only available on Professional and Enterprise plans.
          </p>
          <Button asChild className="mt-4">
            <a href="/subscription/status">Upgrade Your Plan</a>
          </Button>
        </Panel>
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Accountant Account"
        subtitle="Manage your cafe's accountant account"
      />

      <div className="mb-4 flex items-center justify-between">
        <div className="text-sm text-muted-foreground">
          {currentCount} / {maxAccountants} accountant
        </div>
        {canAddMore ? (
          <Button onClick={() => setCreating(true)}>
            <Plus className="mr-1.5 h-4 w-4" /> Add Accountant
          </Button>
        ) : currentCount >= maxAccountants ? (
          <div className="text-sm text-muted-foreground">
            Maximum accountant limit reached (1)
          </div>
        ) : null}
      </div>

      {accountants.loading && (
        <Panel title="Loading">
          <p className="text-sm text-muted-foreground">Loading accountant...</p>
        </Panel>
      )}

      {!accountants.loading && accountantList.length === 0 && (
        <Panel title="No Accountant">
          <p className="text-sm text-muted-foreground">No accountant account yet.</p>
        </Panel>
      )}

      {!accountants.loading && accountantList.length > 0 && (
        <Panel title="Accountant">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="pb-3 text-left font-medium">First Name</th>
                  <th className="pb-3 text-left font-medium">Last Name</th>
                  <th className="pb-3 text-left font-medium">Address</th>
                  <th className="pb-3 text-left font-medium">Phone Number</th>
                  <th className="pb-3 text-left font-medium">Status</th>
                  <th className="pb-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {accountantList.map((acc) => {
                  return (
                    <tr key={acc.userId} className="border-b last:border-0">
                      <td className="py-3">{acc.firstName || "—"}</td>
                      <td className="py-3">{acc.lastName || "—"}</td>
                      <td className="py-3 text-muted-foreground">{acc.address || "—"}</td>
                      <td className="py-3">{acc.phone || "—"}</td>
                      <td className="py-3">
                        {acc.isActive ? (
                          <span className="text-success">Active</span>
                        ) : (
                          <span className="text-muted-foreground">Inactive</span>
                        )}
                      </td>
                      <td className="py-3 text-right">
                        {acc.isActive ? (
                          <div className="flex justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setViewing(acc)}
                            >
                              <Eye className="mr-1.5 h-3.5 w-3.5" /> View
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setDeactivating(acc)}
                            >
                              <Ban className="mr-1.5 h-3.5 w-3.5" /> Deactivate
                            </Button>
                          </div>
                        ) : (
                          <div className="flex justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setViewing(acc)}
                            >
                              <Eye className="mr-1.5 h-3.5 w-3.5" /> View
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleActivate(acc.userId, acc.name)}
                            >
                              <CheckCircle className="mr-1.5 h-3.5 w-3.5" /> Activate
                            </Button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Panel>
      )}

      {creating && (
        <AccountantCreator
          onClose={() => setCreating(false)}
          onCreate={refreshAccountants}
          cafeId={user?.cafeId ?? 0}
        />
      )}

      {deactivating && (
        <DeactivationDialog
          user={deactivating}
          onClose={() => setDeactivating(null)}
          onConfirm={handleDeactivate}
        />
      )}

      {viewing && (
        <ViewAccountantDialog
          user={viewing}
          onClose={() => setViewing(null)}
        />
      )}
    </>
  );
}

function DeactivationDialog({
  user,
  onClose,
  onConfirm,
}: {
  user: UserDto;
  onClose: () => void;
  onConfirm: (reason: string) => void;
}) {
  const [reason, setReason] = useState("");

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Deactivate {user.name}?</DialogTitle>
        </DialogHeader>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!reason.trim()) {
              toast.error("Please provide a reason for deactivation.");
              return;
            }
            onConfirm(reason);
          }}
          className="space-y-4"
        >
          <div>
            <Label htmlFor="reason">Reason for Deactivation</Label>
            <Input
              id="reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g., Resigned, Terminated, On leave"
              className="mt-1.5"
              required
            />
            <p className="mt-1.5 text-xs text-muted-foreground">
              This will keep the accountant's record for historical purposes.
            </p>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" variant="destructive">
              Deactivate
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ViewAccountantDialog({
  user,
  onClose,
}: {
  user: UserDto;
  onClose: () => void;
}) {
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Accountant Details</DialogTitle>
        </DialogHeader>
        <div className="space-y-6">
          {/* Personal Information */}
          <div>
            <h3 className="text-sm font-semibold mb-3 text-primary">Personal Information</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-muted-foreground">First Name</Label>
                <p className="mt-1 font-medium">{user.firstName || "—"}</p>
              </div>
              <div>
                <Label className="text-muted-foreground">Last Name</Label>
                <p className="mt-1 font-medium">{user.lastName || "—"}</p>
              </div>
              <div>
                <Label className="text-muted-foreground">Age</Label>
                <p className="mt-1 font-medium">{user.age || "—"}</p>
              </div>
              <div>
                <Label className="text-muted-foreground">Sex</Label>
                <p className="mt-1 font-medium">{user.sex || "—"}</p>
              </div>
            </div>
            <div className="mt-4">
              <Label className="text-muted-foreground">Address</Label>
              <p className="mt-1 font-medium">{user.address || "—"}</p>
            </div>
          </div>

          {/* Contact Information */}
          <div className="border-t pt-4">
            <h3 className="text-sm font-semibold mb-3 text-primary">Contact Information</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-muted-foreground">Phone Number</Label>
                <p className="mt-1 font-medium">{user.phone || "—"}</p>
              </div>
              <div>
                <Label className="text-muted-foreground">Email Address</Label>
                <p className="mt-1 font-medium">{user.email || "—"}</p>
              </div>
            </div>
          </div>

          {/* Account Information */}
          <div className="border-t pt-4">
            <h3 className="text-sm font-semibold mb-3 text-primary">Account Information</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-muted-foreground">Username</Label>
                <p className="mt-1 font-medium">{user.username}</p>
              </div>
              <div>
                <Label className="text-muted-foreground">Role</Label>
                <p className="mt-1 font-medium">Accountant</p>
              </div>
              <div>
                <Label className="text-muted-foreground">Status</Label>
                <p className="mt-1 font-medium">
                  {user.isActive ? (
                    <span className="text-success">Active</span>
                  ) : (
                    <span className="text-muted-foreground">Inactive</span>
                  )}
                </p>
              </div>
            </div>
          </div>

          {/* Employment Dates */}
          <div className="border-t pt-4">
            <h3 className="text-sm font-semibold mb-3 text-primary">Employment Information</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-muted-foreground">Date Created</Label>
                <p className="mt-1 font-medium">
                  {new Date(user.createdAt).toLocaleDateString()}
                </p>
              </div>
              {user.deactivatedAt && (
                <div>
                  <Label className="text-muted-foreground">Date Deactivated</Label>
                  <p className="mt-1 font-medium">
                    {new Date(user.deactivatedAt).toLocaleDateString()}
                  </p>
                </div>
              )}
              {user.deactivationReason && (
                <div className="col-span-2">
                  <Label className="text-muted-foreground">Deactivation Reason</Label>
                  <p className="mt-1 font-medium">{user.deactivationReason}</p>
                </div>
              )}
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

function AccountantCreator({
  onClose,
  onCreate,
  cafeId,
}: {
  onClose: () => void;
  onCreate: () => void;
  cafeId: number;
}) {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [age, setAge] = useState("");
  const [sex, setSex] = useState<"Male" | "Female" | "">("");
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  function handlePhoneChange(value: string) {
    // Only allow numbers and limit to 11 digits
    const cleaned = value.replace(/\D/g, '');
    if (cleaned.length <= 11) {
      setPhone(cleaned);
    }
  }

  function handleAgeChange(value: string) {
    // Only allow numbers and limit to 2 digits
    const cleaned = value.replace(/\D/g, '');
    if (cleaned.length <= 2) {
      setAge(cleaned);
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    
    // Validation
    if (!sex) {
      toast.error("Please select sex.");
      return;
    }
    if (phone.length !== 11) {
      toast.error("Phone number must be exactly 11 digits.");
      return;
    }
    if (!age || parseInt(age) < 18 || parseInt(age) > 99) {
      toast.error("Age must be between 18 and 99.");
      return;
    }

    const fullName = `${firstName.trim()} ${lastName.trim()}`;

    try {
      await api.post("/users", {
        cafeId,
        branchId: null,
        name: fullName,
        username: username.trim(),
        password,
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        age: parseInt(age),
        sex: sex,
        address: address.trim(),
        email: email.trim(),
        phone: phone.trim(),
        role: "Accountant",
      });
      toast.success(`${fullName} created.`);
      onCreate();
      onClose();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to create accountant.");
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add Accountant</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          {/* Personal Information */}
          <div>
            <h3 className="text-sm font-semibold mb-3">Personal Information</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="firstName">First Name *</Label>
                <Input
                  id="firstName"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className="mt-1.5"
                  placeholder="Juan"
                  required
                />
              </div>
              <div>
                <Label htmlFor="lastName">Last Name *</Label>
                <Input
                  id="lastName"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className="mt-1.5"
                  placeholder="Dela Cruz"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 mt-4">
              <div>
                <Label htmlFor="age">Age *</Label>
                <Input
                  id="age"
                  type="text"
                  inputMode="numeric"
                  value={age}
                  onChange={(e) => handleAgeChange(e.target.value)}
                  className="mt-1.5"
                  placeholder="25"
                  maxLength={2}
                  required
                />
                <p className="text-xs text-muted-foreground mt-1">Must be 18 or older</p>
              </div>
              <div>
                <Label htmlFor="sex">Sex *</Label>
                <Select value={sex} onValueChange={(v) => setSex(v as "Male" | "Female")} required>
                  <SelectTrigger className="mt-1.5">
                    <SelectValue placeholder="Select sex" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Male">Male</SelectItem>
                    <SelectItem value="Female">Female</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="mt-4">
              <Label htmlFor="address">Address *</Label>
              <Input
                id="address"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="mt-1.5"
                placeholder="123 Main St, Barangay, City, Province"
                required
              />
            </div>
          </div>

          {/* Contact Information */}
          <div className="border-t pt-4">
            <h3 className="text-sm font-semibold mb-3">Contact Information</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="phone">Phone Number *</Label>
                <Input
                  id="phone"
                  type="text"
                  inputMode="numeric"
                  value={phone}
                  onChange={(e) => handlePhoneChange(e.target.value)}
                  className="mt-1.5"
                  placeholder="09123456789"
                  maxLength={11}
                  required
                />
                <p className="text-xs text-muted-foreground mt-1">
                  {phone.length}/11 digits
                </p>
              </div>
              <div>
                <Label htmlFor="email">Email Address *</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1.5"
                  placeholder="juan.delacruz@email.com"
                  required
                />
              </div>
            </div>
          </div>

          {/* Account Credentials */}
          <div className="border-t pt-4">
            <h3 className="text-sm font-semibold mb-3">Account Credentials</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="username">Username *</Label>
                <Input
                  id="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="mt-1.5"
                  placeholder="juan.delacruz"
                  required
                />
              </div>
              <div>
                <Label htmlFor="password">Password *</Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-1.5"
                  placeholder="••••••••"
                  minLength={6}
                  required
                />
                <p className="text-xs text-muted-foreground mt-1">Minimum 6 characters</p>
              </div>
            </div>
          </div>

          <DialogFooter className="border-t pt-4">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit">Create Accountant</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
