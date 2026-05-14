using System;
using System.Collections.Generic;

namespace IT15.TempModels;

public partial class Report
{
    public int ReportId { get; set; }

    public int CafeId { get; set; }

    public int BranchId { get; set; }

    public int GeneratedBy { get; set; }

    public string ReportType { get; set; } = null!;

    public DateTime GeneratedAt { get; set; }

    public virtual Branch Branch { get; set; } = null!;

    public virtual Cafe Cafe { get; set; } = null!;

    public virtual User GeneratedByNavigation { get; set; } = null!;
}
