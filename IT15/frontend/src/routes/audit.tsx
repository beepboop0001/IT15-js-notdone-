import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Shield, Filter, Download, Calendar, Activity } from "lucide-react";
import { ProtectedShell } from "@/components/protected-shell";
import { PageHeader, Panel, KpiCard } from "@/components/ui-kit";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useApi } from "@/lib/api";
import { useSession } from "@/lib/auth-store";

export const Route = createFileRoute("/audit")({
  head: () => ({ meta: [{ title: "My Audit Log — Brewlytics" }] }),
  component: () => (
    <ProtectedShell>
      <AuditLogPage />
    </ProtectedShell>
  ),
});

interface AuditLog {
  auditId: number;
  userId: number;
  action: string;
  tableAffected: string;
  recordId: number;
  description: string;
  ipAddress: string;
  createdAt: string;
}

interface AuditStats {
  totalLogs: number;
  authenticationLogs: number;
  systemChangeLogs: number;
  loginAttempts: number;
  successfulLogins: number;
  failedLogins: number;
  lastLogin: string | null;
  recentActions: Array<{
    action: string;
    description: string;
    createdAt: string;
  }>;
}

function AuditLogPage() {
  const { user } = useSession();
  const [actionFilter, setActionFilter] = useState<string>("");
  const [tableFilter, setTableFilter] = useState<string>("");
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");

  // Build query string
  const queryParams = new URLSearchParams();
  if (actionFilter) queryParams.append("action", actionFilter);
  if (tableFilter) queryParams.append("tableAffected", tableFilter);
  if (startDate) queryParams.append("startDate", new Date(startDate).toISOString());
  if (endDate) queryParams.append("endDate", new Date(endDate).toISOString());
  queryParams.append("take", "100");

  const queryString = queryParams.toString();
  const { data: logs, loading, error, refresh } = useApi<AuditLog[]>(
    `/auditlogs${queryString ? `?${queryString}` : ""}`
  );
  const { data: stats } = useApi<AuditStats>("/auditlogs/stats");

  const handleClearFilters = () => {
    setActionFilter("");
    setTableFilter("");
    setStartDate("");
    setEndDate("");
  };

  const handleExport = () => {
    if (!logs) return;
    
    const csv = [
      ["Date/Time", "Action", "Category", "Description", "IP Address"].join(","),
      ...logs.map((log) =>
        [
          new Date(log.createdAt).toLocaleString(),
          log.action,
          log.tableAffected,
          `"${log.description.replace(/"/g, '""')}"`,
          log.ipAddress,
        ].join(",")
      ),
    ].join("\n");

    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `audit-log-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <PageHeader
        title="My Audit Log"
        subtitle="View your account activity and system changes"
        icon={Shield}
      />

      {/* Statistics */}
      {stats && (
        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <KpiCard
            label="Total Activities"
            value={String(stats.totalLogs)}
            icon={Activity}
            accent="primary"
          />
          <KpiCard
            label="Authentication Events"
            value={String(stats.authenticationLogs)}
            icon={Shield}
            accent="warning"
          />
          <KpiCard
            label="Successful Logins"
            value={String(stats.successfulLogins)}
            delta={stats.failedLogins > 0 ? `${stats.failedLogins} failed` : undefined}
            icon={Calendar}
            accent="success"
          />
          <KpiCard
            label="System Changes"
            value={String(stats.systemChangeLogs)}
            icon={Activity}
            accent="gold"
          />
        </div>
      )}

      {/* Last Login */}
      {stats?.lastLogin && (
        <div className="mb-6 rounded-lg border bg-card p-4">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Calendar className="h-4 w-4" />
            <span>
              Last successful login:{" "}
              <strong className="text-foreground">
                {new Date(stats.lastLogin).toLocaleString()}
              </strong>
            </span>
          </div>
        </div>
      )}

      {/* Filters */}
      <Panel title="Filters">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <Label htmlFor="action">Action</Label>
            <Select value={actionFilter || "all"} onValueChange={(v) => setActionFilter(v === "all" ? "" : v)}>
              <SelectTrigger className="mt-1.5">
                <SelectValue placeholder="All actions" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All actions</SelectItem>
                <SelectItem value="Login Success">Login Success</SelectItem>
                <SelectItem value="Login Failed">Login Failed</SelectItem>
                <SelectItem value="Logout">Logout</SelectItem>
                <SelectItem value="Password Reset">Password Reset</SelectItem>
                <SelectItem value="Account Locked">Account Locked</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="table">Category</Label>
            <Select value={tableFilter || "all"} onValueChange={(v) => setTableFilter(v === "all" ? "" : v)}>
              <SelectTrigger className="mt-1.5">
                <SelectValue placeholder="All categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All categories</SelectItem>
                <SelectItem value="Authentication">Authentication</SelectItem>
                <SelectItem value="Products">Products</SelectItem>
                <SelectItem value="Orders">Orders</SelectItem>
                <SelectItem value="Inventory">Inventory</SelectItem>
                <SelectItem value="Users">Users</SelectItem>
              </SelectContent>
            </Select>
          </div>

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

        <div className="mt-4 flex gap-2">
          <Button onClick={refresh} variant="outline" size="sm">
            <Filter className="mr-1.5 h-4 w-4" />
            Apply Filters
          </Button>
          <Button onClick={handleClearFilters} variant="ghost" size="sm">
            Clear Filters
          </Button>
          <Button onClick={handleExport} variant="outline" size="sm" className="ml-auto">
            <Download className="mr-1.5 h-4 w-4" />
            Export CSV
          </Button>
        </div>
      </Panel>

      {/* Audit Log Table */}
      <Panel title="Activity Log">
        {error && (
          <div className="py-6 text-center text-sm text-destructive">
            Failed to load audit logs.
          </div>
        )}

        {loading && (
          <div className="py-6 text-center text-sm text-muted-foreground">
            Loading audit logs...
          </div>
        )}

        {!loading && !error && logs && logs.length === 0 && (
          <div className="py-6 text-center text-sm text-muted-foreground">
            No audit logs found.
          </div>
        )}

        {!loading && !error && logs && logs.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="pb-3 text-left font-medium">Date/Time</th>
                  <th className="pb-3 text-left font-medium">Action</th>
                  <th className="pb-3 text-left font-medium">Category</th>
                  <th className="pb-3 text-left font-medium">Description</th>
                  <th className="pb-3 text-left font-medium">IP Address</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log.auditId} className="border-b last:border-0">
                    <td className="py-3 text-muted-foreground">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                    <td className="py-3">
                      <span
                        className={`inline-flex rounded-full px-2 py-1 text-xs font-medium ${
                          log.action.includes("Success")
                            ? "bg-success/10 text-success"
                            : log.action.includes("Failed") || log.action.includes("Locked")
                            ? "bg-destructive/10 text-destructive"
                            : "bg-primary/10 text-primary"
                        }`}
                      >
                        {log.action}
                      </span>
                    </td>
                    <td className="py-3 text-muted-foreground">{log.tableAffected}</td>
                    <td className="py-3">{log.description}</td>
                    <td className="py-3 font-mono text-xs text-muted-foreground">
                      {log.ipAddress}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      {/* Recent Activity Summary */}
      {stats?.recentActions && stats.recentActions.length > 0 && (
        <Panel title="Recent Activity Summary">
          <div className="space-y-3">
            {stats.recentActions.map((action, index) => (
              <div
                key={index}
                className="flex items-start gap-3 rounded-lg border bg-card p-3"
              >
                <div className="flex-1">
                  <div className="font-medium">{action.action}</div>
                  <div className="text-sm text-muted-foreground">{action.description}</div>
                </div>
                <div className="text-xs text-muted-foreground">
                  {new Date(action.createdAt).toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        </Panel>
      )}
    </>
  );
}
