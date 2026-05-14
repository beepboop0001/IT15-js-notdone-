namespace IT15.DTOs
{
    // ── Users ──
    public class UserResponseDto
    {
        public int UserId { get; set; }
        public int? CafeId { get; set; }
        public int? BranchId { get; set; }
        public string Name { get; set; }
        public string Role { get; set; }
        public string Username { get; set; }
        public string? FirstName { get; set; }
        public string? LastName { get; set; }
        public int? Age { get; set; }
        public string? Sex { get; set; }
        public string? Address { get; set; }
        public string? Email { get; set; }
        public string? Phone { get; set; }
        public bool IsActive { get; set; }
        public DateTime? DeactivatedAt { get; set; }
        public string? DeactivationReason { get; set; }
        public int? CreatedBy { get; set; }
        public DateTime CreatedAt { get; set; }
    }

    public class UserCreateDto
    {
        public int? CafeId { get; set; }
        public int? BranchId { get; set; }
        public string Name { get; set; }
        public string Role { get; set; }
        public string Username { get; set; }
        public string Password { get; set; }
        public string? FirstName { get; set; }
        public string? LastName { get; set; }
        public int? Age { get; set; }
        public string? Sex { get; set; }
        public string? Address { get; set; }
        public string? Email { get; set; }
        public string? Phone { get; set; }
    }

    /// <summary>
    /// Used by Owner to create a Manager account.
    /// </summary>
    public class CreateManagerDto
    {
        public string Name { get; set; }
        public string Username { get; set; }
        public string Password { get; set; }
        public string? FirstName { get; set; }
        public string? LastName { get; set; }
        public int? Age { get; set; }
        public string? Sex { get; set; }
        public string? Address { get; set; }
        public string? Email { get; set; }
        public string? Phone { get; set; }
        public int BranchId { get; set; }
    }

    /// <summary>
    /// Used by Manager to create a Cashier account.
    /// </summary>
    public class CreateCashierDto
    {
        public string Name { get; set; }
        public string Username { get; set; }
        public string Password { get; set; }
        public string? FirstName { get; set; }
        public string? LastName { get; set; }
        public int? Age { get; set; }
        public string? Sex { get; set; }
        public string? Address { get; set; }
        public string? Email { get; set; }
        public string? Phone { get; set; }
    }

    /// <summary>
    /// Used by Owner to create an Accountant account.
    /// </summary>
    public class CreateAccountantDto
    {
        public string Name { get; set; }
        public string Username { get; set; }
        public string Password { get; set; }
        public string? FirstName { get; set; }
        public string? LastName { get; set; }
        public int? Age { get; set; }
        public string? Sex { get; set; }
        public string? Address { get; set; }
        public string? Email { get; set; }
        public string? Phone { get; set; }
    }

    /// <summary>
    /// Employee count info for the frontend to know when to hide/disable "Add Employee".
    /// </summary>
    public class EmployeeLimitDto
    {
        public int CurrentEmployees { get; set; }
        public int MaxEmployees { get; set; }
        public bool CanAddMore => CurrentEmployees < MaxEmployees;
    }

    // ── Login ──
    public class LoginRequestDto
    {
        public string Username { get; set; }
        public string Password { get; set; }
        public string? Role { get; set; } // Optional: for role-specific login validation
    }

    public class LoginResponseDto
    {
        public int UserId { get; set; }
        public string Name { get; set; }
        public string Role { get; set; }
        public int? CafeId { get; set; }
        public int? BranchId { get; set; }
        public string? CafeName { get; set; }
        public string? BranchName { get; set; }
        public bool MustChangePassword { get; set; }
    }

    // ── Password Management ──
    public class ChangePasswordDto
    {
        public string CurrentPassword { get; set; }
        public string NewPassword { get; set; }
    }

    // ── Password Reset ──
    public class ResetPasswordDto
    {
        public string Email { get; set; }
        public string Code { get; set; }
        public string NewPassword { get; set; }
    }

    public class ResetEmployeePasswordDto
    {
        public int UserId { get; set; }
        public string NewPassword { get; set; }
    }

    // ── Email Verification ──
    public class SendVerificationDto
    {
        public string Email { get; set; }
    }

    public class VerifyEmailDto
    {
        public string Email { get; set; }
        public string Code { get; set; }
    }

    // ── AuditLog ──
    public class AuditLogResponseDto
    {
        public int AuditId { get; set; }
        public int UserId { get; set; }
        public string Action { get; set; }
        public string TableAffected { get; set; }
        public int RecordId { get; set; }
        public string Description { get; set; }
        public string IpAddress { get; set; }
        public DateTime CreatedAt { get; set; }
    }

    public class AuditLogCreateDto
    {
        public int UserId { get; set; }
        public string Action { get; set; }
        public string TableAffected { get; set; }
        public int RecordId { get; set; }
        public string Description { get; set; }
        public string IpAddress { get; set; }
    }

    // ── User Deactivation ──
    public class DeactivateUserDto
    {
        public string Reason { get; set; }
        public DateTime DeactivatedAt { get; set; }
    }

    // ── SuperAdmin Management ──
    public class InitializeSuperAdminDto
    {
        public string Name { get; set; }
        public string Username { get; set; }
        public string Password { get; set; }
        public string Email { get; set; }
        public string? Phone { get; set; }
    }

    public class CreateSuperAdminDto
    {
        public string Name { get; set; }
        public string Username { get; set; }
        public string Password { get; set; }
        public string Email { get; set; }
        public string? Phone { get; set; }
    }

    public class SuperAdminDto
    {
        public int UserId { get; set; }
        public string Name { get; set; }
        public string Username { get; set; }
        public string? Email { get; set; }
        public string? Phone { get; set; }
        public bool IsActive { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime? DeactivatedAt { get; set; }
        public string? DeactivationReason { get; set; }
    }

    public class DeactivateSuperAdminDto
    {
        public string Reason { get; set; }
    }
}
