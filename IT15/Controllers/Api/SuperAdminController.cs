using IT15.Auth;
using IT15.Data;
using IT15.DTOs;
using IT15.Models;
using IT15.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace IT15.Controllers.Api
{
    [Route("api/[controller]")]
    [ApiController]
    public class SuperAdminController : ControllerBase
    {
        private readonly CafeDbContext _db;
        private readonly AuditLogService _auditLog;

        public SuperAdminController(CafeDbContext db, AuditLogService auditLog)
        {
            _db = db;
            _auditLog = auditLog;
        }

        /// <summary>
        /// FIRST-TIME SETUP ONLY: Create the initial SuperAdmin account.
        /// This endpoint only works when NO SuperAdmin accounts exist in the system.
        /// After the first SuperAdmin is created, this endpoint will return 403 Forbidden.
        /// </summary>
        [HttpPost("initialize")]
        public async Task<ActionResult> InitializeFirstSuperAdmin(InitializeSuperAdminDto dto)
        {
            // Check if any SuperAdmin already exists
            var existingSuperAdmin = await _db.Users.AnyAsync(u => u.Role == "SuperAdmin");
            if (existingSuperAdmin)
            {
                return StatusCode(403, new { error = "System already initialized. SuperAdmin accounts already exist." });
            }

            // Validate strong password
            if (!PasswordValidator.IsStrongPassword(dto.Password))
            {
                return BadRequest(new { error = PasswordValidator.GetPasswordRequirementsMessage() });
            }

            // Check username uniqueness
            var usernameExists = await _db.Users.AnyAsync(u => u.Username == dto.Username);
            if (usernameExists)
            {
                return Conflict(new { error = "Username already taken." });
            }

            // Create the first SuperAdmin
            var superAdmin = new Users
            {
                CafeId = null,
                BranchId = null,
                Name = dto.Name,
                Role = "SuperAdmin",
                Username = dto.Username,
                Password = PasswordHasher.HashPassword(dto.Password),
                Email = dto.Email,
                Phone = dto.Phone,
                IsActive = true,
                MustChangePassword = false, // They set their own strong password
                CreatedAt = DateTime.UtcNow
            };

            _db.Users.Add(superAdmin);
            await _db.SaveChangesAsync();

            // Log the initialization
            var ipAddress = HttpContext.Connection.RemoteIpAddress?.ToString() ?? "Unknown";
            await _auditLog.LogAuthenticationAsync(
                superAdmin.UserId,
                "SuperAdmin Initialized",
                "First SuperAdmin account created during system initialization",
                ipAddress,
                dto.Username
            );

            return Ok(new
            {
                message = "System initialized successfully. You can now sign in as SuperAdmin.",
                userId = superAdmin.UserId,
                username = superAdmin.Username
            });
        }

        /// <summary>
        /// Check if the system needs initialization (no SuperAdmin exists).
        /// </summary>
        [HttpGet("needs-initialization")]
        public async Task<ActionResult<bool>> NeedsInitialization()
        {
            var hasSuperAdmin = await _db.Users.AnyAsync(u => u.Role == "SuperAdmin");
            return Ok(new { needsInitialization = !hasSuperAdmin });
        }

        /// <summary>
        /// SuperAdmin: Get all SuperAdmin accounts.
        /// </summary>
        [HttpGet]
        [RequireRole("SuperAdmin")]
        public async Task<ActionResult<IEnumerable<SuperAdminDto>>> GetAllSuperAdmins()
        {
            var superAdmins = await _db.Users
                .Where(u => u.Role == "SuperAdmin")
                .OrderBy(u => u.CreatedAt)
                .Select(u => new SuperAdminDto
                {
                    UserId = u.UserId,
                    Name = u.Name,
                    Username = u.Username,
                    Email = u.Email,
                    Phone = u.Phone,
                    IsActive = u.IsActive,
                    CreatedAt = u.CreatedAt,
                    DeactivatedAt = u.DeactivatedAt,
                    DeactivationReason = u.DeactivationReason
                })
                .ToListAsync();

            return Ok(superAdmins);
        }

        /// <summary>
        /// SuperAdmin: Create a backup SuperAdmin account.
        /// This allows creating additional SuperAdmin accounts for redundancy.
        /// </summary>
        [HttpPost]
        [RequireRole("SuperAdmin")]
        public async Task<ActionResult<SuperAdminDto>> CreateBackupSuperAdmin(CreateSuperAdminDto dto)
        {
            var currentUser = HttpContext.GetCurrentUser();
            if (currentUser == null)
                return Unauthorized();

            // Validate strong password
            if (!PasswordValidator.IsStrongPassword(dto.Password))
            {
                return BadRequest(new { error = PasswordValidator.GetPasswordRequirementsMessage() });
            }

            // Check username uniqueness
            var usernameExists = await _db.Users.AnyAsync(u => u.Username == dto.Username);
            if (usernameExists)
            {
                return Conflict(new { error = "Username already taken." });
            }

            // Create the backup SuperAdmin
            var superAdmin = new Users
            {
                CafeId = null,
                BranchId = null,
                Name = dto.Name,
                Role = "SuperAdmin",
                Username = dto.Username,
                Password = PasswordHasher.HashPassword(dto.Password),
                Email = dto.Email,
                Phone = dto.Phone,
                IsActive = true,
                MustChangePassword = false, // They set their own strong password
                CreatedBy = currentUser.UserId,
                CreatedAt = DateTime.UtcNow
            };

            _db.Users.Add(superAdmin);
            await _db.SaveChangesAsync();

            // Log the creation
            var ipAddress = HttpContext.Connection.RemoteIpAddress?.ToString() ?? "Unknown";
            await _auditLog.LogSystemChangeAsync(
                currentUser.UserId,
                "Create SuperAdmin",
                "Users",
                superAdmin.UserId,
                $"Created backup SuperAdmin account: {superAdmin.Username}",
                ipAddress
            );

            return CreatedAtAction(nameof(GetAllSuperAdmins), new
            {
                UserId = superAdmin.UserId,
                Name = superAdmin.Name,
                Username = superAdmin.Username,
                Email = superAdmin.Email,
                Phone = superAdmin.Phone,
                IsActive = superAdmin.IsActive,
                CreatedAt = superAdmin.CreatedAt
            });
        }

        /// <summary>
        /// SuperAdmin: Deactivate another SuperAdmin account (cannot deactivate yourself).
        /// This is used when an account is compromised or no longer needed.
        /// </summary>
        [HttpPost("{id}/deactivate")]
        [RequireRole("SuperAdmin")]
        public async Task<ActionResult> DeactivateSuperAdmin(int id, DeactivateSuperAdminDto dto)
        {
            var currentUser = HttpContext.GetCurrentUser();
            if (currentUser == null)
                return Unauthorized();

            // Cannot deactivate yourself
            if (id == currentUser.UserId)
            {
                return BadRequest(new { error = "You cannot deactivate your own account. Use another SuperAdmin account to deactivate this one." });
            }

            var superAdmin = await _db.Users.FindAsync(id);
            if (superAdmin == null)
                return NotFound(new { error = "SuperAdmin account not found." });

            if (superAdmin.Role != "SuperAdmin")
                return BadRequest(new { error = "This account is not a SuperAdmin." });

            if (!superAdmin.IsActive)
                return BadRequest(new { error = "This account is already deactivated." });

            // Check if this is the last active SuperAdmin
            var activeSuperAdminCount = await _db.Users.CountAsync(u => u.Role == "SuperAdmin" && u.IsActive);
            if (activeSuperAdminCount <= 1)
            {
                return BadRequest(new { error = "Cannot deactivate the last active SuperAdmin account. Create a backup account first." });
            }

            // Deactivate the account
            superAdmin.IsActive = false;
            superAdmin.DeactivatedAt = DateTime.UtcNow;
            superAdmin.DeactivationReason = dto.Reason;
            await _db.SaveChangesAsync();

            // Log the deactivation
            var ipAddress = HttpContext.Connection.RemoteIpAddress?.ToString() ?? "Unknown";
            await _auditLog.LogSystemChangeAsync(
                currentUser.UserId,
                "Deactivate SuperAdmin",
                "Users",
                superAdmin.UserId,
                $"Deactivated SuperAdmin account: {superAdmin.Username}. Reason: {dto.Reason}",
                ipAddress
            );

            return Ok(new { message = "SuperAdmin account deactivated successfully." });
        }

        /// <summary>
        /// SuperAdmin: Reactivate a deactivated SuperAdmin account.
        /// </summary>
        [HttpPost("{id}/reactivate")]
        [RequireRole("SuperAdmin")]
        public async Task<ActionResult> ReactivateSuperAdmin(int id)
        {
            var currentUser = HttpContext.GetCurrentUser();
            if (currentUser == null)
                return Unauthorized();

            var superAdmin = await _db.Users.FindAsync(id);
            if (superAdmin == null)
                return NotFound(new { error = "SuperAdmin account not found." });

            if (superAdmin.Role != "SuperAdmin")
                return BadRequest(new { error = "This account is not a SuperAdmin." });

            if (superAdmin.IsActive)
                return BadRequest(new { error = "This account is already active." });

            // Reactivate the account
            superAdmin.IsActive = true;
            superAdmin.DeactivatedAt = null;
            superAdmin.DeactivationReason = null;
            await _db.SaveChangesAsync();

            // Log the reactivation
            var ipAddress = HttpContext.Connection.RemoteIpAddress?.ToString() ?? "Unknown";
            await _auditLog.LogSystemChangeAsync(
                currentUser.UserId,
                "Reactivate SuperAdmin",
                "Users",
                superAdmin.UserId,
                $"Reactivated SuperAdmin account: {superAdmin.Username}",
                ipAddress
            );

            return Ok(new { message = "SuperAdmin account reactivated successfully." });
        }
    }
}
