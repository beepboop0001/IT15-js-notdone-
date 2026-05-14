using System.ComponentModel.DataAnnotations;

namespace IT15.Models
{
    public class StockOutItem
    {
        [Key]
        public int StockOutItemId { get; set; }
        public int StockOutId { get; set; }
        public int ItemId { get; set; } // InventoryItem (Ingredient)
        
        public decimal QuantityRemoved { get; set; }
        public string Reason { get; set; } // Damage, Expired, Waste, Internal Use, Correction

        public virtual StockOut StockOut { get; set; }
        public virtual InventoryItem InventoryItem { get; set; }
    }
}
