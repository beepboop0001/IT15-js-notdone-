using System;
using System.Collections.Generic;

namespace IT15.TempModels;

public partial class BranchHealthForecast
{
    public int ForecastId { get; set; }

    public int BranchId { get; set; }

    public DateTime ForecastDate { get; set; }

    public decimal PredictedProfit { get; set; }

    public string HealthStatus { get; set; } = null!;

    public DateTime GeneratedAt { get; set; }

    public virtual Branch Branch { get; set; } = null!;
}
