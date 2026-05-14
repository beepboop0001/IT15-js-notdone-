import { useMemo } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { TrendingUp, TrendingDown, DollarSign, AlertCircle, CheckCircle, Store } from "lucide-react";
import { ProtectedShell } from "@/components/protected-shell";
import { PageHeader, Panel } from "@/components/ui-kit";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useApi } from "@/lib/api";
import { useSession } from "@/lib/auth-store";
import type {
  BranchDto,
  OrderDto,
  ExpenseDto,
  SupplierOrderDto,
  FinancialTransactionDto,
} from "@/lib/api-types";

export const Route = createFileRoute("/reports/branches")({
  head: () => ({ meta: [{ title: "Branch Report — Brewlytics" }] }),
  component: () => (
    <ProtectedShell>
      <BranchReportPage />
    </ProtectedShell>
  ),
});

function BranchReportPage() {
  const { user } = useSession();
  const branches = useApi<BranchDto[]>("/branches");
  const orders = useApi<OrderDto[]>("/orders");
  const expenses = useApi<ExpenseDto[]>("/expenses");
  const supplierOrders = useApi<SupplierOrderDto[]>("/supplierorders");
  const transactions = useApi<FinancialTransactionDto[]>("/financialtransactions");

  // Get current month date range
  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();
  const firstDayOfMonth = new Date(currentYear, currentMonth, 1);
  const lastDayOfMonth = new Date(currentYear, currentMonth + 1, 0, 23, 59, 59);

  // Calculate branch performance
  const branchPerformance = useMemo(() => {
    const branchList = branches.data ?? [];
    const orderList = orders.data ?? [];
    const expenseList = expenses.data ?? [];
    const supplierOrderList = supplierOrders.data ?? [];
    const transactionList = transactions.data ?? [];

    return branchList.map(branch => {
      // Filter current month data for this branch
      const branchOrders = orderList.filter(o => {
        const orderDate = new Date(o.orderDate);
        return o.branchId === branch.branchId &&
               orderDate >= firstDayOfMonth &&
               orderDate <= lastDayOfMonth;
      });

      const branchExpenses = expenseList.filter(e => {
        const expenseDate = new Date(e.expenseDate);
        return e.branchId === branch.branchId &&
               expenseDate >= firstDayOfMonth &&
               expenseDate <= lastDayOfMonth;
      });

      const branchSupplierOrders = supplierOrderList.filter(o => {
        const orderDate = new Date(o.orderDate);
        return o.branchId === branch.branchId &&
               o.status === "Received" &&
               orderDate >= firstDayOfMonth &&
               orderDate <= lastDayOfMonth;
      });

      const branchTransactions = transactionList.filter(t => {
        const transDate = new Date(t.transactionDate);
        return t.branchId === branch.branchId &&
               transDate >= firstDayOfMonth &&
               transDate <= lastDayOfMonth;
      });

      // Calculate metrics
      const revenue = branchTransactions
        .filter(t => t.type.toLowerCase().includes("revenue") || t.type.toLowerCase().includes("sales"))
        .reduce((sum, t) => sum + t.amount, 0);

      const manualExpenses = branchExpenses.reduce((sum, e) => sum + e.amount, 0);
      const supplierExpenses = branchSupplierOrders.reduce((sum, o) => sum + o.totalAmount, 0);
      const totalExpenses = manualExpenses + supplierExpenses;

      const netProfit = revenue - totalExpenses;
      const profitMargin = revenue > 0 ? (netProfit / revenue) * 100 : 0;

      // Determine health status
      let healthStatus: "excellent" | "good" | "warning" | "critical";
      if (profitMargin >= 30) healthStatus = "excellent";
      else if (profitMargin >= 15) healthStatus = "good";
      else if (profitMargin >= 0) healthStatus = "warning";
      else healthStatus = "critical";

      return {
        branch,
        revenue,
        totalExpenses,
        manualExpenses,
        supplierExpenses,
        netProfit,
        profitMargin,
        healthStatus,
        orderCount: branchOrders.length,
        expenseCount: branchExpenses.length + branchSupplierOrders.length,
      };
    });
  }, [branches.data, orders.data, expenses.data, supplierOrders.data, transactions.data, firstDayOfMonth, lastDayOfMonth]);

  // Calculate totals
  const totals = useMemo(() => {
    return branchPerformance.reduce((acc, bp) => ({
      revenue: acc.revenue + bp.revenue,
      expenses: acc.expenses + bp.totalExpenses,
      profit: acc.profit + bp.netProfit,
      orders: acc.orders + bp.orderCount,
    }), { revenue: 0, expenses: 0, profit: 0, orders: 0 });
  }, [branchPerformance]);

  const loading = branches.loading || orders.loading || expenses.loading || supplierOrders.loading || transactions.loading;

  // Filter branches based on user role
  const visibleBranches = useMemo(() => {
    if (user?.role === "Manager" || user?.role === "Cashier") {
      // Manager/Cashier see only their branch
      return branchPerformance.filter(bp => bp.branch.branchId === user.branchId);
    }
    if (user?.role === "Owner" || user?.role === "Accountant") {
      // Owner/Accountant see all branches in their cafe
      return branchPerformance;
    }
    // No access for other roles
    return [];
  }, [branchPerformance, user]);

  const monthName = now.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  return (
    <>
      <PageHeader
        title="Branch Performance Report"
        subtitle={`Financial overview for ${monthName}`}
      />

      {loading && (
        <Card>
          <CardContent className="pt-6">
            <p className="py-6 text-center text-sm text-muted-foreground">Loading branch data...</p>
          </CardContent>
        </Card>
      )}

      {!loading && visibleBranches.length === 0 && (
        <Card>
          <CardContent className="pt-6">
            <div className="py-12 text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-muted">
                <Store className="h-8 w-8 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-semibold mb-2">No Branches Found</h3>
              <p className="text-muted-foreground max-w-md mx-auto">
                No branch data available for your account.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {!loading && visibleBranches.length > 0 && (
        <>
          {/* Overall Summary Cards (only for Owner/Accountant) */}
          {(user?.role === "Owner" || user?.role === "Accountant") && visibleBranches.length > 1 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
              <Card className="relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-success/10 rounded-full -mr-16 -mt-16" />
                <CardContent className="pt-6 relative">
                  <div className="flex items-center justify-between mb-2">
                    <div className="text-sm text-muted-foreground">Total Revenue</div>
                    <DollarSign className="h-5 w-5 text-success" />
                  </div>
                  <div className="text-3xl font-bold">₱{totals.revenue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
                  <div className="text-xs text-muted-foreground mt-1">{totals.orders} orders this month</div>
                </CardContent>
              </Card>

              <Card className="relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-destructive/10 rounded-full -mr-16 -mt-16" />
                <CardContent className="pt-6 relative">
                  <div className="flex items-center justify-between mb-2">
                    <div className="text-sm text-muted-foreground">Total Expenses</div>
                    <TrendingDown className="h-5 w-5 text-destructive" />
                  </div>
                  <div className="text-3xl font-bold">₱{totals.expenses.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
                  <div className="text-xs text-muted-foreground mt-1">All operational costs</div>
                </CardContent>
              </Card>

              <Card className="relative overflow-hidden">
                <div className={`absolute top-0 right-0 w-32 h-32 ${totals.profit >= 0 ? 'bg-success/10' : 'bg-destructive/10'} rounded-full -mr-16 -mt-16`} />
                <CardContent className="pt-6 relative">
                  <div className="flex items-center justify-between mb-2">
                    <div className="text-sm text-muted-foreground">Net Profit</div>
                    <TrendingUp className={`h-5 w-5 ${totals.profit >= 0 ? 'text-success' : 'text-destructive'}`} />
                  </div>
                  <div className={`text-3xl font-bold ${totals.profit >= 0 ? 'text-success' : 'text-destructive'}`}>
                    ₱{totals.profit.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">
                    {((totals.profit / totals.revenue) * 100).toFixed(1)}% profit margin
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Branch Performance Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            {visibleBranches.map(bp => (
              <Card key={bp.branch.branchId} className="relative overflow-hidden">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-lg">{bp.branch.name}</CardTitle>
                      <p className="text-xs text-muted-foreground mt-1">{bp.branch.location}</p>
                    </div>
                    <Badge
                      variant={
                        bp.healthStatus === "excellent" ? "default" :
                        bp.healthStatus === "good" ? "secondary" :
                        bp.healthStatus === "warning" ? "outline" :
                        "destructive"
                      }
                      className="text-xs"
                    >
                      {bp.healthStatus === "excellent" && "Excellent"}
                      {bp.healthStatus === "good" && "Healthy"}
                      {bp.healthStatus === "warning" && "Unhealthy"}
                      {bp.healthStatus === "critical" && "Critical"}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <TrendingUp className="h-4 w-4" />
                      <span>Revenue</span>
                    </div>
                    <span className="font-semibold">₱{bp.revenue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                  </div>
                  
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <TrendingDown className="h-4 w-4" />
                      <span>Expenses</span>
                    </div>
                    <span className="font-semibold">₱{bp.totalExpenses.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                  </div>
                  
                  <div className="flex items-center justify-between text-sm pt-2 border-t">
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <DollarSign className="h-4 w-4" />
                      <span>Net Profit</span>
                    </div>
                    <span className={`font-bold ${bp.netProfit >= 0 ? 'text-success' : 'text-destructive'}`}>
                      ₱{bp.netProfit.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Branch Comparison Chart (only for Owner/Accountant with multiple branches) */}
          {(user?.role === "Owner" || user?.role === "Accountant") && visibleBranches.length > 1 && (
            <Card>
              <CardHeader>
                <CardTitle>Branch Comparison</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  {visibleBranches.map(bp => {
                    const maxRevenue = Math.max(...visibleBranches.map(b => b.revenue));
                    const maxExpenses = Math.max(...visibleBranches.map(b => b.totalExpenses));
                    const revenueWidth = maxRevenue > 0 ? (bp.revenue / maxRevenue) * 100 : 0;
                    const expensesWidth = maxExpenses > 0 ? (bp.totalExpenses / maxExpenses) * 100 : 0;
                    
                    return (
                      <div key={bp.branch.branchId} className="space-y-2">
                        <div className="flex items-center justify-between text-sm font-medium">
                          <span>{bp.branch.name}</span>
                        </div>
                        
                        {/* Revenue Bar */}
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-muted-foreground">Revenue</span>
                            <span className="font-semibold">₱{bp.revenue.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                          </div>
                          <div className="h-6 w-full rounded-full bg-muted overflow-hidden">
                            <div
                              className="h-full bg-success transition-all flex items-center justify-end pr-2"
                              style={{ width: `${revenueWidth}%` }}
                            >
                              {revenueWidth > 15 && (
                                <span className="text-xs font-medium text-white">
                                  {bp.profitMargin.toFixed(1)}%
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                        
                        {/* Expenses Bar */}
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-muted-foreground">Expenses</span>
                            <span className="font-semibold">₱{bp.totalExpenses.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                          </div>
                          <div className="h-6 w-full rounded-full bg-muted overflow-hidden">
                            <div
                              className="h-full bg-destructive transition-all"
                              style={{ width: `${expensesWidth}%` }}
                            />
                          </div>
                        </div>
                        
                        {/* Profit Display */}
                        <div className="flex items-center justify-between text-xs pt-1">
                          <span className="text-muted-foreground">Profit</span>
                          <span className={`font-bold ${bp.netProfit >= 0 ? 'text-success' : 'text-destructive'}`}>
                            ₱{bp.netProfit.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Health Status Legend */}
          <Card className="mt-6">
            <CardHeader>
              <CardTitle className="text-sm">Health Status Guide</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                <div className="flex items-center gap-2">
                  <Badge variant="default">Excellent</Badge>
                  <span className="text-muted-foreground text-xs">≥30% margin</span>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="secondary">Healthy</Badge>
                  <span className="text-muted-foreground text-xs">15-29% margin</span>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="outline">Unhealthy</Badge>
                  <span className="text-muted-foreground text-xs">0-14% margin</span>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="destructive">Critical</Badge>
                  <span className="text-muted-foreground text-xs">Negative margin</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </>
  );
}
