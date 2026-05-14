using System.ComponentModel.DataAnnotations;

namespace IT15.Models
{
    public class StockInItem
    {
        [Key]
        public int StockInItemId { get; set; }
        public int StockInId { get; set; }
        public int ItemId { get; set; } // InventoryItem (Ingredient)
        
        public decimal QuantityReceived { get; set; }
        public decimal UnitCost { get; set; }
        public DateTime? ExpirationDate { get; set; }
        public string? BatchNumber { get; set; }

        public virtual StockIn StockIn { get; set; }
        public virtual InventoryItem InventoryItem { get; set; }
    }
}
