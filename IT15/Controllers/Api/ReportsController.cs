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
    public class ReportsController : ControllerBase
    {
        private readonly CafeDbContext _db;
        public ReportsController(CafeDbContext db) => _db = db;

        [HttpGet]
        [RequireRole("SuperAdmin", "Owner", "Manager", "Accountant")]
        public async Task<ActionResult<IEnumerable<ReportResponseDto>>> GetAll()
        {
            var cur = HttpContext.GetCurrentUser()!;
            var q = _db.Reports.AsNoTracking().AsQueryable();
            if (cur.Role != "SuperAdmin") q = q.Where(r => r.CafeId == cur.CafeId);
            var items = await q.OrderByDescending(r => r.GeneratedAt).ToListAsync();
            return Ok(items.Select(Map));
        }

        [HttpGet("{id}")]
        [RequireRole("SuperAdmin", "Owner", "Manager", "Accountant")]
        public async Task<ActionResult<ReportResponseDto>> Get(int id)
        {
            var cur = HttpContext.GetCurrentUser()!;
            var e = await _db.Reports.FindAsync(id);
            if (e == null) return NotFound();
            if (cur.Role != "SuperAdmin" && e.CafeId != cur.CafeId) return Forbid();
            return Ok(Map(e));
        }

        [HttpPost]
        [RequireRole("SuperAdmin", "Owner", "Manager", "Accountant")]
        public async Task<ActionResult<ReportResponseDto>> Create(ReportCreateDto dto)
        {
            var cur = HttpContext.GetCurrentUser()!;
            var cafeId = cur.Role == "SuperAdmin" ? dto.CafeId : cur.CafeId!.Value;
            var e = new Report
            {
                CafeId = cafeId, BranchId = dto.BranchId,
                GeneratedBy = cur.UserId, ReportType = dto.ReportType,
                GeneratedAt = DateTime.UtcNow
            };
            _db.Reports.Add(e);
            await _db.SaveChangesAsync();
            return CreatedAtAction(nameof(Get), new { id = e.ReportId }, Map(e));
        }

        [HttpPut("{id}")]
        [RequireRole("SuperAdmin", "Owner")]
        public async Task<IActionResult> Update(int id, ReportCreateDto dto)
        {
            var cur = HttpContext.GetCurrentUser()!;
            var e = await _db.Reports.FindAsync(id);
            if (e == null) return NotFound();
            if (cur.Role != "SuperAdmin" && e.CafeId != cur.CafeId) return Forbid();
            e.BranchId = dto.BranchId; e.ReportType = dto.ReportType;
            await _db.SaveChangesAsync();
            return NoContent();
        }

        [HttpDelete("{id}")]
        [RequireRole("SuperAdmin", "Owner")]
        public async Task<IActionResult> Delete(int id)
        {
            var cur = HttpContext.GetCurrentUser()!;
            var e = await _db.Reports.FindAsync(id);
            if (e == null) return NotFound();
            if (cur.Role != "SuperAdmin" && e.CafeId != cur.CafeId) return Forbid();
            _db.Reports.Remove(e);
            await _db.SaveChangesAsync();
            return NoContent();
        }

        private static ReportResponseDto Map(Report e) => new()
        {
            ReportId = e.ReportId, CafeId = e.CafeId, BranchId = e.BranchId,
            GeneratedBy = e.GeneratedBy, ReportType = e.ReportType, GeneratedAt = e.GeneratedAt
        };
    }
}
