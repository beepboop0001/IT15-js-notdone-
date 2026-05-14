using System;
using System.Collections.Generic;

namespace IT15.TempModels;

public partial class InventoryItem
{
    public int ItemId { get; set; }

    public int BranchId { get; set; }

    public string Name { get; set; } = null!;

    public string Unit { get; set; } = null!;

    public decimal Quantity { get; set; }

    public decimal Threshold { get; set; }

    public decimal CostPerUnit { get; set; }

    public string Status { get; set; } = null!;

    public virtual Branch Branch { get; set; } = null!;

    public virtual ICollection<ProductRecipe> ProductRecipes { get; set; } = new List<ProductRecipe>();

    public virtual ICollection<StockInItem> StockInItems { get; set; } = new List<StockInItem>();

    public virtual ICollection<StockMovement> StockMovements { get; set; } = new List<StockMovement>();

    public virtual ICollection<StockOutItem> StockOutItems { get; set; } = new List<StockOutItem>();

    public virtual ICollection<SupplierOrderItem> SupplierOrderItems { get; set; } = new List<SupplierOrderItem>();
}
