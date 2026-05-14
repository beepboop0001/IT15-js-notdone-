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
    public class BranchesController : ControllerBase
    {
        private readonly CafeDbContext _db;
        public BranchesController(CafeDbContext db) => _db = db;

        /// <summary>Get branches. Tenant-isolated: each role sees only their cafe's branches.</summary>
        [HttpGet]
        [RequireRole("SuperAdmin", "Owner", "Manager", "Cashier", "Accountant")]
        public async Task<ActionResult<IEnumerable<BranchResponseDto>>> GetAll()
        {
            var cur = HttpContext.GetCurrentUser()!;
            var q = _db.Branches.Include(b => b.Manager).Include(b => b.Users).AsNoTracking().AsQueryable();

            if (cur.Role != "SuperAdmin")
                q = q.Where(b => b.CafeId == cur.CafeId);

            // Manager/Cashier only see their own branch
            if (cur.Role == "Manager" || cur.Role == "Cashier")
                q = q.Where(b => b.BranchId == cur.BranchId);

            var items = await q.ToListAsync();
            return Ok(items.Select(Map));
        }

        [HttpGet("{id}")]
        [RequireRole("SuperAdmin", "Owner", "Manager", "Cashier", "Accountant")]
        public async Task<ActionResult<BranchResponseDto>> Get(int id)
        {
            var cur = HttpContext.GetCurrentUser()!;
            var e = await _db.Branches.Include(b => b.Manager).FirstOrDefaultAsync(b => b.BranchId == id);
            if (e == null) return NotFound();
            if (cur.Role != "SuperAdmin" && e.CafeId != cur.CafeId) return Forbid();
            return Ok(Map(e));
        }

        /// <summary>Owner creates a branch (checks MaxBranches limit).</summary>
        [HttpPost]
        [RequireRole("SuperAdmin", "Owner")]
        public async Task<ActionResult<BranchResponseDto>> Create(BranchCreateDto dto)
        {
            var cur = HttpContext.GetCurrentUser()!;

            // For Owner: enforce CafeId and check branch limit
            int cafeId = cur.Role == "Owner" ? cur.CafeId!.Value : dto.CafeId;

            if (cur.Role == "Owner")
            {
                var sub = await _db.Subscriptions.Include(s => s.SubscriptionPlan)
                    .FirstOrDefaultAsync(s => s.CafeId == cafeId && s.Status == "Active");
                if (sub == null) return BadRequest(new { error = "No active subscription." });

                var branchCount = await _db.Branches.CountAsync(b => b.CafeId == cafeId);
                if (branchCount >= sub.SubscriptionPlan.MaxBranches)
                    return new ObjectResult(new { error = "Branch limit reached for your subscription plan." }) { StatusCode = 403 };
            }

            var e = new Branch
            {
                CafeId = cafeId,
                Name = dto.Name,
                ManagerName = dto.ManagerName,
                ManagerId = dto.ManagerId,
                CreatedAt = DateTime.UtcNow
            };
            _db.Branches.Add(e);
            await _db.SaveChangesAsync();
            return CreatedAtAction(nameof(Get), new { id = e.BranchId }, Map(e));
        }

        [HttpPut("{id}")]
        [RequireRole("SuperAdmin", "Owner")]
        public async Task<IActionResult> Update(int id, BranchCreateDto dto)
        {
            var cur = HttpContext.GetCurrentUser()!;
            var e = await _db.Branches.FindAsync(id);
            if (e == null) return NotFound();
            if (cur.Role == "Owner" && e.CafeId != cur.CafeId) return Forbid();

            e.Name = dto.Name;
            e.ManagerName = dto.ManagerName;
            e.ManagerId = dto.ManagerId;
            await _db.SaveChangesAsync();
            return NoContent();
        }

        [HttpDelete("{id}")]
        [RequireRole("SuperAdmin", "Owner")]
        public async Task<IActionResult> Delete(int id)
        {
            var cur = HttpContext.GetCurrentUser()!;
            var e = await _db.Branches.FindAsync(id);
            if (e == null) return NotFound();
            if (cur.Role == "Owner" && e.CafeId != cur.CafeId) return Forbid();
            _db.Branches.Remove(e);
            try { await _db.SaveChangesAsync(); }
            catch (DbUpdateException) { return Conflict("Cannot delete: related records exist."); }
            return NoContent();
        }

        /// <summary>Deactivate a branch with reason.</summary>
        [HttpPut("{id}/deactivate")]
        [RequireRole("SuperAdmin", "Owner")]
        public async Task<IActionResult> Deactivate(int id, [FromBody] DeactivateRequestDto dto)
        {
            var cur = HttpContext.GetCurrentUser()!;
            var e = await _db.Branches.FindAsync(id);
            if (e == null) return NotFound();
            if (cur.Role == "Owner" && e.CafeId != cur.CafeId) return Forbid();

            e.IsActive = false;
            e.DeactivatedAt = DateTime.UtcNow;
            e.DeactivationReason = dto.Reason;
            await _db.SaveChangesAsync();
            return NoContent();
        }

        /// <summary>Reactivate a branch.</summary>
        [HttpPut("{id}/activate")]
        [RequireRole("SuperAdmin", "Owner")]
        public async Task<IActionResult> Activate(int id)
        {
            var cur = HttpContext.GetCurrentUser()!;
            var e = await _db.Branches.FindAsync(id);
            if (e == null) return NotFound();
            if (cur.Role == "Owner" && e.CafeId != cur.CafeId) return Forbid();

            e.IsActive = true;
            e.DeactivatedAt = null;
            e.DeactivationReason = null;
            await _db.SaveChangesAsync();
            return NoContent();
        }

        private static BranchResponseDto Map(Branch e) => new()
        {
            BranchId = e.BranchId, CafeId = e.CafeId, Name = e.Name,
            ManagerName = e.Manager?.Name ?? e.ManagerName,
            ManagerId = e.ManagerId,
            IsActive = e.IsActive, DeactivatedAt = e.DeactivatedAt,
            DeactivationReason = e.DeactivationReason, CreatedAt = e.CreatedAt,
            Managers = e.Users?
                .Where(u => u.Role == "Manager" && u.IsActive)
                .Select(u => new BranchManagerDto
                {
                    UserId = u.UserId,
                    Name = u.Name,
                    CreatedAt = u.CreatedAt
                })
                .ToList()
        };
    }
}
