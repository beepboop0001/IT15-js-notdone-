using System.ComponentModel.DataAnnotations;

namespace IT15.Models
{
    public class Subscription
    {
        [Key]
        public int SubscriptionId { get; set; }
        public int CafeId { get; set; }
        public int PlanId { get; set; }

        // Pending | Active | Expired | Cancelled
        public string Status { get; set; } = "Pending";
        public string? PaymentReference { get; set; }

        public DateTime? RequestedAt { get; set; }
        public DateTime? StartDate { get; set; }
        public DateTime? EndDate { get; set; }

        // ── Approval Tracking ──
        public int? ApprovedBy { get; set; }
        public DateTime? ApprovedAt { get; set; }
        public string? RejectionReason { get; set; }

        // Navigation Properties
        public virtual Cafe Cafe { get; set; }
        public virtual SubscriptionPlan SubscriptionPlan { get; set; }
        public virtual Users? Approver { get; set; }
    }
}
