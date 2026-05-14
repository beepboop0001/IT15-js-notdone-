using System;
using System.Collections.Generic;

namespace IT15.TempModels;

public partial class StockOut
{
    public int StockOutId { get; set; }

    public int BranchId { get; set; }

    public int RecordedBy { get; set; }

    public DateTime DateRemoved { get; set; }

    public string? Remarks { get; set; }

    public virtual Branch Branch { get; set; } = null!;

    public virtual User RecordedByNavigation { get; set; } = null!;

    public virtual ICollection<StockOutItem> StockOutItems { get; set; } = new List<StockOutItem>();
}
