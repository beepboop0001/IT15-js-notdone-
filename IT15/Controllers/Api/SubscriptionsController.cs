using IT15.Auth;
using IT15.Data;
using IT15.DTOs;
using IT15.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace IT15.Controllers.Api
{
    [Route("api/[controller]")]
    [ApiController]
    public class SubscriptionsController : ControllerBase
    {
        private readonly CafeDbContext _db;
        public SubscriptionsController(CafeDbContext db) => _db = db;

        [HttpGet]
        [RequireRole("SuperAdmin", "Owner")]
        public async Task<ActionResult<IEnumerable<SubscriptionResponseDto>>> GetAll([FromQuery] string? status = null)
        {
            var cur = HttpContext.GetCurrentUser()!;
            var q = _db.Subscriptions.Include(s => s.Cafe).Include(s => s.SubscriptionPlan).AsNoTracking().AsQueryable();
            if (cur.Role != "SuperAdmin") q = q.Where(s => s.CafeId == cur.CafeId);
            if (!string.IsNullOrEmpty(status)) q = q.Where(s => s.Status == status);
            var items = await q.OrderByDescending(s => s.RequestedAt).ToListAsync();
            return Ok(items.Select(Map));
        }

        [HttpGet("{id}")]
        [RequireRole("SuperAdmin", "Owner")]
        public async Task<ActionResult<SubscriptionResponseDto>> Get(int id)
        {
            var cur = HttpContext.GetCurrentUser()!;
            var e = await _db.Subscriptions.Include(s => s.Cafe).Include(s => s.SubscriptionPlan).FirstOrDefaultAsync(s => s.SubscriptionId == id);
            if (e == null) return NotFound();
            if (cur.Role != "SuperAdmin" && e.CafeId != cur.CafeId) return Forbid();
            return Ok(Map(e));
        }

        /// <summary>SuperAdmin approves or rejects a pending subscription.</summary>
        [HttpPost("{id}/review")]
        [RequireRole("SuperAdmin")]
        public async Task<ActionResult> Review(int id, SubscriptionApprovalDto dto)
        {
            var cur = HttpContext.GetCurrentUser()!;
            var sub = await _db.Subscriptions.Include(s => s.SubscriptionPlan).FirstOrDefaultAsync(s => s.SubscriptionId == id);
            if (sub == null) return NotFound();
            if (sub.Status != "Pending") return BadRequest(new { error = "Only pending subscriptions can be reviewed." });

            sub.ApprovedBy = cur.UserId;
            sub.ApprovedAt = DateTime.UtcNow;

            if (dto.Approved)
            {
                sub.Status = "Active";
                sub.StartDate = DateTime.UtcNow;
                sub.EndDate = DateTime.UtcNow.AddDays(sub.SubscriptionPlan.DurationDays);
                var cafe = await _db.Cafes.FindAsync(sub.CafeId);
                if (cafe != null) cafe.Status = "Active";
                var owner = await _db.Users.FirstOrDefaultAsync(u => u.CafeId == sub.CafeId && u.Role == "Owner");
                if (owner != null) owner.IsActive = true;
                await _db.SaveChangesAsync();
                return Ok(new { message = "Subscription approved. Cafe is now active." });
            }
            else
            {
                sub.Status = "Rejected";
                sub.RejectionReason = dto.RejectionReason;
                var cafe = await _db.Cafes.FindAsync(sub.CafeId);
                if (cafe != null) cafe.Status = "Rejected";
                await _db.SaveChangesAsync();
                return Ok(new { message = "Subscription request rejected." });
            }
        }

        [HttpPost]
        [RequireRole("SuperAdmin")]
        public async Task<ActionResult<SubscriptionResponseDto>> Create(SubscriptionCreateDto dto)
        {
            var e = new Subscription { CafeId = dto.CafeId, PlanId = dto.PlanId, Status = dto.Status, PaymentReference = dto.PaymentReference, StartDate = dto.StartDate, EndDate = dto.EndDate, RequestedAt = DateTime.UtcNow };
            _db.Subscriptions.Add(e);
            await _db.SaveChangesAsync();
            var created = await _db.Subscriptions.Include(s => s.Cafe).Include(s => s.SubscriptionPlan).FirstAsync(s => s.SubscriptionId == e.SubscriptionId);
            return CreatedAtAction(nameof(Get), new { id = e.SubscriptionId }, Map(created));
        }

        [HttpPut("{id}")]
        [RequireRole("SuperAdmin")]
        public async Task<IActionResult> Update(int id, SubscriptionCreateDto dto)
        {
            var cur = HttpContext.GetCurrentUser()!;
            var e = await _db.Subscriptions.Include(s => s.SubscriptionPlan).FirstOrDefaultAsync(s => s.SubscriptionId == id);
            if (e == null) return NotFound();
            
            var oldPlanId = e.PlanId;
            var oldPlan = e.SubscriptionPlan?.PlanName;
            
            e.CafeId = dto.CafeId; e.PlanId = dto.PlanId; e.Status = dto.Status;
            e.PaymentReference = dto.PaymentReference; e.StartDate = dto.StartDate; e.EndDate = dto.EndDate;
            await _db.SaveChangesAsync();

            // Audit log for plan change
            if (oldPlanId != dto.PlanId)
            {
                var newPlan = await _db.SubscriptionPlans.FindAsync(dto.PlanId);
                _db.AuditLogs.Add(new AuditLog
                {
                    UserId = cur.UserId,
                    Action = "UPDATE",
                    TableAffected = "Subscriptions",
                    RecordId = e.SubscriptionId,
                    Description = $"Changed subscription plan from {oldPlan} to {newPlan?.PlanName} for CafeID {e.CafeId}",
                    IpAddress = HttpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown",
                    CreatedAt = DateTime.UtcNow
                });
                await _db.SaveChangesAsync();
            }

            return NoContent();
        }

        [HttpDelete("{id}")]
        [RequireRole("SuperAdmin")]
        public async Task<IActionResult> Delete(int id)
        {
            var e = await _db.Subscriptions.FindAsync(id);
            if (e == null) return NotFound();
            _db.Subscriptions.Remove(e);
            await _db.SaveChangesAsync();
            return NoContent();
        }

        private static SubscriptionResponseDto Map(Subscription e) => new()
        {
            SubscriptionId = e.SubscriptionId, CafeId = e.CafeId, PlanId = e.PlanId,
            Status = e.Status, PaymentReference = e.PaymentReference,
            RequestedAt = e.RequestedAt, StartDate = e.StartDate, EndDate = e.EndDate,
            ApprovedBy = e.ApprovedBy, ApprovedAt = e.ApprovedAt, RejectionReason = e.RejectionReason,
            CafeName = e.Cafe?.Name, PlanName = e.SubscriptionPlan?.PlanName
        };
            /// <summary>
            /// Updates the status of a subscription. 
            /// Only SuperAdmin users can change subscription status.
            /// When status is updated, ApprovedBy and ApprovedAt are automatically set.
            /// </summary>
            /// <remarks>
            /// DATABASE CHANGE: This endpoint updates the Subscriptions table with:
            /// - Status column: new status value from request
            /// - ApprovedBy column: current user's ID
            /// - ApprovedAt column: current UTC timestamp
            /// No schema migration needed - columns already exist in database.
            /// </remarks>
            [HttpPut("{id}/status")]
            [RequireRole("SuperAdmin")]
            public async Task<ActionResult<SubscriptionResponseDto>> UpdateStatus(
                int id,
                [FromBody] UpdateSubscriptionStatusDto dto)
            {
                if (string.IsNullOrWhiteSpace(dto.Status))
                    return BadRequest("Status is required");

                var validStatuses = new[] { "Pending", "Paid", "Expired", "Cancelled" };
                if (!validStatuses.Contains(dto.Status))
                    return BadRequest($"Invalid status. Must be one of: {string.Join(", ", validStatuses)}");

                var subscription = await _db.Subscriptions
                    .Include(s => s.Cafe)
                    .Include(s => s.SubscriptionPlan)
                    .FirstOrDefaultAsync(s => s.SubscriptionId == id);

                if (subscription == null)
                    return NotFound("Subscription not found");

                var currentUser = HttpContext.GetCurrentUser();
                if (currentUser == null)
                    return Unauthorized();

                subscription.Status = dto.Status;
                subscription.ApprovedBy = currentUser.UserId;
                subscription.ApprovedAt = DateTime.UtcNow;

                _db.Subscriptions.Update(subscription);
                await _db.SaveChangesAsync();
                return Ok(Map(subscription));
            }
        }
    }
