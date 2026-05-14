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
    public class FinancialTransactionsController : ControllerBase
    {
        private readonly CafeDbContext _db;
        public FinancialTransactionsController(CafeDbContext db) => _db = db;

        [HttpGet]
        [RequireRole("SuperAdmin", "Owner", "Manager", "Accountant")]
        public async Task<ActionResult<IEnumerable<FinancialTransactionResponseDto>>> GetAll()
        {
            var cur = HttpContext.GetCurrentUser()!;
            var q = _db.FinancialTransactions.Include(t => t.Branch).AsNoTracking().AsQueryable();
            if (cur.Role != "SuperAdmin")
            {
                var branchIds = await GetBranchIds(cur);
                q = q.Where(t => branchIds.Contains(t.BranchId));
            }
            var items = await q.OrderByDescending(t => t.TransactionDate).ToListAsync();
            return Ok(items.Select(Map));
        }

        [HttpGet("{id}")]
        [RequireRole("SuperAdmin", "Owner", "Manager", "Accountant")]
        public async Task<ActionResult<FinancialTransactionResponseDto>> Get(int id)
        {
            var cur = HttpContext.GetCurrentUser()!;
            var e = await _db.FinancialTransactions.FindAsync(id);
            if (e == null) return NotFound();
            if (cur.Role != "SuperAdmin")
            {
                var branchIds = await GetBranchIds(cur);
                if (!branchIds.Contains(e.BranchId)) return Forbid();
            }
            return Ok(Map(e));
        }

        [HttpPost]
        [RequireRole("SuperAdmin", "Owner", "Manager", "Cashier")]
        public async Task<ActionResult<FinancialTransactionResponseDto>> Create(FinancialTransactionCreateDto dto)
        {
            var cur = HttpContext.GetCurrentUser()!;
            if (cur.Role != "SuperAdmin")
            {
                var branchIds = await GetBranchIds(cur);
                if (!branchIds.Contains(dto.BranchId)) return Forbid();
            }
            var e = new FinancialTransaction
            {
                BranchId = dto.BranchId, OrderId = dto.OrderId, Type = dto.Type,
                Amount = dto.Amount, Description = dto.Description, TransactionDate = dto.TransactionDate
            };
            _db.FinancialTransactions.Add(e);
            await _db.SaveChangesAsync();
            return CreatedAtAction(nameof(Get), new { id = e.TransactionId }, Map(e));
        }

        [HttpPut("{id}")]
        [RequireRole("SuperAdmin", "Owner", "Manager")]
        public async Task<IActionResult> Update(int id, FinancialTransactionCreateDto dto)
        {
            var cur = HttpContext.GetCurrentUser()!;
            var e = await _db.FinancialTransactions.FindAsync(id);
            if (e == null) return NotFound();
            if (cur.Role != "SuperAdmin")
            {
                var branchIds = await GetBranchIds(cur);
                if (!branchIds.Contains(e.BranchId)) return Forbid();
            }
            e.BranchId = dto.BranchId; e.OrderId = dto.OrderId; e.Type = dto.Type;
            e.Amount = dto.Amount; e.Description = dto.Description; e.TransactionDate = dto.TransactionDate;
            await _db.SaveChangesAsync();
            return NoContent();
        }

        [HttpDelete("{id}")]
        [RequireRole("SuperAdmin", "Owner")]
        public async Task<IActionResult> Delete(int id)
        {
            var cur = HttpContext.GetCurrentUser()!;
            var e = await _db.FinancialTransactions.FindAsync(id);
            if (e == null) return NotFound();
            if (cur.Role != "SuperAdmin")
            {
                var branchIds = await GetBranchIds(cur);
                if (!branchIds.Contains(e.BranchId)) return Forbid();
            }
            _db.FinancialTransactions.Remove(e);
            await _db.SaveChangesAsync();
            return NoContent();
        }

        private async Task<List<int>> GetBranchIds(IT15.Models.Users user)
        {
            if (user.Role == "Manager" || user.Role == "Cashier")
                return user.BranchId.HasValue ? new() { user.BranchId.Value } : new();
            return await _db.Branches.Where(b => b.CafeId == user.CafeId).Select(b => b.BranchId).ToListAsync();
        }

        private static FinancialTransactionResponseDto Map(FinancialTransaction e) => new()
        {
            TransactionId = e.TransactionId, BranchId = e.BranchId, OrderId = e.OrderId,
            Type = e.Type, Amount = e.Amount, Description = e.Description, TransactionDate = e.TransactionDate,
            BranchName = e.Branch?.Name
        };
    }
}
