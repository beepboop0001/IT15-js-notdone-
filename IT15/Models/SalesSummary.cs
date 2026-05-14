using System.ComponentModel.DataAnnotations;

namespace IT15.Models
{
    public class SalesSummary
    {
        [Key]
        public int SalesId { get; set; }
        public int BranchId { get; set; }

        public int TotalOrders { get; set; }
        public decimal TotalSales { get; set; }

        public DateTime SummaryDate { get; set; }

        public virtual Branch Branch { get; set; }
    }
}
