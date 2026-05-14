using System.ComponentModel.DataAnnotations;

namespace IT15.Models
{
    public class Expense
    {
        [Key]
        public int ExpenseId { get; set; }
        public int BranchId { get; set; }
        public int RecordedBy { get; set; }

        public string Category { get; set; }
        public decimal Amount { get; set; }
        public string Description { get; set; }

        public DateTime ExpenseDate { get; set; }

        public virtual Branch Branch { get; set; }
        public virtual Users User { get; set; }
    }
}
