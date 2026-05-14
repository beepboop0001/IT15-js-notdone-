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
    public class CafesController : ControllerBase
    {
        private readonly CafeDbContext _db;
        public CafesController(CafeDbContext db) => _db = db;

        // ────────────────────────────────────────────
        // PUBLIC: Subscription Request Flow
        // ────────────────────────────────────────────

        /// <summary>
        /// A prospective Cafe Owner submits a subscription request.
        /// Creates the Cafe (status=Active), the Owner user (active), and an Active subscription with dates.
        /// Email must be verified before calling this endpoint.
        /// Password must be strong (uppercase, lowercase, number, special character).
        /// </summary>
        [HttpPost("request")]
        public async Task<ActionResult> SubmitSubscriptionRequest(CafeSubscriptionRequestDto dto)
        {
            // Validate email was verified
            var emailVerified = await _db.EmailVerifications
                .AnyAsync(v => v.Email == dto.ContactEmail && v.IsVerified);
            if (!emailVerified)
                return BadRequest(new { error = "Email must be verified before registration." });

            // Validate strong password for Cafe Owner
            if (!PasswordValidator.IsStrongPassword(dto.Password))
                return BadRequest(new { error = PasswordValidator.GetPasswordRequirementsMessage() });

            // Validate plan exists
            var plan = await _db.SubscriptionPlans.FindAsync(dto.PlanId);
            if (plan == null || plan.IsArchived)
                return BadRequest(new { error = "Invalid or discontinued subscription plan." });

            // Check username uniqueness
            var usernameExists = await _db.Users.AnyAsync(u => u.Username == dto.Username);
            if (usernameExists)
                return Conflict(new { error = "Username already taken." });

            // Create the Cafe (Active immediately)
            var cafe = new Cafe
            {
                Name = dto.CafeName,
                Address = dto.BusinessAddress,
                OwnerName = dto.OwnerName,
                ContactEmail = dto.ContactEmail,
                ContactPhone = dto.ContactPhone,
                Status = "Active", // Auto-approved
                CreatedAt = DateTime.UtcNow
            };
            _db.Cafes.Add(cafe);
            await _db.SaveChangesAsync();

            // Create the Owner user (Active immediately)
            var owner = new Users
            {
                CafeId = cafe.CafeId,
                Name = dto.OwnerName,
                Role = "Owner",
                Username = dto.Username,
                Password = PasswordHasher.HashPassword(dto.Password),
                Email = dto.ContactEmail,
                Phone = dto.ContactPhone,
                IsActive = true, // Active immediately
                MustChangePassword = false, // Owner set their own strong password
                CreatedAt = DateTime.UtcNow
            };
            _db.Users.Add(owner);

            // Create the Subscription (Active with dates)
            var startDate = DateTime.UtcNow;
            var endDate = startDate.AddDays(plan.DurationDays);
            
            var subscription = new Subscription
            {
                CafeId = cafe.CafeId,
                PlanId = dto.PlanId,
                Status = "Active", // Auto-approved
                RequestedAt = DateTime.UtcNow,
                StartDate = startDate,
                EndDate = endDate,
                ApprovedBy = null, // Auto-approved, no admin action needed
                ApprovedAt = DateTime.UtcNow
            };
            _db.Subscriptions.Add(subscription);

            await _db.SaveChangesAsync();

            return Ok(new
            {
                message = "Cafe account created successfully. You can now sign in.",
                cafeId = cafe.CafeId,
                subscriptionId = subscription.SubscriptionId,
                userId = owner.UserId
            });
        }

        // ────────────────────────────────────────────
        // SUPER ADMIN: View all cafes & pending requests
        // ────────────────────────────────────────────

        /// <summary>
        /// SuperAdmin: Get all cafes (with optional status filter).
        /// </summary>
        [HttpGet]
        [RequireRole("SuperAdmin")]
        public async Task<ActionResult<IEnumerable<CafeResponseDto>>> GetAll([FromQuery] string? status = null)
        {
            var query = _db.Cafes.AsNoTracking().AsQueryable();
            if (!string.IsNullOrEmpty(status))
                query = query.Where(c => c.Status == status);

            var items = await query
                .Select(e => new CafeResponseDto
                {
                    CafeId = e.CafeId,
                    Name = e.Name,
                    Address = e.Address,
                    OwnerName = e.OwnerName,
                    ContactEmail = e.ContactEmail,
                    ContactPhone = e.ContactPhone,
                    Status = e.Status,
                    CreatedAt = e.CreatedAt
                })
                .OrderByDescending(c => c.CreatedAt)
                .ToListAsync();
            return Ok(items);
        }

        /// <summary>
        /// SuperAdmin or Owner: Get a single cafe by ID.
        /// Owner can only see their own cafe.
        /// </summary>
        [HttpGet("{id}")]
        [RequireRole("SuperAdmin", "Owner", "Manager", "Cashier", "Accountant")]
        public async Task<ActionResult<CafeResponseDto>> Get(int id)
        {
            var currentUser = HttpContext.GetCurrentUser()!;

            // Tenant isolation: non-SuperAdmin can only see their own cafe
            if (currentUser.Role != "SuperAdmin" && currentUser.CafeId != id)
                return Forbid();

            var e = await _db.Cafes.FindAsync(id);
            if (e == null) return NotFound();
            return Ok(new CafeResponseDto
            {
                CafeId = e.CafeId,
                Name = e.Name,
                Address = e.Address,
                OwnerName = e.OwnerName,
                ContactEmail = e.ContactEmail,
                ContactPhone = e.ContactPhone,
                Status = e.Status,
                CreatedAt = e.CreatedAt
            });
        }

        [HttpPost]
        [RequireRole("SuperAdmin")]
        public async Task<ActionResult<CafeResponseDto>> Create(CafeCreateDto dto)
        {
            var e = new Cafe
            {
                Name = dto.Name,
                Address = dto.Address,
                Status = "Active",
                CreatedAt = DateTime.UtcNow
            };
            _db.Cafes.Add(e);
            await _db.SaveChangesAsync();
            var resp = new CafeResponseDto
            {
                CafeId = e.CafeId,
                Name = e.Name,
                Address = e.Address,
                Status = e.Status,
                CreatedAt = e.CreatedAt
            };
            return CreatedAtAction(nameof(Get), new { id = e.CafeId }, resp);
        }

        [HttpPut("{id}")]
        [RequireRole("SuperAdmin", "Owner")]
        public async Task<IActionResult> Update(int id, CafeCreateDto dto)
        {
            var currentUser = HttpContext.GetCurrentUser()!;
            if (currentUser.Role != "SuperAdmin" && currentUser.CafeId != id)
                return Forbid();

            var e = await _db.Cafes.FindAsync(id);
            if (e == null) return NotFound();
            e.Name = dto.Name;
            e.Address = dto.Address;
            await _db.SaveChangesAsync();
            return NoContent();
        }

        [HttpDelete("{id}")]
        [RequireRole("SuperAdmin")]
        public async Task<IActionResult> Delete(int id)
        {
            var e = await _db.Cafes.FindAsync(id);
            if (e == null) return NotFound();
            _db.Cafes.Remove(e);
            try { await _db.SaveChangesAsync(); }
            catch (DbUpdateException) { return Conflict("Cannot delete: related records exist."); }
            return NoContent();
        }
    }
}
