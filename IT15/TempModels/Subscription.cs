using System;
using System.Collections.Generic;

namespace IT15.TempModels;

public partial class Subscription
{
    public int SubscriptionId { get; set; }

    public int CafeId { get; set; }

    public int PlanId { get; set; }

    public string Status { get; set; } = null!;

    public string? PaymentReference { get; set; }

    public DateTime? RequestedAt { get; set; }

    public DateTime? StartDate { get; set; }

    public DateTime? EndDate { get; set; }

    public int? ApprovedBy { get; set; }

    public DateTime? ApprovedAt { get; set; }

    public string? RejectionReason { get; set; }

    public virtual User? ApprovedByNavigation { get; set; }

    public virtual Cafe Cafe { get; set; } = null!;

    public virtual SubscriptionPlan Plan { get; set; } = null!;
}
