using System;
using System.Collections.Generic;

namespace IT15.TempModels;

public partial class BranchHealthSummary
{
    public int SummaryId { get; set; }

    public int BranchId { get; set; }

    public decimal BaselineProfit { get; set; }

    public decimal AvgForecastProfit { get; set; }

    public int HealthyDays { get; set; }

    public int AlmostUnhealthyDays { get; set; }

    public int UnhealthyDays { get; set; }

    public string OverallStatus { get; set; } = null!;

    public string Trend { get; set; } = null!;

    public bool Alert { get; set; }

    public DateTime GeneratedAt { get; set; }

    public virtual Branch Branch { get; set; } = null!;
}
