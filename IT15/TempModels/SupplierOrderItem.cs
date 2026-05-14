using System;
using System.Collections.Generic;

namespace IT15.TempModels;

public partial class SupplierOrderItem
{
    public int SupplierOrderItemId { get; set; }

    public int SupplierOrderId { get; set; }

    public int ItemId { get; set; }

    public decimal Quantity { get; set; }

    public decimal Cost { get; set; }

    public virtual InventoryItem Item { get; set; } = null!;

    public virtual SupplierOrder SupplierOrder { get; set; } = null!;
}
