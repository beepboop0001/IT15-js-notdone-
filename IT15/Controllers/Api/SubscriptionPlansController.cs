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
    public class SubscriptionPlansController : ControllerBase
    {
        private readonly CafeDbContext _db;
        public SubscriptionPlansController(CafeDbContext db) => _db = db;

        /// <summary>
        /// Public catalog: active (non-archived) plans only. Same list as café registration —
        /// keep in sync with <see cref="GetAllForAdmin"/> by filtering <c>!IsArchived</c> here only.
        /// </summary>
        [HttpGet]
        public async Task<ActionResult<IEnumerable<SubscriptionPlanResponseDto>>> GetAll()
        {
            var items = await _db.SubscriptionPlans
                .Where(p => !p.IsArchived)
                .AsNoTracking()
                .OrderBy(p => p.PlanName)
                .ToListAsync();
            return Ok(items.Select(Map));
        }

        /// <summary>SuperAdmin: all plans including archived (platform admin UI).</summary>
        [HttpGet("all")]
        [RequireRole("SuperAdmin")]
        public async Task<ActionResult<IEnumerable<SubscriptionPlanResponseDto>>> GetAllForAdmin()
        {
            var items = await _db.SubscriptionPlans
                .AsNoTracking()
                .OrderBy(p => p.IsArchived)
                .ThenBy(p => p.PlanName)
                .ToListAsync();
            return Ok(items.Select(Map));
        }

        [HttpGet("{id}")]
        public async Task<ActionResult<SubscriptionPlanResponseDto>> Get(int id)
        {
            var e = await _db.SubscriptionPlans.FindAsync(id);
            if (e == null || e.IsArchived) return NotFound();
            return Ok(Map(e));
        }

        [HttpPost]
        [RequireRole("SuperAdmin")]
        public async Task<ActionResult<SubscriptionPlanResponseDto>> Create(SubscriptionPlanCreateDto dto)
        {
            var e = new SubscriptionPlan
            {
                PlanName = dto.PlanName, Price = dto.Price,
                DurationDays = dto.DurationDays, Features = dto.Features,
                MaxEmployees = dto.MaxEmployees, MaxBranches = dto.MaxBranches,
                IsArchived = false,
                ArchivedAt = null
            };
            _db.SubscriptionPlans.Add(e);
            await _db.SaveChangesAsync();
            return CreatedAtAction(nameof(Get), new { id = e.PlanId }, Map(e));
        }

        [HttpPut("{id}")]
        [RequireRole("SuperAdmin")]
        public async Task<IActionResult> Update(int id, SubscriptionPlanCreateDto dto)
        {
            var e = await _db.SubscriptionPlans.FindAsync(id);
            if (e == null) return NotFound();
            if (e.IsArchived)
                return BadRequest(new { error = "Cannot edit an archived plan." });
            e.PlanName = dto.PlanName; e.Price = dto.Price;
            e.DurationDays = dto.DurationDays; e.Features = dto.Features;
            e.MaxEmployees = dto.MaxEmployees; e.MaxBranches = dto.MaxBranches;
            await _db.SaveChangesAsync();
            return NoContent();
        }

        [HttpDelete("{id}")]
        [RequireRole("SuperAdmin")]
        public async Task<IActionResult> Delete(int id)
        {
            var e = await _db.SubscriptionPlans.FindAsync(id);
            if (e == null) return NotFound();
            if (e.IsArchived) return BadRequest("Plan is already archived.");

            // Soft delete: archive instead of removing
            e.IsArchived = true;
            e.ArchivedAt = DateTime.UtcNow;
            await _db.SaveChangesAsync();
            return NoContent();
        }

        private static SubscriptionPlanResponseDto Map(SubscriptionPlan e) => new()
        {
            PlanId = e.PlanId, PlanName = e.PlanName, Price = e.Price,
            DurationDays = e.DurationDays, Features = e.Features,
            MaxEmployees = e.MaxEmployees, MaxBranches = e.MaxBranches,
            IsArchived = e.IsArchived, ArchivedAt = e.ArchivedAt
        };
    }
}
