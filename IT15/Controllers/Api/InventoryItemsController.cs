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
    public class InventoryItemsController : ControllerBase
    {
        private readonly CafeDbContext _db;
        public InventoryItemsController(CafeDbContext db) => _db = db;

        [HttpGet]
        [RequireRole("SuperAdmin", "Owner", "Manager", "Accountant")]
        public async Task<ActionResult<IEnumerable<InventoryItemResponseDto>>> GetAll()
        {
            var cur = HttpContext.GetCurrentUser()!;
            var q = _db.InventoryItems.AsNoTracking().AsQueryable();
            if (cur.Role != "SuperAdmin")
            {
                var branchIds = await GetBranchIds(cur);
                q = q.Where(i => branchIds.Contains(i.BranchId));
            }
            var items = await q.OrderBy(i => i.Name).ToListAsync();
            
            var result = new List<InventoryItemResponseDto>();
            foreach (var item in items)
            {
                var branch = await _db.Branches.FindAsync(item.BranchId);
                result.Add(new InventoryItemResponseDto
                {
                    ItemId = item.ItemId,
                    BranchId = item.BranchId,
                    BranchName = branch?.Name ?? $"Branch #{item.BranchId}",
                    Name = item.Name,
                    Unit = item.Unit,
                    Quantity = item.Quantity,
                    Threshold = item.Threshold,
                    CostPerUnit = item.CostPerUnit,
                    Status = item.Status
                });
            }
            
            return Ok(result);
        }

        [HttpGet("{id}")]
        [RequireRole("SuperAdmin", "Owner", "Manager", "Accountant")]
        public async Task<ActionResult<InventoryItemResponseDto>> Get(int id)
        {
            var cur = HttpContext.GetCurrentUser()!;
            var e = await _db.InventoryItems.FindAsync(id);
            if (e == null) return NotFound();
            if (cur.Role != "SuperAdmin")
            {
                var branchIds = await GetBranchIds(cur);
                if (!branchIds.Contains(e.BranchId)) return Forbid();
            }
            
            var branch = await _db.Branches.FindAsync(e.BranchId);
            return Ok(new InventoryItemResponseDto
            {
                ItemId = e.ItemId,
                BranchId = e.BranchId,
                BranchName = branch?.Name ?? $"Branch #{e.BranchId}",
                Name = e.Name,
                Unit = e.Unit,
                Quantity = e.Quantity,
                Threshold = e.Threshold,
                CostPerUnit = e.CostPerUnit,
                Status = e.Status
            });
        }

        [HttpPost]
        [RequireRole("SuperAdmin", "Owner", "Manager")]
        public async Task<ActionResult<InventoryItemResponseDto>> Create(InventoryItemCreateDto dto)
        {
            var cur = HttpContext.GetCurrentUser()!;
            if (cur.Role != "SuperAdmin")
            {
                var branchIds = await GetBranchIds(cur);
                if (!branchIds.Contains(dto.BranchId)) return Forbid();
            }
            
            var e = new InventoryItem
            {
                BranchId = dto.BranchId,
                Name = dto.Name,
                Unit = dto.Unit,
                Quantity = 0, // Always start with 0, use Stock In to add inventory
                Threshold = dto.Threshold,
                CostPerUnit = dto.CostPerUnit,
                Status = dto.Status ?? "Active"
            };
            _db.InventoryItems.Add(e);
            await _db.SaveChangesAsync();
            
            var branch = await _db.Branches.FindAsync(e.BranchId);
            return CreatedAtAction(nameof(Get), new { id = e.ItemId }, new InventoryItemResponseDto
            {
                ItemId = e.ItemId,
                BranchId = e.BranchId,
                BranchName = branch?.Name ?? $"Branch #{e.BranchId}",
                Name = e.Name,
                Unit = e.Unit,
                Quantity = e.Quantity,
                Threshold = e.Threshold,
                CostPerUnit = e.CostPerUnit,
                Status = e.Status
            });
        }

        [HttpPut("{id}")]
        [RequireRole("SuperAdmin", "Owner", "Manager")]
        public async Task<IActionResult> Update(int id, InventoryItemCreateDto dto)
        {
            var cur = HttpContext.GetCurrentUser()!;
            var e = await _db.InventoryItems.FindAsync(id);
            if (e == null) return NotFound();
            if (cur.Role != "SuperAdmin")
            {
                var branchIds = await GetBranchIds(cur);
                if (!branchIds.Contains(e.BranchId)) return Forbid();
            }
            
            // Update fields EXCEPT Quantity - quantity can only change through transactions
            e.BranchId = dto.BranchId;
            e.Name = dto.Name;
            e.Unit = dto.Unit;
            // e.Quantity is NOT updated here - only through Stock In/Out/POS
            e.Threshold = dto.Threshold;
            e.CostPerUnit = dto.CostPerUnit;
            e.Status = dto.Status ?? "Active";
            
            await _db.SaveChangesAsync();
            return NoContent();
        }

        [HttpDelete("{id}")]
        [RequireRole("SuperAdmin", "Owner", "Manager")]
        public async Task<IActionResult> Delete(int id)
        {
            var cur = HttpContext.GetCurrentUser()!;
            var e = await _db.InventoryItems.FindAsync(id);
            if (e == null) return NotFound();
            if (cur.Role != "SuperAdmin")
            {
                var branchIds = await GetBranchIds(cur);
                if (!branchIds.Contains(e.BranchId)) return Forbid();
            }
            _db.InventoryItems.Remove(e);
            try { await _db.SaveChangesAsync(); }
            catch (DbUpdateException) { return Conflict("Cannot delete: related records exist."); }
            return NoContent();
        }

        private async Task<List<int>> GetBranchIds(Users user)
        {
            if (user.Role == "Manager") return user.BranchId.HasValue ? new() { user.BranchId.Value } : new();
            return await _db.Branches.Where(b => b.CafeId == user.CafeId).Select(b => b.BranchId).ToListAsync();
        }

    }
}
