using System;
using System.Collections.Generic;

namespace IT15.TempModels;

public partial class Branch
{
    public int BranchId { get; set; }

    public int CafeId { get; set; }

    public string Name { get; set; } = null!;

    public string? ManagerName { get; set; }

    public int? ManagerId { get; set; }

    public bool IsActive { get; set; }

    public DateTime? DeactivatedAt { get; set; }

    public string? DeactivationReason { get; set; }

    public DateTime CreatedAt { get; set; }

    public virtual ICollection<Aiprediction> Aipredictions { get; set; } = new List<Aiprediction>();

    public virtual ICollection<BranchHealthForecast> BranchHealthForecasts { get; set; } = new List<BranchHealthForecast>();

    public virtual ICollection<BranchHealthSummary> BranchHealthSummaries { get; set; } = new List<BranchHealthSummary>();

    public virtual Cafe Cafe { get; set; } = null!;

    public virtual ICollection<Expense> Expenses { get; set; } = new List<Expense>();

    public virtual ICollection<FinancialTransaction> FinancialTransactions { get; set; } = new List<FinancialTransaction>();

    public virtual ICollection<InventoryItem> InventoryItems { get; set; } = new List<InventoryItem>();

    public virtual User? Manager { get; set; }

    public virtual ICollection<Order> Orders { get; set; } = new List<Order>();

    public virtual ICollection<Product> Products { get; set; } = new List<Product>();

    public virtual ICollection<Report> Reports { get; set; } = new List<Report>();

    public virtual ICollection<SalesSummary> SalesSummaries { get; set; } = new List<SalesSummary>();

    public virtual ICollection<StockIn> StockIns { get; set; } = new List<StockIn>();

    public virtual ICollection<StockMovement> StockMovements { get; set; } = new List<StockMovement>();

    public virtual ICollection<StockOut> StockOuts { get; set; } = new List<StockOut>();

    public virtual ICollection<SupplierOrder> SupplierOrders { get; set; } = new List<SupplierOrder>();

    public virtual ICollection<User> Users { get; set; } = new List<User>();
}
