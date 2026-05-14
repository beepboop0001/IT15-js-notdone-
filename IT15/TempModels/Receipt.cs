using System;
using System.Collections.Generic;

namespace IT15.TempModels;

public partial class Receipt
{
    public int ReceiptId { get; set; }

    public int OrderId { get; set; }

    public string ReceiptNumber { get; set; } = null!;

    public DateTime IssuedAt { get; set; }

    public virtual Order Order { get; set; } = null!;
}
