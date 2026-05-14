using System.ComponentModel.DataAnnotations;

namespace IT15.Models
{
    public class Users
    {
        [Key]
        public int UserId { get; set; }
        public int? CafeId { get; set; }
        public int? BranchId { get; set; }

        public string Name { get; set; }
        // SuperAdmin | Owner | Manager | Cashier | Accountant
        public string Role { get; set; }
        public string Username { get; set; }
        public string Password { get; set; }

        // ── Personal Information ──
        public string? FirstName { get; set; }
        public string? LastName { get; set; }
        public int? Age { get; set; }
        public string? Sex { get; set; }
        public string? Address { get; set; }

        // ── Contact & Status ──
        public string? Email { get; set; }
        public string? Phone { get; set; }
        public bool IsActive { get; set; } = true;

        // ── Deactivation Tracking ──
        public DateTime? DeactivatedAt { get; set; }
        public string? DeactivationReason { get; set; }

        // ── Login Attempt Tracking ──
        public int FailedLoginAttempts { get; set; } = 0;
        public DateTime? LastFailedLoginAt { get; set; }
        public DateTime? LockedUntil { get; set; }

        // ── Password Change Tracking ──
        public bool MustChangePassword { get; set; } = false;

        // ── Who created this user ──
        public int? CreatedBy { get; set; }

        public DateTime CreatedAt { get; set; }

        public virtual Cafe Cafe { get; set; }
        public virtual Branch Branch { get; set; }
        public virtual Users? Creator { get; set; }
        public virtual ICollection<Users> CreatedUsers { get; set; } = new List<Users>();
        public virtual ICollection<Branch> ManagedBranches { get; set; } = new List<Branch>();
        public virtual ICollection<Orders> Orders { get; set; } = new List<Orders>();
        public virtual ICollection<StockMovement> StockMovements { get; set; } = new List<StockMovement>();
        public virtual ICollection<StockIn> StockIns { get; set; } = new List<StockIn>();
        public virtual ICollection<StockOut> StockOuts { get; set; } = new List<StockOut>();
        public virtual ICollection<Expense> Expenses { get; set; } = new List<Expense>();
        public virtual ICollection<Report> Reports { get; set; } = new List<Report>();
        public virtual ICollection<AuditLog> AuditLogs { get; set; } = new List<AuditLog>();
        public virtual ICollection<Subscription> ApprovedSubscriptions { get; set; } = new List<Subscription>();
    }
}
