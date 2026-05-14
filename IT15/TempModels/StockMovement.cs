using System;
using System.Collections.Generic;

namespace IT15.TempModels;

public partial class StockMovement
{
    public int MovementId { get; set; }

    public int ItemId { get; set; }

    public int BranchId { get; set; }

    public int RecordedBy { get; set; }

    public string MovementType { get; set; } = null!;

    public decimal Quantity { get; set; }

    public int? ReferenceId { get; set; }

    public DateTime MovementDate { get; set; }

    public virtual Branch Branch { get; set; } = null!;

    public virtual InventoryItem Item { get; set; } = null!;

    public virtual User RecordedByNavigation { get; set; } = null!;
}
