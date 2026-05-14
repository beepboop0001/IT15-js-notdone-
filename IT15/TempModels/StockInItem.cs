using System;
using System.Collections.Generic;

namespace IT15.TempModels;

public partial class StockInItem
{
    public int StockInItemId { get; set; }

    public int StockInId { get; set; }

    public int ItemId { get; set; }

    public decimal QuantityReceived { get; set; }

    public decimal UnitCost { get; set; }

    public DateTime? ExpirationDate { get; set; }

    public string? BatchNumber { get; set; }

    public virtual InventoryItem Item { get; set; } = null!;

    public virtual StockIn StockIn { get; set; } = null!;
}
