namespace IT15.DTOs
{
    // ── SubscriptionPlan ──
    public class SubscriptionPlanResponseDto
    {
        public int PlanId { get; set; }
        public string PlanName { get; set; }
        public decimal Price { get; set; }
        public int DurationDays { get; set; }
        public string Features { get; set; }
        public int MaxEmployees { get; set; }
        public int MaxBranches { get; set; }
        public bool IsArchived { get; set; }
        public DateTime? ArchivedAt { get; set; }
    }

    public class SubscriptionPlanCreateDto
    {
        public string PlanName { get; set; }
        public decimal Price { get; set; }
        public int DurationDays { get; set; }
        public string Features { get; set; }
        public int MaxEmployees { get; set; } = 5;
        public int MaxBranches { get; set; } = 1;
    }

    // ── Subscription ──
    public class SubscriptionResponseDto
    {
        public int SubscriptionId { get; set; }
        public int CafeId { get; set; }
        public int PlanId { get; set; }
        public string Status { get; set; }
        public string? PaymentReference { get; set; }
        public DateTime? RequestedAt { get; set; }
        public DateTime? StartDate { get; set; }
        public DateTime? EndDate { get; set; }
        public int? ApprovedBy { get; set; }
        public DateTime? ApprovedAt { get; set; }
        public string? RejectionReason { get; set; }
        // Included for display
        public string? CafeName { get; set; }
        public string? PlanName { get; set; }
    }

    public class SubscriptionCreateDto
    {
        public int CafeId { get; set; }
        public int PlanId { get; set; }
        public string Status { get; set; }
        public string? PaymentReference { get; set; }
        public DateTime? StartDate { get; set; }
        public DateTime? EndDate { get; set; }
    }

    /// <summary>
    /// SuperAdmin uses this to approve or reject a subscription request.
    /// </summary>
    public class SubscriptionApprovalDto
    {
        public bool Approved { get; set; }
        public string? RejectionReason { get; set; }
    }

    /// <summary>
    /// DTO for updating subscription status via the billing page dropdown.
    /// When a platform admin clicks the status dropdown and selects a new status,
    /// this DTO is sent to PUT /api/subscriptions/{id}/status endpoint.
    /// The backend will also automatically set ApprovedBy (current user ID) 
    /// and ApprovedAt (current UTC timestamp) in the Subscriptions table.
    /// Valid status values: "Pending" | "Paid" | "Expired" | "Cancelled"
    /// </summary>
    public class UpdateSubscriptionStatusDto
    {
        public string Status { get; set; }
    }
}
