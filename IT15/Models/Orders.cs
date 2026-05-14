using IT15.Models;
using System.ComponentModel.DataAnnotations;

public class Orders
{
    [Key]
    public int OrderId { get; set; }

    public int BranchId { get; set; }
    public int UserId { get; set; }

    public decimal TotalAmount { get; set; }
    public DateTime OrderDate { get; set; }

    public virtual Branch Branch { get; set; }
    public virtual Users User { get; set; }

    public virtual ICollection<OrderItem> OrderItems { get; set; } = new List<OrderItem>();
    public virtual ICollection<FinancialTransaction> FinancialTransactions { get; set; } = new List<FinancialTransaction>();

    // KEEP THIS REMOVED for now (important fix step)
    // public virtual Receipt Receipt { get; set; }
}