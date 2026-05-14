import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Search, Plus } from "lucide-react";
import { ProtectedShell } from "@/components/protected-shell";
import { PageHeader, Panel } from "@/components/ui-kit";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { DateFilter } from "@/components/date-filter";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useApi, api } from "@/lib/api";
import { useSession } from "@/lib/auth-store";
import { toast } from "sonner";
import { sortByDateDesc, filterByDateRange } from "@/lib/date-utils";
import type { ExpenseDto, SupplierOrderDto } from "@/lib/api-types";

export const Route = createFileRoute("/finance/expenses")({
  head: () => ({ meta: [{ title: "Expenses — Brewlytics" }] }),
  component: ExpensesPage,
});

function ExpensesPage() {
  const { user } = useSession();
  const expenses = useApi<ExpenseDto[]>("/expenses");
  const supplierOrders = useApi<SupplierOrderDto[]>("/supplierorders");
  const [searchTerm, setSearchTerm] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  
  // Form state
  const [category, setCategory] = useState("");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  
  const expenseList = expenses.data ?? [];
  const orderList = supplierOrders.data ?? [];
  
  // Filter received supplier orders (these are actual expenses)
  const receivedOrders = orderList.filter(o => o.status === "Received");
  
  // Sort by date (latest to oldest)
  const sortedExpenses = sortByDateDesc(expenseList, "expenseDate");
  const sortedOrders = sortByDateDesc(receivedOrders, "orderDate");
  
  // Filter by date range
  const dateFilteredExpenses = filterByDateRange(sortedExpenses, "expenseDate", startDate, endDate);
  const dateFilteredOrders = filterByDateRange(sortedOrders, "orderDate", startDate, endDate);
  
  // Filter by search term
  const filteredExpenses = dateFilteredExpenses.filter(e => 
    e.branchName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    e.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
    e.description.toLowerCase().includes(searchTerm.toLowerCase())
  );
  
  const filteredOrders = dateFilteredOrders.filter(o =>
    o.branchName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    o.supplierName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    o.items.some(item => item.itemName.toLowerCase().includes(searchTerm.toLowerCase()))
  );
  
  // Calculate totals
  const totalManualExpenses = expenseList.reduce((sum, e) => sum + e.amount, 0);
  const totalSupplierExpenses = receivedOrders.reduce((sum, o) => sum + o.totalAmount, 0);
  const grandTotal = totalManualExpenses + totalSupplierExpenses;

  async function handleAddExpense() {
    if (!category || !amount || !description) {
      toast.error("Please fill in all fields");
      return;
    }

    const branchId = user?.branchId ? Number(user.branchId) : null;
    if (!branchId || Number.isNaN(branchId)) {
      toast.error("No branch selected for this session.");
      return;
    }

    setSubmitting(true);
    try {
      await api.post("/expenses", {
        branchId,
        category,
        amount: Number(amount),
        description,
        expenseDate: new Date().toISOString(),
      });
      
      toast.success("Expense added successfully!");
      setShowAddDialog(false);
      setCategory("");
      setAmount("");
      setDescription("");
      expenses.refresh();
    } catch (e) {
      console.error("Add expense error:", e);
      toast.error(e instanceof Error ? e.message : "Failed to add expense.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <ProtectedShell>
      <PageHeader
        title="Expense Management"
        subtitle="Track operational expenses and supplier purchases"
        actions={
          <Button onClick={() => setShowAddDialog(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Add Expense
          </Button>
        }
      />
      
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="rounded-lg border bg-card p-4">
          <div className="text-sm text-muted-foreground">Manual Expenses</div>
          <div className="text-2xl font-bold mt-1">₱{totalManualExpenses.toFixed(2)}</div>
          <div className="text-xs text-muted-foreground mt-1">{expenseList.length} records</div>
        </div>
        <div className="rounded-lg border bg-card p-4">
          <div className="text-sm text-muted-foreground">Supplier Purchases</div>
          <div className="text-2xl font-bold mt-1">₱{totalSupplierExpenses.toFixed(2)}</div>
          <div className="text-xs text-muted-foreground mt-1">{receivedOrders.length} orders</div>
        </div>
        <div className="rounded-lg border bg-card p-4">
          <div className="text-sm text-muted-foreground">Total Expenses</div>
          <div className="text-2xl font-bold mt-1 text-destructive">₱{grandTotal.toFixed(2)}</div>
          <div className="text-xs text-muted-foreground mt-1">All categories</div>
        </div>
      </div>

      {/* Search and Date Filter */}
      <Panel title="Filters" className="mb-4">
        <div className="space-y-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search by branch, category, supplier, or description..."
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

      <Tabs defaultValue="all" className="w-full">
        <TabsList>
          <TabsTrigger value="all">All Expenses</TabsTrigger>
          <TabsTrigger value="manual">Manual Expenses</TabsTrigger>
          <TabsTrigger value="suppliers">Supplier Purchases</TabsTrigger>
        </TabsList>

        <TabsContent value="all">
          <Panel title="All Expenses">
            {(expenses.loading || supplierOrders.loading) && (
              <p className="py-6 text-sm text-muted-foreground">Loading…</p>
            )}
            {(expenses.error || supplierOrders.error) && (
              <p className="py-6 text-sm text-destructive">Failed to load expenses.</p>
            )}
            {!expenses.loading && !supplierOrders.loading && filteredExpenses.length === 0 && filteredOrders.length === 0 && (
              <p className="py-6 text-sm text-muted-foreground">
                {searchTerm ? "No expenses match your search." : "No expenses recorded yet."}
              </p>
            )}
            {(filteredExpenses.length > 0 || filteredOrders.length > 0) && (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="text-xs uppercase text-muted-foreground">
                    <tr className="border-b">
                      <th className="py-2 text-left font-medium">Type</th>
                      <th className="py-2 text-left font-medium">ID</th>
                      <th className="py-2 text-left font-medium">Branch</th>
                      <th className="py-2 text-left font-medium">Category/Supplier</th>
                      <th className="py-2 text-left font-medium">Description</th>
                      <th className="py-2 text-left font-medium">Date</th>
                      <th className="py-2 text-right font-medium">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredExpenses.map((e) => (
                      <tr key={`exp-${e.expenseId}`} className="border-b last:border-0">
                        <td className="py-3">
                          <Badge variant="outline">Manual</Badge>
                        </td>
                        <td className="py-3 font-medium">E-{e.expenseId}</td>
                        <td className="py-3 text-muted-foreground">{e.branchName || `#${e.branchId}`}</td>
                        <td className="py-3">
                          <span className="rounded-full bg-muted px-2 py-0.5 text-xs">{e.category}</span>
                        </td>
                        <td className="py-3 text-muted-foreground">{e.description}</td>
                        <td className="py-3 text-muted-foreground">
                          {new Date(e.expenseDate).toLocaleDateString()}
                        </td>
                        <td className="py-3 text-right font-semibold">₱{e.amount.toFixed(2)}</td>
                      </tr>
                    ))}
                    {filteredOrders.map((o) => (
                      <tr key={`po-${o.supplierOrderId}`} className="border-b last:border-0">
                        <td className="py-3">
                          <Badge variant="secondary">Purchase</Badge>
                        </td>
                        <td className="py-3 font-medium">PO-{o.supplierOrderId}</td>
                        <td className="py-3 text-muted-foreground">{o.branchName}</td>
                        <td className="py-3">
                          <span className="rounded-full bg-muted px-2 py-0.5 text-xs">{o.supplierName}</span>
                        </td>
                        <td className="py-3 text-muted-foreground">
                          {o.items.length} item{o.items.length > 1 ? 's' : ''} received
                        </td>
                        <td className="py-3 text-muted-foreground">
                          {new Date(o.orderDate).toLocaleDateString()}
                        </td>
                        <td className="py-3 text-right font-semibold">₱{o.totalAmount.toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>
        </TabsContent>

        <TabsContent value="manual">
          <Panel title="Manual Expenses">
            {expenses.error && <p className="py-6 text-sm text-destructive">Failed to load expenses.</p>}
            {expenses.loading && <p className="py-6 text-sm text-muted-foreground">Loading…</p>}
            {!expenses.loading && !expenses.error && filteredExpenses.length === 0 && (
              <p className="py-6 text-sm text-muted-foreground">
                {searchTerm ? "No expenses match your search." : "No manual expenses recorded yet."}
              </p>
            )}
            {filteredExpenses.length > 0 && (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="text-xs uppercase text-muted-foreground">
                    <tr className="border-b">
                      <th className="py-2 text-left font-medium">Expense ID</th>
                      <th className="py-2 text-left font-medium">Branch</th>
                      <th className="py-2 text-left font-medium">Category</th>
                      <th className="py-2 text-left font-medium">Description</th>
                      <th className="py-2 text-left font-medium">Date</th>
                      <th className="py-2 text-right font-medium">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredExpenses.map((e) => (
                      <tr key={e.expenseId} className="border-b last:border-0">
                        <td className="py-3 font-medium">E-{e.expenseId}</td>
                        <td className="py-3 text-muted-foreground">{e.branchName || `#${e.branchId}`}</td>
                        <td className="py-3">
                          <span className="rounded-full bg-muted px-2 py-0.5 text-xs">{e.category}</span>
                        </td>
                        <td className="py-3 text-muted-foreground">{e.description}</td>
                        <td className="py-3 text-muted-foreground">
                          {new Date(e.expenseDate).toLocaleDateString()}
                        </td>
                        <td className="py-3 text-right font-semibold">₱{e.amount.toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>
        </TabsContent>

        <TabsContent value="suppliers">
          <Panel title="Supplier Purchases">
            {supplierOrders.error && <p className="py-6 text-sm text-destructive">Failed to load supplier orders.</p>}
            {supplierOrders.loading && <p className="py-6 text-sm text-muted-foreground">Loading…</p>}
            {!supplierOrders.loading && !supplierOrders.error && filteredOrders.length === 0 && (
              <p className="py-6 text-sm text-muted-foreground">
                {searchTerm ? "No purchases match your search." : "No supplier purchases recorded yet."}
              </p>
            )}
            {filteredOrders.length > 0 && (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="text-xs uppercase text-muted-foreground">
                    <tr className="border-b">
                      <th className="py-2 text-left font-medium">PO Number</th>
                      <th className="py-2 text-left font-medium">Branch</th>
                      <th className="py-2 text-left font-medium">Supplier</th>
                      <th className="py-2 text-left font-medium">Items</th>
                      <th className="py-2 text-left font-medium">Order Date</th>
                      <th className="py-2 text-right font-medium">Total Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredOrders.map((o) => (
                      <tr key={o.supplierOrderId} className="border-b last:border-0">
                        <td className="py-3 font-medium">PO-{o.supplierOrderId}</td>
                        <td className="py-3 text-muted-foreground">{o.branchName}</td>
                        <td className="py-3">
                          <span className="rounded-full bg-muted px-2 py-0.5 text-xs">{o.supplierName}</span>
                        </td>
                        <td className="py-3 text-muted-foreground">
                          {o.items.map(item => item.itemName).join(", ")}
                        </td>
                        <td className="py-3 text-muted-foreground">
                          {new Date(o.orderDate).toLocaleDateString()}
                        </td>
                        <td className="py-3 text-right font-semibold">₱{o.totalAmount.toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>
        </TabsContent>
      </Tabs>

      {/* Add Expense Dialog */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Manual Expense</DialogTitle>
            <DialogDescription>
              Record a new operational expense for your branch
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="category">Category *</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger id="category">
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Utilities">Utilities</SelectItem>
                  <SelectItem value="Rent">Rent</SelectItem>
                  <SelectItem value="Salaries">Salaries</SelectItem>
                  <SelectItem value="Marketing">Marketing</SelectItem>
                  <SelectItem value="Maintenance">Maintenance</SelectItem>
                  <SelectItem value="Transportation">Transportation</SelectItem>
                  <SelectItem value="Office Supplies">Office Supplies</SelectItem>
                  <SelectItem value="Other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="amount">Amount (₱) *</Label>
              <Input
                id="amount"
                type="number"
                step="0.01"
                min="0"
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description *</Label>
              <Textarea
                id="description"
                placeholder="Enter expense details..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddDialog(false)} disabled={submitting}>
              Cancel
            </Button>
            <Button onClick={handleAddExpense} disabled={submitting}>
              {submitting ? "Adding..." : "Add Expense"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </ProtectedShell>
  );
}
