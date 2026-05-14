import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Search, TrendingUp, TrendingDown } from "lucide-react";
import { ProtectedShell } from "@/components/protected-shell";
import { PageHeader, Panel } from "@/components/ui-kit";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { DateFilter } from "@/components/date-filter";
import { useApi } from "@/lib/api";
import { sortByDateDesc, filterByDateRange } from "@/lib/date-utils";
import type { FinancialTransactionDto } from "@/lib/api-types";

export const Route = createFileRoute("/finance/transactions")({
  head: () => ({ meta: [{ title: "Transactions — Brewlytics" }] }),
  component: TransactionsPage,
});

function TransactionsPage() {
  const { data, loading, error } = useApi<FinancialTransactionDto[]>("/financialtransactions");
  const [searchTerm, setSearchTerm] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  
  const transactions = data ?? [];
  
  // Sort by date (latest to oldest)
  const sortedTransactions = sortByDateDesc(transactions, "transactionDate");
  
  // Filter by date range
  const dateFilteredTransactions = filterByDateRange(
    sortedTransactions,
    "transactionDate",
    startDate,
    endDate
  );
  
  // Filter by search term
  const filteredTransactions = dateFilteredTransactions.filter(t =>
    t.branchName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    t.type.toLowerCase().includes(searchTerm.toLowerCase()) ||
    t.description.toLowerCase().includes(searchTerm.toLowerCase())
  );
  
  // Calculate totals
  const totalRevenue = transactions
    .filter(t => t.type.toLowerCase().includes("revenue") || t.type.toLowerCase().includes("sales") || t.type.toLowerCase().includes("income"))
    .reduce((sum, t) => sum + t.amount, 0);
  
  const totalOther = transactions
    .filter(t => !t.type.toLowerCase().includes("revenue") && !t.type.toLowerCase().includes("sales") && !t.type.toLowerCase().includes("income"))
    .reduce((sum, t) => sum + t.amount, 0);
  
  const grandTotal = transactions.reduce((sum, t) => sum + t.amount, 0);

  const tone = (type: string) => {
    const t = type.toLowerCase();
    if (t.includes("revenue") || t.includes("income") || t.includes("sales"))
      return "bg-success/15 text-success";
    if (t.includes("expense") || t.includes("refund"))
      return "bg-destructive/15 text-destructive";
    return "bg-muted text-muted-foreground";
  };

  return (
    <ProtectedShell>
      <PageHeader 
        title="Financial Transactions" 
        subtitle="Track all revenue and income transactions"
      />
      
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="rounded-lg border bg-card p-4">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <TrendingUp className="h-4 w-4 text-success" />
            Sales Revenue
          </div>
          <div className="text-2xl font-bold mt-1 text-success">₱{totalRevenue.toFixed(2)}</div>
          <div className="text-xs text-muted-foreground mt-1">
            {transactions.filter(t => t.type.toLowerCase().includes("revenue") || t.type.toLowerCase().includes("sales")).length} transactions
          </div>
        </div>
        <div className="rounded-lg border bg-card p-4">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <TrendingDown className="h-4 w-4" />
            Other Transactions
          </div>
          <div className="text-2xl font-bold mt-1">₱{totalOther.toFixed(2)}</div>
          <div className="text-xs text-muted-foreground mt-1">
            {transactions.filter(t => !t.type.toLowerCase().includes("revenue") && !t.type.toLowerCase().includes("sales")).length} transactions
          </div>
        </div>
        <div className="rounded-lg border bg-card p-4">
          <div className="text-sm text-muted-foreground">Total Income</div>
          <div className="text-2xl font-bold mt-1">₱{grandTotal.toFixed(2)}</div>
          <div className="text-xs text-muted-foreground mt-1">{transactions.length} total transactions</div>
        </div>
      </div>

      {/* Search and Date Filter */}
      <Panel title="Filters" className="mb-4">
        <div className="space-y-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search by branch, type, or description..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9"
            />
          </div>
          <DateFilter
            startDate={startDate}
            endDate={endDate}
            onStartDateChange={setStartDate}
            onEndDateChange={setEndDate}
            onClear={() => {
              setStartDate("");
              setEndDate("");
            }}
          />
        </div>
      </Panel>

      <Panel title="All Transactions">
        {error && <p className="py-6 text-sm text-destructive">Failed to load transactions.</p>}
        {loading && <p className="py-6 text-sm text-muted-foreground">Loading…</p>}
        {!loading && !error && filteredTransactions.length === 0 && (
          <p className="py-6 text-sm text-muted-foreground">
            {searchTerm ? "No transactions match your search." : "No transactions yet."}
          </p>
        )}
        {filteredTransactions.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-xs uppercase text-muted-foreground">
                <tr className="border-b">
                  <th className="py-2 text-left font-medium">ID</th>
                  <th className="py-2 text-left font-medium">Branch</th>
                  <th className="py-2 text-left font-medium">Type</th>
                  <th className="py-2 text-left font-medium">Description</th>
                  <th className="py-2 text-left font-medium">Date</th>
                  <th className="py-2 text-right font-medium">Amount</th>
                </tr>
              </thead>
              <tbody>
                {filteredTransactions.map((t) => (
                  <tr key={t.transactionId} className="border-b last:border-0">
                    <td className="py-3 font-medium">T-{t.transactionId}</td>
                    <td className="py-3 text-muted-foreground">{t.branchName || `#${t.branchId}`}</td>
                    <td className="py-3">
                      <Badge variant="outline" className={tone(t.type)}>
                        {t.type}
                      </Badge>
                    </td>
                    <td className="py-3 text-muted-foreground">{t.description}</td>
                    <td className="py-3 text-muted-foreground">
                      {new Date(t.transactionDate).toLocaleDateString()}
                    </td>
                    <td className="py-3 text-right font-semibold">
                      ₱{t.amount.toFixed(2)}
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
