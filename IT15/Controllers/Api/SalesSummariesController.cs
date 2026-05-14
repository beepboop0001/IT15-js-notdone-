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
    public class SalesSummariesController : ControllerBase
    {
        private readonly CafeDbContext _db;
        public SalesSummariesController(CafeDbContext db) => _db = db;

        [HttpGet]
        [RequireRole("SuperAdmin", "Owner", "Manager", "Accountant")]
        public async Task<ActionResult<IEnumerable<SalesSummaryResponseDto>>> GetAll()
        {
            var cur = HttpContext.GetCurrentUser()!;
            var q = _db.SalesSummaries.AsNoTracking().AsQueryable();
            if (cur.Role != "SuperAdmin")
            {
                var branchIds = await GetBranchIds(cur);
                q = q.Where(s => branchIds.Contains(s.BranchId));
            }
            var items = await q.OrderByDescending(s => s.SummaryDate).ToListAsync();
            return Ok(items.Select(Map));
        }

        [HttpGet("{id}")]
        [RequireRole("SuperAdmin", "Owner", "Manager", "Accountant")]
        public async Task<ActionResult<SalesSummaryResponseDto>> Get(int id)
        {
            var cur = HttpContext.GetCurrentUser()!;
            var e = await _db.SalesSummaries.FindAsync(id);
            if (e == null) return NotFound();
            if (cur.Role != "SuperAdmin")
            {
                var branchIds = await GetBranchIds(cur);
                if (!branchIds.Contains(e.BranchId)) return Forbid();
            }
            return Ok(Map(e));
        }

        [HttpPost]
        [RequireRole("SuperAdmin", "Owner", "Manager")]
        public async Task<ActionResult<SalesSummaryResponseDto>> Create(SalesSummaryCreateDto dto)
        {
            var cur = HttpContext.GetCurrentUser()!;
            if (cur.Role != "SuperAdmin")
            {
                var branchIds = await GetBranchIds(cur);
                if (!branchIds.Contains(dto.BranchId)) return Forbid();
            }
            var e = new SalesSummary
            {
                BranchId = dto.BranchId, TotalOrders = dto.TotalOrders,
                TotalSales = dto.TotalSales, SummaryDate = dto.SummaryDate
            };
            _db.SalesSummaries.Add(e);
            await _db.SaveChangesAsync();
            return CreatedAtAction(nameof(Get), new { id = e.SalesId }, Map(e));
        }

        [HttpPut("{id}")]
        [RequireRole("SuperAdmin", "Owner", "Manager")]
        public async Task<IActionResult> Update(int id, SalesSummaryCreateDto dto)
        {
            var cur = HttpContext.GetCurrentUser()!;
            var e = await _db.SalesSummaries.FindAsync(id);
            if (e == null) return NotFound();
            if (cur.Role != "SuperAdmin")
            {
                var branchIds = await GetBranchIds(cur);
                if (!branchIds.Contains(e.BranchId)) return Forbid();
            }
            e.BranchId = dto.BranchId; e.TotalOrders = dto.TotalOrders;
            e.TotalSales = dto.TotalSales; e.SummaryDate = dto.SummaryDate;
            await _db.SaveChangesAsync();
            return NoContent();
        }

        [HttpDelete("{id}")]
        [RequireRole("SuperAdmin", "Owner")]
        public async Task<IActionResult> Delete(int id)
        {
            var cur = HttpContext.GetCurrentUser()!;
            var e = await _db.SalesSummaries.FindAsync(id);
            if (e == null) return NotFound();
            if (cur.Role != "SuperAdmin")
            {
                var branchIds = await GetBranchIds(cur);
                if (!branchIds.Contains(e.BranchId)) return Forbid();
            }
            _db.SalesSummaries.Remove(e);
            await _db.SaveChangesAsync();
            return NoContent();
        }

        private async Task<List<int>> GetBranchIds(IT15.Models.Users user)
        {
            if (user.Role == "Manager") return user.BranchId.HasValue ? new() { user.BranchId.Value } : new();
            return await _db.Branches.Where(b => b.CafeId == user.CafeId).Select(b => b.BranchId).ToListAsync();
        }

        private static SalesSummaryResponseDto Map(SalesSummary e) => new()
        {
            SalesId = e.SalesId, BranchId = e.BranchId,
            TotalOrders = e.TotalOrders, TotalSales = e.TotalSales, SummaryDate = e.SummaryDate
        };
    }
}
