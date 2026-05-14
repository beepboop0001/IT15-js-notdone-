using System.ComponentModel.DataAnnotations;

namespace IT15.Models
{
    public class SupplierOrder
    {
        [Key]
        public int SupplierOrderId { get; set; }
        public int SupplierId { get; set; }
        public int BranchId { get; set; }
        public int CreatedBy { get; set; } // Manager who created the PO

        public string Status { get; set; } = "Pending"; // Pending, Received, Cancelled

        public DateTime OrderDate { get; set; }
        public DateTime? ExpectedDelivery { get; set; }
        public decimal TotalAmount { get; set; }

        public virtual Supplier Supplier { get; set; }
        public virtual Branch Branch { get; set; }
        public virtual Users CreatedByUser { get; set; }
        public virtual ICollection<SupplierOrderItem> SupplierOrderItems { get; set; } = new List<SupplierOrderItem>();
    }
}
