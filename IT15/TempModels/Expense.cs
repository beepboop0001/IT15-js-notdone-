using System;
using System.Collections.Generic;

namespace IT15.TempModels;

public partial class Expense
{
    public int ExpenseId { get; set; }

    public int BranchId { get; set; }

    public int RecordedBy { get; set; }

    public string Category { get; set; } = null!;

    public decimal Amount { get; set; }

    public string Description { get; set; } = null!;

    public DateTime ExpenseDate { get; set; }

    public virtual Branch Branch { get; set; } = null!;

    public virtual User RecordedByNavigation { get; set; } = null!;
}
