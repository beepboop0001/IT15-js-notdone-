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
    public class ExpensesController : ControllerBase
    {
        private readonly CafeDbContext _db;
        public ExpensesController(CafeDbContext db) => _db = db;

        [HttpGet]
        [RequireRole("SuperAdmin", "Owner", "Manager", "Accountant")]
        public async Task<ActionResult<IEnumerable<ExpenseResponseDto>>> GetAll()
        {
            var cur = HttpContext.GetCurrentUser()!;
            var q = _db.Expenses.Include(e => e.Branch).AsNoTracking().AsQueryable();

            if (cur.Role != "SuperAdmin")
            {
                var branchIds = await GetBranchIds(cur);
                q = q.Where(e => branchIds.Contains(e.BranchId));
            }

            var items = await q.OrderByDescending(e => e.ExpenseDate).ToListAsync();
            return Ok(items.Select(Map));
        }

        [HttpGet("{id}")]
        [RequireRole("SuperAdmin", "Owner", "Manager", "Accountant")]
        public async Task<ActionResult<ExpenseResponseDto>> Get(int id)
        {
            var cur = HttpContext.GetCurrentUser()!;
            var e = await _db.Expenses.FindAsync(id);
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
        public async Task<ActionResult<ExpenseResponseDto>> Create(ExpenseCreateDto dto)
        {
            var cur = HttpContext.GetCurrentUser()!;
            if (cur.Role != "SuperAdmin")
            {
                var branchIds = await GetBranchIds(cur);
                if (!branchIds.Contains(dto.BranchId)) return Forbid();
            }

            var e = new Expense
            {
                BranchId = dto.BranchId, RecordedBy = dto.RecordedBy,
                Category = dto.Category, Amount = dto.Amount,
                Description = dto.Description, ExpenseDate = dto.ExpenseDate
            };
            _db.Expenses.Add(e);
            await _db.SaveChangesAsync();
            return CreatedAtAction(nameof(Get), new { id = e.ExpenseId }, Map(e));
        }

        [HttpPut("{id}")]
        [RequireRole("SuperAdmin", "Owner", "Manager")]
        public async Task<IActionResult> Update(int id, ExpenseCreateDto dto)
        {
            var cur = HttpContext.GetCurrentUser()!;
            var e = await _db.Expenses.FindAsync(id);
            if (e == null) return NotFound();
            if (cur.Role != "SuperAdmin")
            {
                var branchIds = await GetBranchIds(cur);
                if (!branchIds.Contains(e.BranchId)) return Forbid();
            }
            e.BranchId = dto.BranchId; e.RecordedBy = dto.RecordedBy;
            e.Category = dto.Category; e.Amount = dto.Amount;
            e.Description = dto.Description; e.ExpenseDate = dto.ExpenseDate;
            await _db.SaveChangesAsync();
            return NoContent();
        }

        [HttpDelete("{id}")]
        [RequireRole("SuperAdmin", "Owner", "Manager")]
        public async Task<IActionResult> Delete(int id)
        {
            var cur = HttpContext.GetCurrentUser()!;
            var e = await _db.Expenses.FindAsync(id);
            if (e == null) return NotFound();
            if (cur.Role != "SuperAdmin")
            {
                var branchIds = await GetBranchIds(cur);
                if (!branchIds.Contains(e.BranchId)) return Forbid();
            }
            _db.Expenses.Remove(e);
            await _db.SaveChangesAsync();
            return NoContent();
        }

        private async Task<List<int>> GetBranchIds(IT15.Models.Users user)
        {
            if (user.Role == "Manager") return user.BranchId.HasValue ? new() { user.BranchId.Value } : new();
            return await _db.Branches.Where(b => b.CafeId == user.CafeId).Select(b => b.BranchId).ToListAsync();
        }

        private static ExpenseResponseDto Map(Expense e) => new()
        {
            ExpenseId = e.ExpenseId, BranchId = e.BranchId, RecordedBy = e.RecordedBy,
            Category = e.Category, Amount = e.Amount,
            Description = e.Description, ExpenseDate = e.ExpenseDate,
            BranchName = e.Branch?.Name
        };
    }
}
