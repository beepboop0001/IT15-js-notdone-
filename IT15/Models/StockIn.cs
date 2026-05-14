using System.ComponentModel.DataAnnotations;

namespace IT15.Models
{
    public class StockIn
    {
        [Key]
        public int StockInId { get; set; }
        public int BranchId { get; set; }
        public int? SupplierId { get; set; }
        public int? SupplierOrderId { get; set; } // Related PO
        public int ReceivedBy { get; set; } // Staff/Manager who received
        
        public DateTime DateReceived { get; set; }
        public string? Remarks { get; set; }

        public virtual Branch Branch { get; set; }
        public virtual Supplier Supplier { get; set; }
        public virtual SupplierOrder SupplierOrder { get; set; }
        public virtual Users ReceivedByUser { get; set; }
        public virtual ICollection<StockInItem> StockInItems { get; set; } = new List<StockInItem>();
    }
}
