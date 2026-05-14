using System.ComponentModel.DataAnnotations;

namespace IT15.Models
{
    public class Branch
    {
        [Key]
        public int BranchId { get; set; }
        public int CafeId { get; set; }

        public string Name { get; set; }
        public string? ManagerName { get; set; }

        // ── Manager Assignment (FK to Users) ──
        public int? ManagerId { get; set; }

        // ── Status & Deactivation ──
        public bool IsActive { get; set; } = true;
        public DateTime? DeactivatedAt { get; set; }
        public string? DeactivationReason { get; set; }

        public DateTime CreatedAt { get; set; }

        public virtual Cafe Cafe { get; set; }
        public virtual Users? Manager { get; set; }
        public virtual ICollection<Users> Users { get; set; } = new List<Users>();
        public virtual ICollection<Product> Products { get; set; } = new List<Product>();
        public virtual ICollection<Orders> Orders { get; set; } = new List<Orders>();
        public virtual ICollection<InventoryItem> InventoryItems { get; set; } = new List<InventoryItem>();
        public virtual ICollection<StockMovement> StockMovements { get; set; } = new List<StockMovement>();
        public virtual ICollection<StockIn> StockIns { get; set; } = new List<StockIn>();
        public virtual ICollection<StockOut> StockOuts { get; set; } = new List<StockOut>();
        public virtual ICollection<SupplierOrder> SupplierOrders { get; set; } = new List<SupplierOrder>();
        public virtual ICollection<Expense> Expenses { get; set; } = new List<Expense>();
        public virtual ICollection<FinancialTransaction> FinancialTransactions { get; set; } = new List<FinancialTransaction>();
        public virtual ICollection<SalesSummary> SalesSummaries { get; set; } = new List<SalesSummary>();
        public virtual ICollection<AIPrediction> AIPredictions { get; set; } = new List<AIPrediction>();
        public virtual ICollection<Report> Reports { get; set; } = new List<Report>();
    }
}
