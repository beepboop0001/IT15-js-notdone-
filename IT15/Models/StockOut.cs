using System.ComponentModel.DataAnnotations;

namespace IT15.Models
{
    public class StockOut
    {
        [Key]
        public int StockOutId { get; set; }
        public int BranchId { get; set; }
        public int RecordedBy { get; set; } // Staff who recorded the removal
        
        public DateTime DateRemoved { get; set; }
        public string? Remarks { get; set; }

        public virtual Branch Branch { get; set; }
        public virtual Users RecordedByUser { get; set; }
        public virtual ICollection<StockOutItem> StockOutItems { get; set; } = new List<StockOutItem>();
    }
}
