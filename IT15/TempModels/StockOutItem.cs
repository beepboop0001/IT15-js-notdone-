using System;
using System.Collections.Generic;

namespace IT15.TempModels;

public partial class StockOutItem
{
    public int StockOutItemId { get; set; }

    public int StockOutId { get; set; }

    public int ItemId { get; set; }

    public decimal QuantityRemoved { get; set; }

    public string Reason { get; set; } = null!;

    public virtual InventoryItem Item { get; set; } = null!;

    public virtual StockOut StockOut { get; set; } = null!;
}
