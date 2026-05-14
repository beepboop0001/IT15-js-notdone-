using System.ComponentModel.DataAnnotations;

namespace IT15.Models
{
    public class Supplier
    {
        [Key]
        public int SupplierId { get; set; }

        public string Name { get; set; }
        public string PhoneNumber { get; set; }
        public string Email { get; set; }
        public string Address { get; set; }
        public string PaymentTerms { get; set; } // e.g., "Cash", "15 days", "30 days"
        public string Status { get; set; } // "Active" or "Inactive"
        public DateTime CreatedDate { get; set; }

        // Legacy field for backward compatibility
        public string Contact { get; set; }

        public virtual ICollection<SupplierOrder> SupplierOrders { get; set; } = new List<SupplierOrder>();
    }
}
