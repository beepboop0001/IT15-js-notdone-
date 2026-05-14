using System;
using System.Collections.Generic;

namespace IT15.TempModels;

public partial class SupplierOrder
{
    public int SupplierOrderId { get; set; }

    public int SupplierId { get; set; }

    public int BranchId { get; set; }

    public int CreatedBy { get; set; }

    public string Status { get; set; } = null!;

    public DateTime OrderDate { get; set; }

    public DateTime? ExpectedDelivery { get; set; }

    public decimal TotalAmount { get; set; }

    public virtual Branch Branch { get; set; } = null!;

    public virtual User CreatedByNavigation { get; set; } = null!;

    public virtual ICollection<StockIn> StockIns { get; set; } = new List<StockIn>();

    public virtual Supplier Supplier { get; set; } = null!;

    public virtual ICollection<SupplierOrderItem> SupplierOrderItems { get; set; } = new List<SupplierOrderItem>();
}
