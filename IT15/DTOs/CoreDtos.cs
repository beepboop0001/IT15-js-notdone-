namespace IT15.DTOs
{
    // ── Cafe ──
    public class CafeResponseDto
    {
        public int CafeId { get; set; }
        public string? Name { get; set; }
        public string? Address { get; set; }
        public string? OwnerName { get; set; }
        public string? ContactEmail { get; set; }
        public string? ContactPhone { get; set; }
        public string? Status { get; set; }
        public DateTime CreatedAt { get; set; }
    }

    public class CafeCreateDto
    {
        public string? Name { get; set; }
        public string? Address { get; set; }
    }

    /// <summary>
    /// Used by a Cafe Owner to request a new subscription (register a cafe).
    /// </summary>
    public class CafeSubscriptionRequestDto
    {
        public string CafeName { get; set; }
        public string OwnerName { get; set; }
        public string ContactEmail { get; set; }
        public string? ContactPhone { get; set; }
        public string BusinessAddress { get; set; }
        public int PlanId { get; set; }
        // Owner login credentials
        public string Username { get; set; }
        public string Password { get; set; }
    }

    // ── Branch ──
    public class BranchResponseDto
    {
        public int BranchId { get; set; }
        public int CafeId { get; set; }
        public string Name { get; set; }
        public string? ManagerName { get; set; }
        public int? ManagerId { get; set; }
        public bool IsActive { get; set; }
        public DateTime? DeactivatedAt { get; set; }
        public string? DeactivationReason { get; set; }
        public DateTime CreatedAt { get; set; }
        public List<BranchManagerDto>? Managers { get; set; }
    }

    public class BranchManagerDto
    {
        public int UserId { get; set; }
        public string Name { get; set; }
        public DateTime CreatedAt { get; set; }
    }

    public class BranchCreateDto
    {
        public int CafeId { get; set; }
        public string Name { get; set; }
        public string? ManagerName { get; set; }
        public int? ManagerId { get; set; }
    }

    public class DeactivateRequestDto
    {
        public string Reason { get; set; }
    }
}
