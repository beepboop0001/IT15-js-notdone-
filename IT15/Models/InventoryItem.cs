using System.ComponentModel.DataAnnotations;

namespace IT15.Models
{
    public class InventoryItem
    {
        [Key]
        public int ItemId { get; set; }
        public int BranchId { get; set; }

        public string Name { get; set; }
        public string Unit { get; set; }
        public decimal Quantity { get; set; }
        public decimal Threshold { get; set; } // Reorder level / minimum stock
        public decimal CostPerUnit { get; set; } // Average cost per unit
        public string Status { get; set; } = "Active"; // Active or Inactive

        public virtual Branch Branch { get; set; }
        public virtual ICollection<StockMovement> StockMovements { get; set; } = new List<StockMovement>();
        public virtual ICollection<ProductRecipe> ProductRecipes { get; set; } = new List<ProductRecipe>();
        public virtual ICollection<SupplierOrderItem> SupplierOrderItems { get; set; } = new List<SupplierOrderItem>();
    }
}
