import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { FileDown, FileSpreadsheet, FileText, Calendar, TrendingUp, Package, DollarSign } from "lucide-react";
import { ProtectedShell } from "@/components/protected-shell";
import { PageHeader, Panel } from "@/components/ui-kit";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useApi } from "@/lib/api";
import { toast } from "sonner";
import { useSession } from "@/lib/auth-store";
import type {
  OrderDto,
  InventoryItemDto,
  ExpenseDto,
  SupplierOrderDto,
  OrderItemDto,
} from "@/lib/api-types";

const types = ["Sales Report", "Inventory Report", "Expense Report"];

export const Route = createFileRoute("/reports/")({
  head: () => ({ meta: [{ title: "Reports — Brewlytics" }] }),
  component: ReportsPage,
});

function ReportsPage() {
  const { user } = useSession();
  const [type, setType] = useState("Sales Report");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [reportGenerated, setReportGenerated] = useState(false);

  const orders = useApi<OrderDto[]>("/orders");
  const orderItems = useApi<OrderItemDto[]>("/orderitems");
  const inventory = useApi<InventoryItemDto[]>("/inventoryitems");
  const expenses = useApi<ExpenseDto[]>("/expenses");
  const supplierOrders = useApi<SupplierOrderDto[]>("/supplierorders");

  // Filter data by date range
  const filteredOrders = useMemo(() => {
    const list = orders.data ?? [];
    if (!dateFrom && !dateTo) return list;
    return list.filter(o => {
      const orderDate = new Date(o.orderDate);
      if (dateFrom && orderDate < new Date(dateFrom)) return false;
      if (dateTo && orderDate > new Date(dateTo + "T23:59:59")) return false;
      return true;
    });
  }, [orders.data, dateFrom, dateTo]);

  const filteredExpenses = useMemo(() => {
    const list = expenses.data ?? [];
    if (!dateFrom && !dateTo) return list;
    return list.filter(e => {
      const expenseDate = new Date(e.expenseDate);
      if (dateFrom && expenseDate < new Date(dateFrom)) return false;
      if (dateTo && expenseDate > new Date(dateTo + "T23:59:59")) return false;
      return true;
    });
  }, [expenses.data, dateFrom, dateTo]);

  const filteredSupplierOrders = useMemo(() => {
    const list = (supplierOrders.data ?? []).filter(o => o.status === "Received");
    if (!dateFrom && !dateTo) return list;
    return list.filter(o => {
      const orderDate = new Date(o.orderDate);
      if (dateFrom && orderDate < new Date(dateFrom)) return false;
      if (dateTo && orderDate > new Date(dateTo + "T23:59:59")) return false;
      return true;
    });
  }, [supplierOrders.data, dateFrom, dateTo]);

  // Calculate report data
  const reportData = useMemo(() => {
    if (type === "Sales Report") {
      const totalSales = filteredOrders.reduce((s, o) => s + o.totalAmount, 0);
      const totalOrders = filteredOrders.length;
      const avgOrderValue = totalOrders > 0 ? totalSales / totalOrders : 0;
      
      return {
        totalSales,
        totalOrders,
        avgOrderValue,
        orders: filteredOrders,
      };
    }
    
    if (type === "Inventory Report") {
      const list = inventory.data ?? [];
      const totalItems = list.length;
      const totalQuantity = list.reduce((s, i) => s + i.quantity, 0);
      const lowStockItems = list.filter(i => i.quantity < i.threshold);
      const totalValue = list.reduce((s, i) => s + (i.quantity * (i.unitCost || 0)), 0);
      
      return {
        totalItems,
        totalQuantity,
        lowStockItems: lowStockItems.length,
        totalValue,
        items: list,
      };
    }
    
    // Expense Report
    const manualExpenses = filteredExpenses.reduce((s, e) => s + e.amount, 0);
    const supplierExpenses = filteredSupplierOrders.reduce((s, o) => s + o.totalAmount, 0);
    const totalExpenses = manualExpenses + supplierExpenses;
    
    return {
      totalExpenses,
      manualExpenses,
      supplierExpenses,
      manualCount: filteredExpenses.length,
      supplierCount: filteredSupplierOrders.length,
      expenses: filteredExpenses,
      supplierOrders: filteredSupplierOrders,
    };
  }, [type, filteredOrders, inventory.data, filteredExpenses, filteredSupplierOrders]);

  function generateReport() {
    // Inventory Report doesn't require date range (it's a snapshot)
    if (type !== "Inventory Report" && (!dateFrom || !dateTo)) {
      toast.error("Please select date range");
      return;
    }
    setReportGenerated(true);
    toast.success(`${type} generated successfully!`);
  }

  function downloadPDF() {
    if (!reportGenerated) {
      toast.error("Please generate report first");
      return;
    }
    
    // Create PDF content
    const content = generatePDFContent();
    const blob = new Blob([content], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const filename = (dateFrom && dateTo) 
      ? `${type.replace(' ', '_')}_${dateFrom}_to_${dateTo}.html`
      : `${type.replace(' ', '_')}_${new Date().toISOString().split('T')[0]}.html`;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
    
    toast.success("PDF downloaded (HTML format)");
  }

  function downloadExcel() {
    if (!reportGenerated) {
      toast.error("Please generate report first");
      return;
    }
    
    // Create CSV content
    const csv = generateCSVContent();
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const filename = (dateFrom && dateTo)
      ? `${type.replace(' ', '_')}_${dateFrom}_to_${dateTo}.csv`
      : `${type.replace(' ', '_')}_${new Date().toISOString().split('T')[0]}.csv`;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
    
    toast.success("Excel downloaded (CSV format)");
  }

  function generatePDFContent(): string {
    const branchName = user?.branchName || "All Branches";
    const dateRange = (dateFrom && dateTo) ? `${dateFrom} to ${dateTo}` : "Current Snapshot";
    
    let tableContent = "";
    
    if (type === "Sales Report") {
      const data = reportData as any;
      tableContent = `
        <h2>Sales Summary</h2>
        <p><strong>Total Sales:</strong> ₱${data.totalSales.toFixed(2)}</p>
        <p><strong>Total Orders:</strong> ${data.totalOrders}</p>
        <p><strong>Average Order Value:</strong> ₱${data.avgOrderValue.toFixed(2)}</p>
        
        <h3>Order Details</h3>
        <table border="1" cellpadding="5" cellspacing="0" style="width:100%; border-collapse:collapse;">
          <thead>
            <tr style="background:#f0f0f0;">
              <th>Order ID</th>
              <th>Date</th>
              <th>Amount</th>
            </tr>
          </thead>
          <tbody>
            ${data.orders.map((o: OrderDto) => `
              <tr>
                <td>#${o.orderId}</td>
                <td>${new Date(o.orderDate).toLocaleDateString()}</td>
                <td>₱${o.totalAmount.toFixed(2)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      `;
    } else if (type === "Inventory Report") {
      const data = reportData as any;
      tableContent = `
        <h2>Inventory Summary</h2>
        <p><strong>Total Items:</strong> ${data.totalItems}</p>
        <p><strong>Total Quantity:</strong> ${data.totalQuantity}</p>
        <p><strong>Low Stock Items:</strong> ${data.lowStockItems}</p>
        <p><strong>Total Value:</strong> ₱${data.totalValue.toFixed(2)}</p>
        
        <h3>Inventory Details</h3>
        <table border="1" cellpadding="5" cellspacing="0" style="width:100%; border-collapse:collapse;">
          <thead>
            <tr style="background:#f0f0f0;">
              <th>Item Name</th>
              <th>Quantity</th>
              <th>Unit</th>
              <th>Threshold</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            ${data.items.map((i: InventoryItemDto) => `
              <tr>
                <td>${i.name}</td>
                <td>${i.quantity}</td>
                <td>${i.unit}</td>
                <td>${i.threshold}</td>
                <td>${i.quantity < i.threshold ? 'Low Stock' : 'OK'}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      `;
    } else {
      const data = reportData as any;
      tableContent = `
        <h2>Expense Summary</h2>
        <p><strong>Total Expenses:</strong> ₱${data.totalExpenses.toFixed(2)}</p>
        <p><strong>Manual Expenses:</strong> ₱${data.manualExpenses.toFixed(2)} (${data.manualCount} records)</p>
        <p><strong>Supplier Purchases:</strong> ₱${data.supplierExpenses.toFixed(2)} (${data.supplierCount} orders)</p>
        
        <h3>Manual Expenses</h3>
        <table border="1" cellpadding="5" cellspacing="0" style="width:100%; border-collapse:collapse;">
          <thead>
            <tr style="background:#f0f0f0;">
              <th>Date</th>
              <th>Category</th>
              <th>Description</th>
              <th>Amount</th>
            </tr>
          </thead>
          <tbody>
            ${data.expenses.map((e: ExpenseDto) => `
              <tr>
                <td>${new Date(e.expenseDate).toLocaleDateString()}</td>
                <td>${e.category}</td>
                <td>${e.description}</td>
                <td>₱${e.amount.toFixed(2)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
        
        <h3>Supplier Purchases</h3>
        <table border="1" cellpadding="5" cellspacing="0" style="width:100%; border-collapse:collapse;">
          <thead>
            <tr style="background:#f0f0f0;">
              <th>PO #</th>
              <th>Date</th>
              <th>Supplier</th>
              <th>Amount</th>
            </tr>
          </thead>
          <tbody>
            ${data.supplierOrders.map((o: SupplierOrderDto) => `
              <tr>
                <td>PO-${o.supplierOrderId}</td>
                <td>${new Date(o.orderDate).toLocaleDateString()}</td>
                <td>${o.supplierName}</td>
                <td>₱${o.totalAmount.toFixed(2)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      `;
    }
    
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <title>${type} - ${branchName}</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 20px; }
          h1 { color: #333; }
          table { margin-top: 20px; }
          th { text-align: left; }
        </style>
      </head>
      <body>
        <h1>${type}</h1>
        <p><strong>Branch:</strong> ${branchName}</p>
        <p><strong>Period:</strong> ${dateRange}</p>
        <p><strong>Generated:</strong> ${new Date().toLocaleString()}</p>
        <hr>
        ${tableContent}
      </body>
      </html>
    `;
  }

  function generateCSVContent(): string {
    let csv = "";
    
    if (type === "Sales Report") {
      const data = reportData as any;
      csv = "Order ID,Date,Amount\n";
      data.orders.forEach((o: OrderDto) => {
        csv += `${o.orderId},${new Date(o.orderDate).toLocaleDateString()},${o.totalAmount.toFixed(2)}\n`;
      });
    } else if (type === "Inventory Report") {
      const data = reportData as any;
      csv = "Item Name,Quantity,Unit,Threshold,Status\n";
      data.items.forEach((i: InventoryItemDto) => {
        csv += `${i.name},${i.quantity},${i.unit},${i.threshold},${i.quantity < i.threshold ? 'Low Stock' : 'OK'}\n`;
      });
    } else {
      const data = reportData as any;
      csv = "Type,Date,Category/Supplier,Description,Amount\n";
      data.expenses.forEach((e: ExpenseDto) => {
        csv += `Manual,${new Date(e.expenseDate).toLocaleDateString()},${e.category},${e.description},${e.amount.toFixed(2)}\n`;
      });
      data.supplierOrders.forEach((o: SupplierOrderDto) => {
        csv += `Purchase,${new Date(o.orderDate).toLocaleDateString()},${o.supplierName},PO-${o.supplierOrderId},${o.totalAmount.toFixed(2)}\n`;
      });
    }
    
    return csv;
  }

  const loading = orders.loading || inventory.loading || expenses.loading || supplierOrders.loading;

  return (
    <ProtectedShell>
      <PageHeader 
        title="Report Generator" 
        subtitle="Generate, view and export business reports for your branch"
        branch={user?.branchName}
      />
      
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Report Configuration Panel */}
        <Panel title="Report Configuration">
          <div className="space-y-4">
            <div>
              <Label>Report Type</Label>
              <div className="mt-2 flex flex-wrap gap-2">
                {types.map((t) => (
                  <button
                    key={t}
                    onClick={() => {
                      setType(t);
                      setReportGenerated(false);
                    }}
                    className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                      type === t
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted text-muted-foreground hover:bg-accent"
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="dateFrom">
                  <Calendar className="inline h-3.5 w-3.5 mr-1" />
                  From Date {type === "Inventory Report" && <span className="text-xs text-muted-foreground">(optional)</span>}
                </Label>
                <Input 
                  id="dateFrom"
                  className="mt-1.5" 
                  type="date" 
                  value={dateFrom}
                  onChange={(e) => {
                    setDateFrom(e.target.value);
                    setReportGenerated(false);
                  }}
                />
              </div>
              <div>
                <Label htmlFor="dateTo">
                  <Calendar className="inline h-3.5 w-3.5 mr-1" />
                  To Date {type === "Inventory Report" && <span className="text-xs text-muted-foreground">(optional)</span>}
                </Label>
                <Input 
                  id="dateTo"
                  className="mt-1.5" 
                  type="date" 
                  value={dateTo}
                  onChange={(e) => {
                    setDateTo(e.target.value);
                    setReportGenerated(false);
                  }}
                />
              </div>
            </div>
            
            <div>
              <Label>Branch</Label>
              <Input
                className="mt-1.5"
                value={user?.branchName || "All Branches"}
                disabled
              />
            </div>
            
            <Button 
              className="w-full" 
              onClick={generateReport}
              disabled={loading || (type !== "Inventory Report" && (!dateFrom || !dateTo))}
            >
              <TrendingUp className="mr-2 h-4 w-4" />
              {loading ? "Loading Data…" : "Generate Report"}
            </Button>
            
            {reportGenerated && (
              <>
                <div className="border-t pt-4">
                  <Label className="text-xs text-muted-foreground">Export Options</Label>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    <Button variant="outline" onClick={downloadPDF}>
                      <FileText className="mr-1.5 h-4 w-4" /> PDF
                    </Button>
                    <Button variant="outline" onClick={downloadExcel}>
                      <FileSpreadsheet className="mr-1.5 h-4 w-4" /> Excel
                    </Button>
                  </div>
                </div>
              </>
            )}
          </div>
        </Panel>

        {/* Report Preview Panel */}
        <Panel title={reportGenerated ? type : "Report Preview"} className="lg:col-span-2">
          {!reportGenerated ? (
            <div className="py-12 text-center text-muted-foreground">
              <FileDown className="mx-auto h-12 w-12 mb-4 opacity-50" />
              <p>Select report type and date range, then click "Generate Report"</p>
            </div>
          ) : (
            <>
              {/* Sales Report */}
              {type === "Sales Report" && (
                <div className="space-y-6">
                  <div className="rounded-xl bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-950 dark:to-emerald-950 p-6">
                    <div className="flex items-center gap-2 mb-4">
                      <DollarSign className="h-5 w-5 text-success" />
                      <h3 className="font-semibold">Sales Summary</h3>
                    </div>
                    <div className="grid grid-cols-3 gap-4">
                      <div>
                        <div className="text-xs text-muted-foreground">Total Sales</div>
                        <div className="text-2xl font-bold text-success">
                          ₱{(reportData as any).totalSales.toFixed(2)}
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-muted-foreground">Total Orders</div>
                        <div className="text-2xl font-bold">{(reportData as any).totalOrders}</div>
                      </div>
                      <div>
                        <div className="text-xs text-muted-foreground">Avg Order Value</div>
                        <div className="text-2xl font-bold">
                          ₱{(reportData as any).avgOrderValue.toFixed(2)}
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  <div>
                    <h4 className="text-sm font-medium mb-3">Recent Orders</h4>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead className="text-xs uppercase text-muted-foreground border-b">
                          <tr>
                            <th className="py-2 text-left">Order ID</th>
                            <th className="py-2 text-left">Date</th>
                            <th className="py-2 text-right">Amount</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(reportData as any).orders.slice(0, 10).map((o: OrderDto) => (
                            <tr key={o.orderId} className="border-b last:border-0">
                              <td className="py-3 font-medium">#{o.orderId}</td>
                              <td className="py-3 text-muted-foreground">
                                {new Date(o.orderDate).toLocaleDateString()}
                              </td>
                              <td className="py-3 text-right font-semibold">
                                ₱{o.totalAmount.toFixed(2)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    {(reportData as any).orders.length > 10 && (
                      <p className="text-xs text-muted-foreground mt-2 text-center">
                        Showing 10 of {(reportData as any).orders.length} orders. Download full report for complete data.
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Inventory Report */}
              {type === "Inventory Report" && (
                <div className="space-y-6">
                  <div className="rounded-xl bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-950 dark:to-indigo-950 p-6">
                    <div className="flex items-center gap-2 mb-4">
                      <Package className="h-5 w-5 text-blue-500" />
                      <h3 className="font-semibold">Inventory Summary</h3>
                    </div>
                    <div className="grid grid-cols-4 gap-4">
                      <div>
                        <div className="text-xs text-muted-foreground">Total Items</div>
                        <div className="text-2xl font-bold">{(reportData as any).totalItems}</div>
                      </div>
                      <div>
                        <div className="text-xs text-muted-foreground">Total Quantity</div>
                        <div className="text-2xl font-bold">{(reportData as any).totalQuantity}</div>
                      </div>
                      <div>
                        <div className="text-xs text-muted-foreground">Low Stock</div>
                        <div className="text-2xl font-bold text-warning">
                          {(reportData as any).lowStockItems}
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-muted-foreground">Total Value</div>
                        <div className="text-2xl font-bold">
                          ₱{(reportData as any).totalValue.toFixed(2)}
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  <div>
                    <h4 className="text-sm font-medium mb-3">Inventory Items</h4>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead className="text-xs uppercase text-muted-foreground border-b">
                          <tr>
                            <th className="py-2 text-left">Item Name</th>
                            <th className="py-2 text-right">Quantity</th>
                            <th className="py-2 text-left">Unit</th>
                            <th className="py-2 text-right">Threshold</th>
                            <th className="py-2 text-center">Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(reportData as any).items.map((i: InventoryItemDto) => (
                            <tr key={i.itemId} className="border-b last:border-0">
                              <td className="py-3 font-medium">{i.name}</td>
                              <td className="py-3 text-right">{i.quantity}</td>
                              <td className="py-3 text-muted-foreground">{i.unit}</td>
                              <td className="py-3 text-right text-muted-foreground">{i.threshold}</td>
                              <td className="py-3 text-center">
                                {i.quantity < i.threshold ? (
                                  <Badge variant="destructive">Low Stock</Badge>
                                ) : (
                                  <Badge variant="secondary">OK</Badge>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* Expense Report */}
              {type === "Expense Report" && (
                <div className="space-y-6">
                  <div className="rounded-xl bg-gradient-to-br from-red-50 to-orange-50 dark:from-red-950 dark:to-orange-950 p-6">
                    <div className="flex items-center gap-2 mb-4">
                      <DollarSign className="h-5 w-5 text-destructive" />
                      <h3 className="font-semibold">Expense Summary</h3>
                    </div>
                    <div className="grid grid-cols-3 gap-4">
                      <div>
                        <div className="text-xs text-muted-foreground">Total Expenses</div>
                        <div className="text-2xl font-bold text-destructive">
                          ₱{(reportData as any).totalExpenses.toFixed(2)}
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-muted-foreground">Manual Expenses</div>
                        <div className="text-2xl font-bold">
                          ₱{(reportData as any).manualExpenses.toFixed(2)}
                        </div>
                        <div className="text-xs text-muted-foreground mt-1">
                          {(reportData as any).manualCount} records
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-muted-foreground">Supplier Purchases</div>
                        <div className="text-2xl font-bold">
                          ₱{(reportData as any).supplierExpenses.toFixed(2)}
                        </div>
                        <div className="text-xs text-muted-foreground mt-1">
                          {(reportData as any).supplierCount} orders
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  <div>
                    <h4 className="text-sm font-medium mb-3">Expense Breakdown</h4>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead className="text-xs uppercase text-muted-foreground border-b">
                          <tr>
                            <th className="py-2 text-left">Type</th>
                            <th className="py-2 text-left">Date</th>
                            <th className="py-2 text-left">Category/Supplier</th>
                            <th className="py-2 text-right">Amount</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(reportData as any).expenses.slice(0, 5).map((e: ExpenseDto) => (
                            <tr key={`exp-${e.expenseId}`} className="border-b">
                              <td className="py-3">
                                <Badge variant="outline">Manual</Badge>
                              </td>
                              <td className="py-3 text-muted-foreground">
                                {new Date(e.expenseDate).toLocaleDateString()}
                              </td>
                              <td className="py-3">{e.category}</td>
                              <td className="py-3 text-right font-semibold">
                                ₱{e.amount.toFixed(2)}
                              </td>
                            </tr>
                          ))}
                          {(reportData as any).supplierOrders.slice(0, 5).map((o: SupplierOrderDto) => (
                            <tr key={`po-${o.supplierOrderId}`} className="border-b">
                              <td className="py-3">
                                <Badge variant="secondary">Purchase</Badge>
                              </td>
                              <td className="py-3 text-muted-foreground">
                                {new Date(o.orderDate).toLocaleDateString()}
                              </td>
                              <td className="py-3">{o.supplierName}</td>
                              <td className="py-3 text-right font-semibold">
                                ₱{o.totalAmount.toFixed(2)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <p className="text-xs text-muted-foreground mt-2 text-center">
                      Showing recent expenses. Download full report for complete data.
                    </p>
                  </div>
                </div>
              )}
            </>
          )}
        </Panel>
      </div>
    </ProtectedShell>
  );
}
