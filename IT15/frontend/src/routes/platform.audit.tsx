import { createFileRoute } from "@tanstack/react-router";
import { ShieldAlert } from "lucide-react";
import { PlatformShell } from "@/components/platform-shell";
import { PageHeader, Panel } from "@/components/ui-kit";
import { useApi } from "@/lib/api";
import type { AuditLogDto } from "@/lib/api-types";

export const Route = createFileRoute("/platform/audit")({
  head: () => ({ meta: [{ title: "Audit Log — Brewlytics Platform" }] }),
  component: () => (
    <PlatformShell>
      <AuditPage />
    </PlatformShell>
  ),
});

function AuditPage() {
  const { data, loading, error } = useApi<AuditLogDto[]>("/auditlogs");
  const entries = data ?? [];

  return (
    <>
      <PageHeader
        title="Platform Audit Log"
        subtitle="Every administrative action across the network."
      />
      <Panel title={`${entries.length} entries`}>
        {error && <p className="py-6 text-sm text-destructive">Failed to load audit log.</p>}
        {loading && <p className="py-6 text-sm text-muted-foreground">Loading…</p>}
        {!loading && !error && entries.length === 0 && (
          <div className="py-12 text-center">
            <ShieldAlert className="mx-auto h-8 w-8 text-muted-foreground" />
            <p className="mt-3 text-sm text-muted-foreground">
              No platform activity recorded yet.
            </p>
          </div>
        )}
        {entries.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="py-2 pr-3 font-medium">Time</th>
                  <th className="py-2 pr-3 font-medium">Actor</th>
                  <th className="py-2 pr-3 font-medium">Action</th>
                  <th className="py-2 pr-3 font-medium">Target</th>
                  <th className="py-2 pr-3 font-medium">IP</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((e) => (
                  <tr key={e.auditId} className="border-b last:border-0">
                    <td className="py-2.5 pr-3 text-muted-foreground">
                      {new Date(e.createdAt).toLocaleString()}
                    </td>
                    <td className="py-2.5 pr-3 font-medium">User #{e.userId}</td>
                    <td className="py-2.5 pr-3">{e.action}</td>
                    <td className="py-2.5 pr-3">
                      {e.tableAffected} #{e.recordId}
                      {e.description && (
                        <div className="text-xs text-muted-foreground">{e.description}</div>
                      )}
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-xs text-muted-foreground">
                      {e.ipAddress}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </>
  );
}
