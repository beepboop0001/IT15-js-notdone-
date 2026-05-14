import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ProtectedShell } from "@/components/protected-shell";
import { PageHeader } from "@/components/ui-kit";
import { SalesForecastChart } from "@/components/sales-forecast-chart";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useApi } from "@/lib/api";
import type { BranchDto } from "@/lib/api-types";

export const Route = createFileRoute("/analytics/predictions")({
  head: () => ({ meta: [{ title: "AI Sales Forecast — Brewlytics" }] }),
  component: PredictionsPage,
});

function PredictionsPage() {
  const branches = useApi<BranchDto[]>("/branches");
  const [selectedBranch, setSelectedBranch] = useState<string>("");

  return (
    <ProtectedShell>
      <PageHeader
        title="AI Sales Forecast"
        subtitle="Linear regression-powered sales predictions using ML.NET"
      />

      {/* Branch Selector */}
      <div className="mt-6">
        <label className="mb-2 block text-sm font-medium">Filter by Branch (Optional)</label>
        <Select value={selectedBranch} onValueChange={setSelectedBranch}>
          <SelectTrigger className="w-full max-w-md">
            <SelectValue placeholder="All branches" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All branches</SelectItem>
            {(branches.data ?? []).map((branch) => (
              <SelectItem key={branch.branchId} value={branch.branchId.toString()}>
                {branch.branchName}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Sales Forecast Chart */}
      <div className="mt-6">
        <SalesForecastChart 
          branchId={selectedBranch && selectedBranch !== "all" ? parseInt(selectedBranch) : undefined} 
        />
      </div>
    </ProtectedShell>
  );
}
