using System.ComponentModel.DataAnnotations;

namespace IT15.Models
{
    public class StockMovement
    {
        [Key]
        public int MovementId { get; set; }
        public int ItemId { get; set; }
        public int BranchId { get; set; }
        public int RecordedBy { get; set; }

        public string MovementType { get; set; }
        public decimal Quantity { get; set; }
        public int? ReferenceId { get; set; }

        public DateTime MovementDate { get; set; }

        public virtual InventoryItem InventoryItem { get; set; }
        public virtual Branch Branch { get; set; }
        public virtual Users User { get; set; }
    }
}
