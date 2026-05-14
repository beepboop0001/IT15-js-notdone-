using System;
using System.Collections.Generic;

namespace IT15.TempModels;

public partial class Aiprediction
{
    public int PredictionId { get; set; }

    public int CafeId { get; set; }

    public int BranchId { get; set; }

    public string ResultData { get; set; } = null!;

    public decimal RiskScore { get; set; }

    public DateTime GeneratedAt { get; set; }

    public virtual Branch Branch { get; set; } = null!;

    public virtual Cafe Cafe { get; set; } = null!;
}
