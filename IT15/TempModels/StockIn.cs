using System;
using System.Collections.Generic;

namespace IT15.TempModels;

public partial class StockIn
{
    public int StockInId { get; set; }

    public int BranchId { get; set; }

    public int? SupplierId { get; set; }

    public int? SupplierOrderId { get; set; }

    public int ReceivedBy { get; set; }

    public DateTime DateReceived { get; set; }

    public string? Remarks { get; set; }

    public virtual Branch Branch { get; set; } = null!;

    public virtual User ReceivedByNavigation { get; set; } = null!;

    public virtual ICollection<StockInItem> StockInItems { get; set; } = new List<StockInItem>();

    public virtual Supplier? Supplier { get; set; }

    public virtual SupplierOrder? SupplierOrder { get; set; }
}
