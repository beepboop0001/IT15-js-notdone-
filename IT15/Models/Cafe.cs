using System.ComponentModel.DataAnnotations;

namespace IT15.Models
{
    public class Cafe
    {
        [Key]
        public int CafeId { get; set; }

        public string? Name { get; set; }
        public string? Address { get; set; }

        // ── Owner & Contact Information ──
        public string? OwnerName { get; set; }
        public string? ContactEmail { get; set; }
        public string? ContactPhone { get; set; }
        public int? OwnerId { get; set; } // Foreign key to Users table

        // ── Approval Workflow ──
        // Pending | Active | Suspended | Rejected
        public string? Status { get; set; } = "Pending";
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        // Navigation properties
        public virtual Users? Owner { get; set; } // Navigation to owner user
        public virtual ICollection<Branch> Branches { get; set; } = new List<Branch>();
        public virtual ICollection<Users> Users { get; set; } = new List<Users>();
        public virtual ICollection<Subscription> Subscriptions { get; set; } = new List<Subscription>();
        public virtual ICollection<Product> Products { get; set; } = new List<Product>();
        public virtual ICollection<AIPrediction> AIPredictions { get; set; } = new List<AIPrediction>();
        public virtual ICollection<Report> Reports { get; set; } = new List<Report>();
    }
}
