using System.ComponentModel.DataAnnotations;

namespace IT15.Models
{
    public class SubscriptionPlan
    {
        [Key]
        public int PlanId { get; set; }

        public string PlanName { get; set; }
        public decimal Price { get; set; }
        public int DurationDays { get; set; }
        public string Features { get; set; }

        // ── Plan Limits ──
        public int MaxEmployees { get; set; } = 5;
        public int MaxBranches { get; set; } = 1;

        // ── Archive ──
        public bool IsArchived { get; set; } = false;
        public DateTime? ArchivedAt { get; set; }

        public virtual ICollection<Subscription> Subscriptions { get; set; } = new List<Subscription>();
    }
}

