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
    public class OrdersController : ControllerBase
    {
        private readonly CafeDbContext _db;
        public OrdersController(CafeDbContext db) => _db = db;

        /// <summary>Tenant-isolated: users see only orders from their cafe's branches.</summary>
        [HttpGet]
        [RequireRole("SuperAdmin", "Owner", "Manager", "Cashier", "Accountant")]
        public async Task<ActionResult<IEnumerable<OrderResponseDto>>> GetAll()
        {
            var cur = HttpContext.GetCurrentUser()!;
            var q = _db.Orders.AsNoTracking().AsQueryable();

            if (cur.Role != "SuperAdmin")
            {
                var branchIds = await GetBranchIdsForUser(cur);
                q = q.Where(o => branchIds.Contains(o.BranchId));
            }

            var items = await q.OrderByDescending(o => o.OrderDate).ToListAsync();
            return Ok(items.Select(e => new OrderResponseDto
            {
                OrderId = e.OrderId, BranchId = e.BranchId, UserId = e.UserId,
                TotalAmount = e.TotalAmount, OrderDate = e.OrderDate
            }));
        }

        [HttpGet("{id}")]
        [RequireRole("SuperAdmin", "Owner", "Manager", "Cashier", "Accountant")]
        public async Task<ActionResult<OrderResponseDto>> Get(int id)
        {
            var cur = HttpContext.GetCurrentUser()!;
            var e = await _db.Orders.FindAsync(id);
            if (e == null) return NotFound();

            if (cur.Role != "SuperAdmin")
            {
                var branchIds = await GetBranchIdsForUser(cur);
                if (!branchIds.Contains(e.BranchId)) return Forbid();
            }

            return Ok(new OrderResponseDto
            {
                OrderId = e.OrderId, BranchId = e.BranchId, UserId = e.UserId,
                TotalAmount = e.TotalAmount, OrderDate = e.OrderDate
            });
        }

        /// <summary>Cashier/Manager creates orders for their branch.</summary>
        [HttpPost]
        [RequireRole("SuperAdmin", "Owner", "Manager", "Cashier")]
        public async Task<ActionResult<OrderResponseDto>> Create(OrderCreateDto dto)
        {
            var cur = HttpContext.GetCurrentUser()!;
            if (cur.Role != "SuperAdmin")
            {
                var branchIds = await GetBranchIdsForUser(cur);
                if (!branchIds.Contains(dto.BranchId))
                    return Forbid();
            }

            var e = new Orders
            {
                BranchId = dto.BranchId, UserId = dto.UserId,
                TotalAmount = dto.TotalAmount, OrderDate = DateTime.UtcNow
            };
            _db.Orders.Add(e);
            await _db.SaveChangesAsync();
            
            // Auto-create revenue transaction for this order
            var transaction = new FinancialTransaction
            {
                BranchId = e.BranchId,
                OrderId = e.OrderId,
                Type = "Sales Revenue",
                Amount = e.TotalAmount,
                Description = $"POS Sale - Order #{e.OrderId}",
                TransactionDate = e.OrderDate
            };
            _db.FinancialTransactions.Add(transaction);
            await _db.SaveChangesAsync();
            
            return CreatedAtAction(nameof(Get), new { id = e.OrderId }, new OrderResponseDto
            {
                OrderId = e.OrderId, BranchId = e.BranchId, UserId = e.UserId,
                TotalAmount = e.TotalAmount, OrderDate = e.OrderDate
            });
        }

        [HttpPut("{id}")]
        [RequireRole("SuperAdmin", "Owner", "Manager")]
        public async Task<IActionResult> Update(int id, OrderCreateDto dto)
        {
            var cur = HttpContext.GetCurrentUser()!;
            var e = await _db.Orders.FindAsync(id);
            if (e == null) return NotFound();
            if (cur.Role != "SuperAdmin")
            {
                var branchIds = await GetBranchIdsForUser(cur);
                if (!branchIds.Contains(e.BranchId)) return Forbid();
            }
            e.BranchId = dto.BranchId; e.UserId = dto.UserId; e.TotalAmount = dto.TotalAmount;
            await _db.SaveChangesAsync();
            return NoContent();
        }

        [HttpDelete("{id}")]
        [RequireRole("SuperAdmin", "Owner", "Manager")]
        public async Task<IActionResult> Delete(int id)
        {
            var cur = HttpContext.GetCurrentUser()!;
            var e = await _db.Orders.FindAsync(id);
            if (e == null) return NotFound();
            if (cur.Role != "SuperAdmin")
            {
                var branchIds = await GetBranchIdsForUser(cur);
                if (!branchIds.Contains(e.BranchId)) return Forbid();
            }
            _db.Orders.Remove(e);
            try { await _db.SaveChangesAsync(); }
            catch (DbUpdateException) { return Conflict("Cannot delete: related records exist."); }
            return NoContent();
        }

        private async Task<List<int>> GetBranchIdsForUser(IT15.Models.Users user)
        {
            if (user.Role == "Manager" || user.Role == "Cashier")
                return user.BranchId.HasValue ? new List<int> { user.BranchId.Value } : new List<int>();
            // Owner/Accountant see all branches in their cafe
            return await _db.Branches.Where(b => b.CafeId == user.CafeId).Select(b => b.BranchId).ToListAsync();
        }
    }
}
