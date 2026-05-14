import { createFileRoute } from "@tanstack/react-router";
import { Sun, Moon } from "lucide-react";
import { ProtectedShell } from "@/components/protected-shell";
import { PageHeader, Panel } from "@/components/ui-kit";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useTheme } from "@/lib/theme";
import { useSession } from "@/lib/auth-store";

export const Route = createFileRoute("/settings")({
  head: () => ({ meta: [{ title: "Settings — Brewlytics" }] }),
  component: SettingsPage,
});

function SettingsPage() {
  return (
    <ProtectedShell>
      <SettingsInner />
    </ProtectedShell>
  );
}

function SettingsInner() {
  const { mode, toggle } = useTheme();
  const { user } = useSession();
  return (
    <>
      <PageHeader title="Settings" subtitle="Preferences and account details." />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Panel title="Appearance">
          <div className="flex items-center justify-between">
            <div>
              <div className="font-medium">Theme</div>
              <div className="text-sm text-muted-foreground">
                Currently in {mode} mode.
              </div>
            </div>
            <Button onClick={toggle} variant="outline">
              {mode === "dark" ? <Sun className="mr-1.5 h-4 w-4" /> : <Moon className="mr-1.5 h-4 w-4" />}
              Toggle {mode === "dark" ? "light" : "dark"}
            </Button>
          </div>
        </Panel>

        <Panel title="Profile">
          <div className="space-y-3">
            <div>
              <Label>Name</Label>
              <Input className="mt-1.5" defaultValue={user?.name} />
            </div>
            <div>
              <Label>Email</Label>
              <Input className="mt-1.5" defaultValue={user?.email} />
            </div>
            <div>
              <Label>Branch</Label>
              <Input className="mt-1.5" defaultValue={user?.branchName} />
            </div>
            <Button>Save Changes</Button>
          </div>
        </Panel>
      </div>
    </>
  );
}
