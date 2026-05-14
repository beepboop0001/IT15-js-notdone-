using System;
using System.Collections.Generic;

namespace IT15.TempModels;

public partial class SalesSummary
{
    public int SalesId { get; set; }

    public int BranchId { get; set; }

    public int TotalOrders { get; set; }

    public decimal TotalSales { get; set; }

    public DateTime SummaryDate { get; set; }

    public virtual Branch Branch { get; set; } = null!;
}
