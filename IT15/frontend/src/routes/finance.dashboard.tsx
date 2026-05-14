import { createFileRoute } from "@tanstack/react-router";
import { TrendingUp, TrendingDown, DollarSign, Calendar } from "lucide-react";
import { ProtectedShell } from "@/components/protected-shell";
import { PageHeader } from "@/components/ui-kit";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useApi } from "@/lib/api";
import type { FinancialTransactionDto, ExpenseDto, SupplierOrderDto } from "@/lib/api-types";

export const Route = createFileRoute("/finance/dashboard")({
  head: () => ({ meta: [{ title: "Financial Dashboard — Brewlytics" }] }),
  component: FinancialDashboardPage,
});

function FinancialDashboardPage() {
  const transactions = useApi<FinancialTransactionDto[]>("/financialtransactions");
  const expenses = useApi<ExpenseDto[]>("/expenses");
  const supplierOrders = useApi<SupplierOrderDto[]>("/supplierorders");

  const transactionList = transactions.data ?? [];
  const expenseList = expenses.data ?? [];
  const orderList = supplierOrders.data ?? [];

  // Calculate revenue (from transactions)
  const totalRevenue = transactionList
    .filter(t => t.type.toLowerCase().includes("revenue") || t.type.toLowerCase().includes("sales") || t.type.toLowerCase().includes("income"))
    .reduce((sum, t) => sum + t.amount, 0);

  // Calculate expenses (manual + supplier orders)
  const manualExpenses = expenseList.reduce((sum, e) => sum + e.amount, 0);
  const supplierExpenses = orderList
    .filter(o => o.status === "Received")
    .reduce((sum, o) => sum + o.totalAmount, 0);
  const totalExpenses = manualExpenses + supplierExpenses;

  // Calculate profit
  const netProfit = totalRevenue - totalExpenses;
  const profitMargin = totalRevenue > 0 ? (netProfit / totalRevenue) * 100 : 0;

  // Get current month data
  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();

  const monthlyRevenue = transactionList
    .filter(t => {
      const date = new Date(t.transactionDate);
      return date.getMonth() === currentMonth && 
             date.getFullYear() === currentYear &&
             (t.type.toLowerCase().includes("revenue") || t.type.toLowerCase().includes("sales"));
    })
    .reduce((sum, t) => sum + t.amount, 0);

  const monthlyExpenses = expenseList
    .filter(e => {
      const date = new Date(e.expenseDate);
      return date.getMonth() === currentMonth && date.getFullYear() === currentYear;
    })
    .reduce((sum, e) => sum + e.amount, 0) +
    orderList
      .filter(o => {
        const date = new Date(o.orderDate);
        return o.status === "Received" && 
               date.getMonth() === currentMonth && 
               date.getFullYear() === currentYear;
      })
      .reduce((sum, o) => sum + o.totalAmount, 0);

  const monthlyProfit = monthlyRevenue - monthlyExpenses;

  const loading = transactions.loading || expenses.loading || supplierOrders.loading;
  const error = transactions.error || expenses.error || supplierOrders.error;

  return (
    <ProtectedShell>
      <PageHeader
        title="Financial Dashboard"
        subtitle="Overview of revenue, expenses, and profitability"
      />

      {loading && (
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">Loading financial data...</p>
          </CardContent>
        </Card>
      )}

      {error && (
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-destructive">Failed to load financial data.</p>
          </CardContent>
        </Card>
      )}

      {!loading && !error && (
        <>
          {/* Overall Summary */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
                <TrendingUp className="h-4 w-4 text-success" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-success">₱{totalRevenue.toFixed(2)}</div>
                <p className="text-xs text-muted-foreground mt-1">
                  {transactionList.filter(t => t.type.toLowerCase().includes("revenue") || t.type.toLowerCase().includes("sales")).length} transactions
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Expenses</CardTitle>
                <TrendingDown className="h-4 w-4 text-destructive" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-destructive">₱{totalExpenses.toFixed(2)}</div>
                <p className="text-xs text-muted-foreground mt-1">
                  {expenseList.length + orderList.filter(o => o.status === "Received").length} records
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Net Profit</CardTitle>
                <DollarSign className="h-4 w-4" />
              </CardHeader>
              <CardContent>
                <div className={`text-2xl font-bold ${netProfit >= 0 ? 'text-success' : 'text-destructive'}`}>
                  ₱{netProfit.toFixed(2)}
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  {profitMargin.toFixed(1)}% profit margin
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">This Month</CardTitle>
                <Calendar className="h-4 w-4" />
              </CardHeader>
              <CardContent>
                <div className={`text-2xl font-bold ${monthlyProfit >= 0 ? 'text-success' : 'text-destructive'}`}>
                  ₱{monthlyProfit.toFixed(2)}
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  {now.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Revenue Breakdown */}
            <Card>
              <CardHeader>
                <CardTitle>Revenue Breakdown</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium">Sales Revenue</p>
                      <p className="text-xs text-muted-foreground">POS transactions</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-success">₱{totalRevenue.toFixed(2)}</p>
                      <p className="text-xs text-muted-foreground">
                        {transactionList.filter(t => t.type.toLowerCase().includes("revenue") || t.type.toLowerCase().includes("sales")).length} orders
                      </p>
                    </div>
                  </div>
                  <div className="border-t pt-4">
                    <div className="flex items-center justify-between font-bold">
                      <span>Total Revenue</span>
                      <span className="text-success">₱{totalRevenue.toFixed(2)}</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Expense Breakdown */}
            <Card>
              <CardHeader>
                <CardTitle>Expense Breakdown</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium">Manual Expenses</p>
                      <p className="text-xs text-muted-foreground">Utilities, rent, salaries, etc.</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-destructive">₱{manualExpenses.toFixed(2)}</p>
                      <p className="text-xs text-muted-foreground">{expenseList.length} records</p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium">Supplier Purchases</p>
                      <p className="text-xs text-muted-foreground">Inventory & supplies</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-destructive">₱{supplierExpenses.toFixed(2)}</p>
                      <p className="text-xs text-muted-foreground">
                        {orderList.filter(o => o.status === "Received").length} orders
                      </p>
                    </div>
                  </div>
                  <div className="border-t pt-4">
                    <div className="flex items-center justify-between font-bold">
                      <span>Total Expenses</span>
                      <span className="text-destructive">₱{totalExpenses.toFixed(2)}</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Monthly Comparison */}
          <Card className="mt-6">
            <CardHeader>
              <CardTitle>Current Month Summary</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div>
                  <p className="text-sm text-muted-foreground">Revenue</p>
                  <p className="text-2xl font-bold text-success mt-1">₱{monthlyRevenue.toFixed(2)}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Expenses</p>
                  <p className="text-2xl font-bold text-destructive mt-1">₱{monthlyExpenses.toFixed(2)}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Profit</p>
                  <p className={`text-2xl font-bold mt-1 ${monthlyProfit >= 0 ? 'text-success' : 'text-destructive'}`}>
                    ₱{monthlyProfit.toFixed(2)}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </ProtectedShell>
  );
}
