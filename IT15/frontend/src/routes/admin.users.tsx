import { createFileRoute } from "@tanstack/react-router";
import { Pencil, Ban } from "lucide-react";
import { ProtectedShell } from "@/components/protected-shell";
import { PageHeader, Panel, StatusPill } from "@/components/ui-kit";
import { Button } from "@/components/ui/button";
import { useApi, api } from "@/lib/api";
import { toast } from "sonner";
import type { UserDto } from "@/lib/api-types";

export const Route = createFileRoute("/admin/users")({
  head: () => ({ meta: [{ title: "User Management — Brewlytics" }] }),
  component: UsersPage,
});

function UsersPage() {
  const { data, loading, error, refresh } = useApi<UserDto[]>("/users");
  const users = data ?? [];

  async function handleDisable(u: UserDto) {
    if (!confirm(`Remove "${u.name}"?`)) return;
    try {
      await api.delete(`/users/${u.userId}`);
      toast.success("User removed.");
      refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to remove user.");
    }
  }

  return (
    <ProtectedShell>
      <PageHeader
        title="User Management"
        subtitle="Manage staff accounts and roles."
        actions={<Button>+ Add User</Button>}
      />
      <Panel title="Users">
        {error && <p className="py-6 text-sm text-destructive">Failed to load users.</p>}
        {loading && <p className="py-6 text-sm text-muted-foreground">Loading…</p>}
        {!loading && !error && users.length === 0 && (
          <p className="py-6 text-sm text-muted-foreground">No users yet.</p>
        )}
        {users.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-xs uppercase text-muted-foreground">
                <tr className="border-b">
                  <th className="py-2 text-left font-medium">User ID</th>
                  <th className="py-2 text-left font-medium">Name</th>
                  <th className="py-2 text-left font-medium">Username</th>
                  <th className="py-2 text-left font-medium">Role</th>
                  <th className="py-2 text-left font-medium">Branch</th>
                  <th className="py-2 text-left font-medium">Status</th>
                  <th className="py-2 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.userId} className="border-b last:border-0">
                    <td className="py-3 font-medium">U-{u.userId}</td>
                    <td className="py-3">{u.name}</td>
                    <td className="py-3 text-muted-foreground">{u.username}</td>
                    <td className="py-3 capitalize">
                      <span className="rounded-full bg-gold/20 px-2 py-0.5 text-xs font-medium text-gold-foreground">
                        {u.role}
                      </span>
                    </td>
                    <td className="py-3 text-muted-foreground">
                      {u.branchId ? `#${u.branchId}` : "—"}
                    </td>
                    <td className="py-3">
                      <StatusPill status="Active" />
                    </td>
                    <td className="py-3 text-right">
                      <div className="inline-flex gap-1">
                        <Button variant="ghost" size="icon">
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-destructive"
                          onClick={() => handleDisable(u)}
                        >
                          <Ban className="h-4 w-4" />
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
    </ProtectedShell>
  );
}
