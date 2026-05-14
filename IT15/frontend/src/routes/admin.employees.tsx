import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Plus, Pencil, Ban, CheckCircle, Eye, KeyRound } from "lucide-react";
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

export const Route = createFileRoute("/admin/employees")({
  head: () => ({ meta: [{ title: "Employee Accounts — Brewlytics" }] }),
  component: () => (
    <ProtectedShell>
      <EmployeeAccountsPage />
    </ProtectedShell>
  ),
});

function EmployeeAccountsPage() {
  const { user } = useSession();
  const employees = useApi<UserDto[]>("/users");
  const branches = useApi<BranchDto[]>("/branches");
  const subscriptions = useApi<SubscriptionDto[]>("/subscriptions");
  const plans = useApi<SubscriptionPlanDto[]>("/subscriptionplans");

  const [creating, setCreating] = useState(false);
  const [deactivating, setDeactivating] = useState<UserDto | null>(null);
  const [reassigning, setReassigning] = useState<UserDto | null>(null);
  const [viewing, setViewing] = useState<UserDto | null>(null);
  const [resettingPassword, setResettingPassword] = useState<UserDto | null>(null);

  const activeSub = subscriptions.data?.find(
    (s) => s.cafeId === user?.cafeId && s.status === "Active"
  );
  const plan = plans.data?.find((p) => p.planId === activeSub?.planId);

  const employeeList = (employees.data ?? []).filter(
    (e) => e.cafeId === user?.cafeId && (e.role === "Cashier" || e.role === "Manager")
  );

  const currentCount = employeeList.length;
  const maxEmployees = plan?.maxEmployees ?? 5;
  const canAddMore = currentCount < maxEmployees;

  function refreshEmployees() {
    employees.refresh();
    branches.refresh();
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
      refreshEmployees();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to deactivate.");
    }
  }

  async function handleActivate(userId: number, name: string) {
    try {
      await api.put(`/users/${userId}/activate`, {});
      toast.success(`${name} activated.`);
      refreshEmployees();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to activate.");
    }
  }

  async function handleReassign(newBranchId: number) {
    if (!reassigning) return;
    try {
      await api.put(`/users/${reassigning.userId}`, {
        cafeId: reassigning.cafeId,
        branchId: newBranchId,
        name: reassigning.name,
        role: reassigning.role,
        username: reassigning.username,
        password: "", // Empty means don't change password
        email: reassigning.email,
        phone: reassigning.phone
      });
      toast.success(`${reassigning.name} reassigned to new branch.`);
      setReassigning(null);
      refreshEmployees();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to reassign.");
    }
  }

  async function handleResetPassword(newPassword: string) {
    if (!resettingPassword) return;
    try {
      await api.post("/auth/reset-employee-password", {
        userId: resettingPassword.userId,
        newPassword
      });
      toast.success(`Password reset for ${resettingPassword.name}.`);
      setResettingPassword(null);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to reset password.");
    }
  }

  return (
    <>
      <PageHeader
        title="Employee Accounts"
        subtitle="Manage cashier and manager accounts for your cafe"
      />

      <div className="mb-4 flex items-center justify-between">
        <div className="text-sm text-muted-foreground">
          {currentCount} / {maxEmployees === 999 ? "Unlimited" : maxEmployees} employees
        </div>
        {canAddMore ? (
          <Button onClick={() => setCreating(true)}>
            <Plus className="mr-1.5 h-4 w-4" /> Add Employee
          </Button>
        ) : (
          <div className="text-sm text-destructive">
            Employee limit reached. <a href="/subscription/status" className="underline">Upgrade plan</a>
          </div>
        )}
      </div>

      {employees.loading && (
        <Panel title="Loading">
          <p className="text-sm text-muted-foreground">Loading employees...</p>
        </Panel>
      )}

      {!employees.loading && employeeList.length === 0 && (
        <Panel title="No Employees">
          <p className="text-sm text-muted-foreground">No employee accounts yet.</p>
        </Panel>
      )}

      {!employees.loading && employeeList.length > 0 && (
        <Panel title="Employee List">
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
                {employeeList.map((emp) => {
                  return (
                    <tr key={emp.userId} className="border-b last:border-0">
                      <td className="py-3">{emp.firstName || "—"}</td>
                      <td className="py-3">{emp.lastName || "—"}</td>
                      <td className="py-3 text-muted-foreground">{emp.address || "—"}</td>
                      <td className="py-3">{emp.phone || "—"}</td>
                      <td className="py-3">
                        {emp.isActive ? (
                          <span className="text-success">Active</span>
                        ) : (
                          <span className="text-muted-foreground">Inactive</span>
                        )}
                      </td>
                      <td className="py-3 text-right">
                        {emp.isActive ? (
                          <div className="flex justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setViewing(emp)}
                            >
                              <Eye className="mr-1.5 h-3.5 w-3.5" /> View
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setResettingPassword(emp)}
                            >
                              <KeyRound className="mr-1.5 h-3.5 w-3.5" /> Reset Password
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setReassigning(emp)}
                            >
                              Reassign
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setDeactivating(emp)}
                            >
                              <Ban className="mr-1.5 h-3.5 w-3.5" /> Deactivate
                            </Button>
                          </div>
                        ) : (
                          <div className="flex justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setViewing(emp)}
                            >
                              <Eye className="mr-1.5 h-3.5 w-3.5" /> View
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleActivate(emp.userId, emp.name)}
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
        <EmployeeCreator
          onClose={() => setCreating(false)}
          onCreate={refreshEmployees}
          branches={branches.data ?? []}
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

      {reassigning && (
        <ReassignDialog
          user={reassigning}
          branches={branches.data ?? []}
          onClose={() => setReassigning(null)}
          onConfirm={handleReassign}
        />
      )}

      {viewing && (
        <ViewEmployeeDialog
          user={viewing}
          branches={branches.data ?? []}
          onClose={() => setViewing(null)}
        />
      )}

      {resettingPassword && (
        <ResetPasswordDialog
          user={resettingPassword}
          onClose={() => setResettingPassword(null)}
          onConfirm={handleResetPassword}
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
              This will keep the employee's record for historical purposes.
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

function ReassignDialog({
  user,
  branches,
  onClose,
  onConfirm,
}: {
  user: UserDto;
  branches: BranchDto[];
  onClose: () => void;
  onConfirm: (newBranchId: number) => void;
}) {
  const [newBranchId, setNewBranchId] = useState<number | null>(null);
  const currentBranch = branches.find((b) => b.branchId === user.branchId);

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Reassign {user.name}</DialogTitle>
        </DialogHeader>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newBranchId) {
              toast.error("Please select a branch.");
              return;
            }
            onConfirm(newBranchId);
          }}
          className="space-y-4"
        >
          <div>
            <Label>Current Branch</Label>
            <p className="mt-1.5 text-sm font-medium">{currentBranch?.name ?? "—"}</p>
          </div>
          <div>
            <Label htmlFor="new-branch">New Branch</Label>
            <Select onValueChange={(v) => setNewBranchId(Number(v))} required>
              <SelectTrigger className="mt-1.5">
                <SelectValue placeholder="Select new branch" />
              </SelectTrigger>
              <SelectContent>
                {branches
                  .filter((b) => b.branchId !== user.branchId)
                  .map((b) => (
                    <SelectItem key={b.branchId} value={String(b.branchId)}>
                      {b.name}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit">Reassign</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ViewEmployeeDialog({
  user,
  branches,
  onClose,
}: {
  user: UserDto;
  branches: BranchDto[];
  onClose: () => void;
}) {
  const branch = branches.find((b) => b.branchId === user.branchId);

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Employee Details</DialogTitle>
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
                <p className="mt-1 font-medium">
                  <span className={user.role === "Manager" ? "text-primary" : ""}>
                    {user.role}
                  </span>
                </p>
              </div>
              <div>
                <Label className="text-muted-foreground">Branch</Label>
                <p className="mt-1 font-medium">{branch?.name || "—"}</p>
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

function ResetPasswordDialog({
  user,
  onClose,
  onConfirm,
}: {
  user: UserDto;
  onClose: () => void;
  onConfirm: (newPassword: string) => void;
}) {
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Reset Password for {user.name}</DialogTitle>
        </DialogHeader>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (newPassword !== confirmPassword) {
              toast.error("Passwords do not match.");
              return;
            }
            if (newPassword.length < 6) {
              toast.error("Password must be at least 6 characters long.");
              return;
            }
            onConfirm(newPassword);
          }}
          className="space-y-4"
        >
          <div>
            <Label htmlFor="newPassword">New Password</Label>
            <Input
              id="newPassword"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="mt-1.5"
              placeholder="••••••••"
              minLength={6}
              required
            />
            <p className="mt-1.5 text-xs text-muted-foreground">
              Minimum 6 characters
            </p>
          </div>
          <div>
            <Label htmlFor="confirmPassword">Confirm Password</Label>
            <Input
              id="confirmPassword"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="mt-1.5"
              placeholder="••••••••"
              required
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit">Reset Password</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function EmployeeCreator({
  onClose,
  onCreate,
  branches,
  cafeId,
}: {
  onClose: () => void;
  onCreate: () => void;
  branches: BranchDto[];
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
  const [role, setRole] = useState<"Cashier" | "Manager">("Cashier");
  const [branchId, setBranchId] = useState<number | null>(null);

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
    if (!branchId) {
      toast.error("Please select a branch.");
      return;
    }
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
        branchId,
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
        role,
      });
      toast.success(`${fullName} created as ${role}.`);
      onCreate();
      onClose();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to create employee.");
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add Employee Account</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          {/* Role Selection */}
          <div>
            <Label htmlFor="role">Role *</Label>
            <Select value={role} onValueChange={(v) => setRole(v as "Cashier" | "Manager")}>
              <SelectTrigger className="mt-1.5">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Cashier">Cashier</SelectItem>
                <SelectItem value="Manager">Manager</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Personal Information */}
          <div className="border-t pt-4">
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

          {/* Branch Assignment */}
          <div className="border-t pt-4">
            <h3 className="text-sm font-semibold mb-3">Branch Assignment</h3>
            <div>
              <Label htmlFor="branch">Assign to Branch *</Label>
              <Select onValueChange={(v) => setBranchId(Number(v))} required>
                <SelectTrigger className="mt-1.5">
                  <SelectValue placeholder="Select branch" />
                </SelectTrigger>
                <SelectContent>
                  {branches.map((b) => (
                    <SelectItem key={b.branchId} value={String(b.branchId)}>
                      {b.name} - {b.location}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter className="border-t pt-4">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit">Create Employee Account</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
