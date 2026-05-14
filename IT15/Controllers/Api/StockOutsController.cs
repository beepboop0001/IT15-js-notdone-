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
    public class StockOutsController : ControllerBase
    {
        private readonly CafeDbContext _db;
        public StockOutsController(CafeDbContext db) => _db = db;

        [HttpGet]
        [RequireRole("SuperAdmin", "Owner", "Manager")]
        public async Task<ActionResult<IEnumerable<StockOutResponseDto>>> GetAll()
        {
            var cur = HttpContext.GetCurrentUser()!;
            var q = _db.StockOuts.AsNoTracking();

            if (cur.Role != "SuperAdmin")
            {
                var branchIds = await GetBranchIds(cur);
                q = q.Where(so => branchIds.Contains(so.BranchId));
            }

            var stockOuts = await q
                .OrderByDescending(so => so.DateRemoved)
                .ToListAsync();

            var result = new List<StockOutResponseDto>();
            foreach (var stockOut in stockOuts)
            {
                var branch = await _db.Branches.FindAsync(stockOut.BranchId);
                var recorder = await _db.Users.FindAsync(stockOut.RecordedBy);
                var items = await _db.StockOutItems
                    .Where(soi => soi.StockOutId == stockOut.StockOutId)
                    .ToListAsync();

                var itemDtos = new List<StockOutItemResponseDto>();
                foreach (var item in items)
                {
                    var inventoryItem = await _db.InventoryItems.FindAsync(item.ItemId);
                    itemDtos.Add(new StockOutItemResponseDto
                    {
                        StockOutItemId = item.StockOutItemId,
                        StockOutId = item.StockOutId,
                        ItemId = item.ItemId,
                        ItemName = inventoryItem?.Name ?? $"Item #{item.ItemId}",
                        Unit = inventoryItem?.Unit ?? "—",
                        QuantityRemoved = item.QuantityRemoved,
                        Reason = item.Reason
                    });
                }

                result.Add(new StockOutResponseDto
                {
                    StockOutId = stockOut.StockOutId,
                    BranchId = stockOut.BranchId,
                    BranchName = branch?.Name ?? $"Branch #{stockOut.BranchId}",
                    RecordedBy = stockOut.RecordedBy,
                    RecordedByName = recorder?.Name ?? $"User #{stockOut.RecordedBy}",
                    DateRemoved = stockOut.DateRemoved,
                    Remarks = stockOut.Remarks ?? "—",
                    Items = itemDtos
                });
            }

            return Ok(result);
        }

        [HttpGet("{id}")]
        [RequireRole("SuperAdmin", "Owner", "Manager")]
        public async Task<ActionResult<StockOutResponseDto>> Get(int id)
        {
            var cur = HttpContext.GetCurrentUser()!;
            var stockOut = await _db.StockOuts.FindAsync(id);
            if (stockOut == null) return NotFound();

            if (cur.Role != "SuperAdmin")
            {
                var branchIds = await GetBranchIds(cur);
                if (!branchIds.Contains(stockOut.BranchId)) return Forbid();
            }

            var branch = await _db.Branches.FindAsync(stockOut.BranchId);
            var recorder = await _db.Users.FindAsync(stockOut.RecordedBy);
            var items = await _db.StockOutItems
                .Where(soi => soi.StockOutId == stockOut.StockOutId)
                .ToListAsync();

            var itemDtos = new List<StockOutItemResponseDto>();
            foreach (var item in items)
            {
                var inventoryItem = await _db.InventoryItems.FindAsync(item.ItemId);
                itemDtos.Add(new StockOutItemResponseDto
                {
                    StockOutItemId = item.StockOutItemId,
                    StockOutId = item.StockOutId,
                    ItemId = item.ItemId,
                    ItemName = inventoryItem?.Name ?? $"Item #{item.ItemId}",
                    Unit = inventoryItem?.Unit ?? "—",
                    QuantityRemoved = item.QuantityRemoved,
                    Reason = item.Reason
                });
            }

            return Ok(new StockOutResponseDto
            {
                StockOutId = stockOut.StockOutId,
                BranchId = stockOut.BranchId,
                BranchName = branch?.Name ?? $"Branch #{stockOut.BranchId}",
                RecordedBy = stockOut.RecordedBy,
                RecordedByName = recorder?.Name ?? $"User #{stockOut.RecordedBy}",
                DateRemoved = stockOut.DateRemoved,
                Remarks = stockOut.Remarks ?? "—",
                Items = itemDtos
            });
        }

        [HttpPost]
        [RequireRole("SuperAdmin", "Owner", "Manager")]
        public async Task<ActionResult<StockOutResponseDto>> Create(StockOutCreateDto dto)
        {
            var cur = HttpContext.GetCurrentUser()!;
            if (cur.Role != "SuperAdmin")
            {
                var branchIds = await GetBranchIds(cur);
                if (!branchIds.Contains(dto.BranchId)) return Forbid();
            }

            var stockOut = new StockOut
            {
                BranchId = dto.BranchId,
                RecordedBy = cur.UserId,
                DateRemoved = DateTime.UtcNow,
                Remarks = dto.Remarks
            };
            _db.StockOuts.Add(stockOut);
            await _db.SaveChangesAsync();

            // Add items and update inventory
            if (dto.Items != null)
            {
                foreach (var itemDto in dto.Items)
                {
                    var item = new StockOutItem
                    {
                        StockOutId = stockOut.StockOutId,
                        ItemId = itemDto.ItemId,
                        QuantityRemoved = itemDto.QuantityRemoved,
                        Reason = itemDto.Reason
                    };
                    _db.StockOutItems.Add(item);

                    // Update inventory quantity (deduct)
                    var inventoryItem = await _db.InventoryItems.FindAsync(itemDto.ItemId);
                    if (inventoryItem != null)
                    {
                        inventoryItem.Quantity -= itemDto.QuantityRemoved;

                        // Create stock movement record
                        var movement = new StockMovement
                        {
                            ItemId = itemDto.ItemId,
                            BranchId = dto.BranchId,
                            RecordedBy = cur.UserId,
                            MovementType = $"Stock Out - {itemDto.Reason}",
                            Quantity = -itemDto.QuantityRemoved, // Negative for removal
                            ReferenceId = stockOut.StockOutId,
                            MovementDate = DateTime.UtcNow
                        };
                        _db.StockMovements.Add(movement);
                    }
                }
                await _db.SaveChangesAsync();
            }

            return CreatedAtAction(nameof(Get), new { id = stockOut.StockOutId }, await GetStockOutDto(stockOut.StockOutId));
        }

        [HttpDelete("{id}")]
        [RequireRole("SuperAdmin", "Owner")]
        public async Task<IActionResult> Delete(int id)
        {
            var stockOut = await _db.StockOuts.FindAsync(id);
            if (stockOut == null) return NotFound();

            // Delete items first
            var items = await _db.StockOutItems
                .Where(soi => soi.StockOutId == id)
                .ToListAsync();
            _db.StockOutItems.RemoveRange(items);

            _db.StockOuts.Remove(stockOut);
            await _db.SaveChangesAsync();
            return NoContent();
        }

        private async Task<List<int>> GetBranchIds(Users user)
        {
            if (user.Role == "Manager") return user.BranchId.HasValue ? new() { user.BranchId.Value } : new();
            return await _db.Branches.Where(b => b.CafeId == user.CafeId).Select(b => b.BranchId).ToListAsync();
        }

        private async Task<StockOutResponseDto> GetStockOutDto(int stockOutId)
        {
            var stockOut = await _db.StockOuts.FindAsync(stockOutId);
            if (stockOut == null) return null;

            var branch = await _db.Branches.FindAsync(stockOut.BranchId);
            var recorder = await _db.Users.FindAsync(stockOut.RecordedBy);
            var items = await _db.StockOutItems
                .Where(soi => soi.StockOutId == stockOutId)
                .ToListAsync();

            var itemDtos = new List<StockOutItemResponseDto>();
            foreach (var item in items)
            {
                var inventoryItem = await _db.InventoryItems.FindAsync(item.ItemId);
                itemDtos.Add(new StockOutItemResponseDto
                {
                    StockOutItemId = item.StockOutItemId,
                    StockOutId = item.StockOutId,
                    ItemId = item.ItemId,
                    ItemName = inventoryItem?.Name ?? $"Item #{item.ItemId}",
                    Unit = inventoryItem?.Unit ?? "—",
                    QuantityRemoved = item.QuantityRemoved,
                    Reason = item.Reason
                });
            }

            return new StockOutResponseDto
            {
                StockOutId = stockOut.StockOutId,
                BranchId = stockOut.BranchId,
                BranchName = branch?.Name ?? $"Branch #{stockOut.BranchId}",
                RecordedBy = stockOut.RecordedBy,
                RecordedByName = recorder?.Name ?? $"User #{stockOut.RecordedBy}",
                DateRemoved = stockOut.DateRemoved,
                Remarks = stockOut.Remarks ?? "—",
                Items = itemDtos
            };
        }
    }
}
