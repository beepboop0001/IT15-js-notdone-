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
    public class StockMovementsController : ControllerBase
    {
        private readonly CafeDbContext _db;
        public StockMovementsController(CafeDbContext db) => _db = db;

        [HttpGet]
        [RequireRole("SuperAdmin", "Owner", "Manager")]
        public async Task<ActionResult<IEnumerable<StockMovementResponseDto>>> GetAll()
        {
            var cur = HttpContext.GetCurrentUser()!;
            var q = _db.StockMovements.AsNoTracking().AsQueryable();
            if (cur.Role != "SuperAdmin")
            {
                var branchIds = await GetBranchIds(cur);
                q = q.Where(s => branchIds.Contains(s.BranchId));
            }
            var items = await q.OrderByDescending(s => s.MovementDate).ToListAsync();
            return Ok(items.Select(Map));
        }

        [HttpGet("{id}")]
        [RequireRole("SuperAdmin", "Owner", "Manager")]
        public async Task<ActionResult<StockMovementResponseDto>> Get(int id)
        {
            var cur = HttpContext.GetCurrentUser()!;
            var e = await _db.StockMovements.FindAsync(id);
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
        public async Task<ActionResult<StockMovementResponseDto>> Create(StockMovementCreateDto dto)
        {
            var cur = HttpContext.GetCurrentUser()!;
            if (cur.Role != "SuperAdmin")
            {
                var branchIds = await GetBranchIds(cur);
                if (!branchIds.Contains(dto.BranchId)) return Forbid();
            }
            var e = new StockMovement
            {
                ItemId = dto.ItemId, BranchId = dto.BranchId, RecordedBy = dto.RecordedBy,
                MovementType = dto.MovementType, Quantity = dto.Quantity,
                ReferenceId = dto.ReferenceId, MovementDate = DateTime.UtcNow
            };
            _db.StockMovements.Add(e);
            await _db.SaveChangesAsync();
            return CreatedAtAction(nameof(Get), new { id = e.MovementId }, Map(e));
        }

        [HttpPut("{id}")]
        [RequireRole("SuperAdmin", "Owner", "Manager")]
        public async Task<IActionResult> Update(int id, StockMovementCreateDto dto)
        {
            var cur = HttpContext.GetCurrentUser()!;
            var e = await _db.StockMovements.FindAsync(id);
            if (e == null) return NotFound();
            if (cur.Role != "SuperAdmin")
            {
                var branchIds = await GetBranchIds(cur);
                if (!branchIds.Contains(e.BranchId)) return Forbid();
            }
            e.ItemId = dto.ItemId; e.BranchId = dto.BranchId; e.RecordedBy = dto.RecordedBy;
            e.MovementType = dto.MovementType; e.Quantity = dto.Quantity; e.ReferenceId = dto.ReferenceId;
            await _db.SaveChangesAsync();
            return NoContent();
        }

        [HttpDelete("{id}")]
        [RequireRole("SuperAdmin", "Owner")]
        public async Task<IActionResult> Delete(int id)
        {
            var e = await _db.StockMovements.FindAsync(id);
            if (e == null) return NotFound();
            _db.StockMovements.Remove(e);
            await _db.SaveChangesAsync();
            return NoContent();
        }

        private async Task<List<int>> GetBranchIds(Users user)
        {
            if (user.Role == "Manager") return user.BranchId.HasValue ? new() { user.BranchId.Value } : new();
            return await _db.Branches.Where(b => b.CafeId == user.CafeId).Select(b => b.BranchId).ToListAsync();
        }

        private static StockMovementResponseDto Map(StockMovement e) => new()
        {
            MovementId = e.MovementId, ItemId = e.ItemId, BranchId = e.BranchId,
            RecordedBy = e.RecordedBy, MovementType = e.MovementType,
            Quantity = e.Quantity, ReferenceId = e.ReferenceId, MovementDate = e.MovementDate
        };
    }
}
