using System.ComponentModel.DataAnnotations;

namespace IT15.Models
{
    public class SupplierOrderItem
    {
        [Key]
        public int SupplierOrderItemId { get; set; }
        public int SupplierOrderId { get; set; }
        public int ItemId { get; set; }

        public decimal Quantity { get; set; }
        public decimal Cost { get; set; }

        public virtual SupplierOrder SupplierOrder { get; set; }
        public virtual InventoryItem InventoryItem { get; set; }
    }
}
