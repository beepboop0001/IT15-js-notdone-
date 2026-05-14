using IT15.Auth;
using IT15.Data;
using IT15.DTOs;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace IT15.Controllers.Api
{
    /// <summary>
    /// Accountant financial dashboard — provides cross-branch financial summaries.
    /// Also accessible by Owner for full cafe overview.
    /// </summary>
    [Route("api/[controller]")]
    [ApiController]
    public class FinanceDashboardController : ControllerBase
    {
        private readonly CafeDbContext _db;
        public FinanceDashboardController(CafeDbContext db) => _db = db;

        /// <summary>
        /// Get financial dashboard for the caller's cafe.
        /// Shows per-branch: total revenue, total expenses, net profit.
        /// </summary>
        [HttpGet]
        [RequireRole("Owner", "Accountant")]
        public async Task<ActionResult<CafeFinancialDashboardDto>> GetDashboard(
            [FromQuery] DateTime? from = null,
            [FromQuery] DateTime? to = null)
        {
            var cur = HttpContext.GetCurrentUser()!;
            if (cur.CafeId == null)
                return BadRequest(new { error = "User not associated with a cafe." });

            var cafeId = cur.CafeId.Value;
            var cafe = await _db.Cafes.FindAsync(cafeId);
            if (cafe == null) return NotFound();

            var branches = await _db.Branches
                .Where(b => b.CafeId == cafeId)
                .AsNoTracking()
                .ToListAsync();

            var branchIds = branches.Select(b => b.BranchId).ToList();

            // Query transactions (revenue)
            var txQuery = _db.FinancialTransactions
                .Where(t => branchIds.Contains(t.BranchId));
            if (from.HasValue) txQuery = txQuery.Where(t => t.TransactionDate >= from.Value);
            if (to.HasValue) txQuery = txQuery.Where(t => t.TransactionDate <= to.Value);

            var txByBranch = await txQuery
                .GroupBy(t => t.BranchId)
                .Select(g => new { BranchId = g.Key, Total = g.Sum(t => t.Amount), Count = g.Count() })
                .ToListAsync();

            // Query expenses
            var expQuery = _db.Expenses
                .Where(e => branchIds.Contains(e.BranchId));
            if (from.HasValue) expQuery = expQuery.Where(e => e.ExpenseDate >= from.Value);
            if (to.HasValue) expQuery = expQuery.Where(e => e.ExpenseDate <= to.Value);

            var expByBranch = await expQuery
                .GroupBy(e => e.BranchId)
                .Select(g => new { BranchId = g.Key, Total = g.Sum(e => e.Amount), Count = g.Count() })
                .ToListAsync();

            var branchSummaries = branches.Select(b =>
            {
                var rev = txByBranch.FirstOrDefault(t => t.BranchId == b.BranchId);
                var exp = expByBranch.FirstOrDefault(e => e.BranchId == b.BranchId);
                var totalRev = rev?.Total ?? 0;
                var totalExp = exp?.Total ?? 0;
                return new BranchFinancialSummaryDto
                {
                    BranchId = b.BranchId,
                    BranchName = b.Name,
                    TotalRevenue = totalRev,
                    TotalExpenses = totalExp,
                    NetProfit = totalRev - totalExp,
                    TotalTransactions = rev?.Count ?? 0,
                    TotalExpenseRecords = exp?.Count ?? 0
                };
            }).ToList();

            return Ok(new CafeFinancialDashboardDto
            {
                CafeId = cafeId,
                CafeName = cafe.Name,
                GrandTotalRevenue = branchSummaries.Sum(b => b.TotalRevenue),
                GrandTotalExpenses = branchSummaries.Sum(b => b.TotalExpenses),
                GrandNetProfit = branchSummaries.Sum(b => b.NetProfit),
                Branches = branchSummaries
            });
        }

        /// <summary>Get all transactions for the caller's cafe (tenant-isolated).</summary>
        [HttpGet("transactions")]
        [RequireRole("Owner", "Accountant")]
        public async Task<ActionResult<IEnumerable<FinancialTransactionResponseDto>>> GetTransactions(
            [FromQuery] int? branchId = null)
        {
            var cur = HttpContext.GetCurrentUser()!;
            var branchIds = await _db.Branches
                .Where(b => b.CafeId == cur.CafeId)
                .Select(b => b.BranchId)
                .ToListAsync();

            var q = _db.FinancialTransactions
                .Include(t => t.Branch)
                .Where(t => branchIds.Contains(t.BranchId))
                .AsNoTracking();

            if (branchId.HasValue) q = q.Where(t => t.BranchId == branchId.Value);

            var items = await q.OrderByDescending(t => t.TransactionDate).ToListAsync();
            return Ok(items.Select(t => new FinancialTransactionResponseDto
            {
                TransactionId = t.TransactionId, BranchId = t.BranchId,
                OrderId = t.OrderId, Type = t.Type, Amount = t.Amount,
                Description = t.Description, TransactionDate = t.TransactionDate,
                BranchName = t.Branch?.Name
            }));
        }

        /// <summary>Get all expenses for the caller's cafe (tenant-isolated).</summary>
        [HttpGet("expenses")]
        [RequireRole("Owner", "Accountant")]
        public async Task<ActionResult<IEnumerable<ExpenseResponseDto>>> GetExpenses(
            [FromQuery] int? branchId = null)
        {
            var cur = HttpContext.GetCurrentUser()!;
            var branchIds = await _db.Branches
                .Where(b => b.CafeId == cur.CafeId)
                .Select(b => b.BranchId)
                .ToListAsync();

            var q = _db.Expenses
                .Include(e => e.Branch)
                .Where(e => branchIds.Contains(e.BranchId))
                .AsNoTracking();

            if (branchId.HasValue) q = q.Where(e => e.BranchId == branchId.Value);

            var items = await q.OrderByDescending(e => e.ExpenseDate).ToListAsync();
            return Ok(items.Select(e => new ExpenseResponseDto
            {
                ExpenseId = e.ExpenseId, BranchId = e.BranchId,
                RecordedBy = e.RecordedBy, Category = e.Category,
                Amount = e.Amount, Description = e.Description,
                ExpenseDate = e.ExpenseDate, BranchName = e.Branch?.Name
            }));
        }
    }
}
