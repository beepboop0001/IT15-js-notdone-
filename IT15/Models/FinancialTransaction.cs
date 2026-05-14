using System.ComponentModel.DataAnnotations;

namespace IT15.Models
{
    public class FinancialTransaction
    {
        [Key]
        public int TransactionId { get; set; }
        public int BranchId { get; set; }
        public int? OrderId { get; set; }

        public string Type { get; set; }
        public decimal Amount { get; set; }
        public string Description { get; set; }

        public DateTime TransactionDate { get; set; }

        public virtual Branch Branch { get; set; }
        public virtual Orders Order { get; set; }
    }
}
