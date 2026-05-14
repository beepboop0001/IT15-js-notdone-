using System;
using System.Collections.Generic;

namespace IT15.TempModels;

public partial class FinancialTransaction
{
    public int TransactionId { get; set; }

    public int BranchId { get; set; }

    public int? OrderId { get; set; }

    public string Type { get; set; } = null!;

    public decimal Amount { get; set; }

    public string Description { get; set; } = null!;

    public DateTime TransactionDate { get; set; }

    public virtual Branch Branch { get; set; } = null!;

    public virtual Order? Order { get; set; }
}
