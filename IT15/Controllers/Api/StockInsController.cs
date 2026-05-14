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
    public class StockInsController : ControllerBase
    {
        private readonly CafeDbContext _db;
        public StockInsController(CafeDbContext db) => _db = db;

        [HttpGet]
        [RequireRole("SuperAdmin", "Owner", "Manager")]
        public async Task<ActionResult<IEnumerable<StockInResponseDto>>> GetAll()
        {
            var cur = HttpContext.GetCurrentUser()!;
            var q = _db.StockIns.AsNoTracking();

            if (cur.Role != "SuperAdmin")
            {
                var branchIds = await GetBranchIds(cur);
                q = q.Where(si => branchIds.Contains(si.BranchId));
            }

            var stockIns = await q
                .OrderByDescending(si => si.DateReceived)
                .ToListAsync();

            var result = new List<StockInResponseDto>();
            foreach (var stockIn in stockIns)
            {
                var branch = await _db.Branches.FindAsync(stockIn.BranchId);
                var supplier = stockIn.SupplierId.HasValue ? await _db.Suppliers.FindAsync(stockIn.SupplierId.Value) : null;
                var receiver = await _db.Users.FindAsync(stockIn.ReceivedBy);
                var items = await _db.StockInItems
                    .Where(sii => sii.StockInId == stockIn.StockInId)
                    .ToListAsync();

                var itemDtos = new List<StockInItemResponseDto>();
                foreach (var item in items)
                {
                    var inventoryItem = await _db.InventoryItems.FindAsync(item.ItemId);
                    itemDtos.Add(new StockInItemResponseDto
                    {
                        StockInItemId = item.StockInItemId,
                        StockInId = item.StockInId,
                        ItemId = item.ItemId,
                        ItemName = inventoryItem?.Name ?? $"Item #{item.ItemId}",
                        Unit = inventoryItem?.Unit ?? "—",
                        QuantityReceived = item.QuantityReceived,
                        UnitCost = item.UnitCost,
                        TotalCost = item.QuantityReceived * item.UnitCost,
                        ExpirationDate = item.ExpirationDate,
                        BatchNumber = item.BatchNumber ?? "—"
                    });
                }

                result.Add(new StockInResponseDto
                {
                    StockInId = stockIn.StockInId,
                    BranchId = stockIn.BranchId,
                    BranchName = branch?.Name ?? $"Branch #{stockIn.BranchId}",
                    SupplierId = stockIn.SupplierId,
                    SupplierName = supplier?.Name ?? (stockIn.SupplierId.HasValue ? $"Supplier #{stockIn.SupplierId}" : "—"),
                    SupplierOrderId = stockIn.SupplierOrderId,
                    ReceivedBy = stockIn.ReceivedBy,
                    ReceivedByName = receiver?.Name ?? $"User #{stockIn.ReceivedBy}",
                    DateReceived = stockIn.DateReceived,
                    Remarks = stockIn.Remarks ?? "—",
                    Items = itemDtos
                });
            }

            return Ok(result);
        }

        [HttpGet("{id}")]
        [RequireRole("SuperAdmin", "Owner", "Manager")]
        public async Task<ActionResult<StockInResponseDto>> Get(int id)
        {
            var cur = HttpContext.GetCurrentUser()!;
            var stockIn = await _db.StockIns.FindAsync(id);
            if (stockIn == null) return NotFound();

            if (cur.Role != "SuperAdmin")
            {
                var branchIds = await GetBranchIds(cur);
                if (!branchIds.Contains(stockIn.BranchId)) return Forbid();
            }

            var branch = await _db.Branches.FindAsync(stockIn.BranchId);
            var supplier = stockIn.SupplierId.HasValue ? await _db.Suppliers.FindAsync(stockIn.SupplierId.Value) : null;
            var receiver = await _db.Users.FindAsync(stockIn.ReceivedBy);
            var items = await _db.StockInItems
                .Where(sii => sii.StockInId == stockIn.StockInId)
                .ToListAsync();

            var itemDtos = new List<StockInItemResponseDto>();
            foreach (var item in items)
            {
                var inventoryItem = await _db.InventoryItems.FindAsync(item.ItemId);
                itemDtos.Add(new StockInItemResponseDto
                {
                    StockInItemId = item.StockInItemId,
                    StockInId = item.StockInId,
                    ItemId = item.ItemId,
                    ItemName = inventoryItem?.Name ?? $"Item #{item.ItemId}",
                    Unit = inventoryItem?.Unit ?? "—",
                    QuantityReceived = item.QuantityReceived,
                    UnitCost = item.UnitCost,
                    TotalCost = item.QuantityReceived * item.UnitCost,
                    ExpirationDate = item.ExpirationDate,
                    BatchNumber = item.BatchNumber ?? "—"
                });
            }

            return Ok(new StockInResponseDto
            {
                StockInId = stockIn.StockInId,
                BranchId = stockIn.BranchId,
                BranchName = branch?.Name ?? $"Branch #{stockIn.BranchId}",
                SupplierId = stockIn.SupplierId,
                SupplierName = supplier?.Name ?? (stockIn.SupplierId.HasValue ? $"Supplier #{stockIn.SupplierId}" : "—"),
                SupplierOrderId = stockIn.SupplierOrderId,
                ReceivedBy = stockIn.ReceivedBy,
                ReceivedByName = receiver?.Name ?? $"User #{stockIn.ReceivedBy}",
                DateReceived = stockIn.DateReceived,
                Remarks = stockIn.Remarks ?? "—",
                Items = itemDtos
            });
        }

        [HttpPost]
        [RequireRole("SuperAdmin", "Owner", "Manager")]
        public async Task<ActionResult<StockInResponseDto>> Create(StockInCreateDto dto)
        {
            var cur = HttpContext.GetCurrentUser()!;
            if (cur.Role != "SuperAdmin")
            {
                var branchIds = await GetBranchIds(cur);
                if (!branchIds.Contains(dto.BranchId)) return Forbid();
            }

            var stockIn = new StockIn
            {
                BranchId = dto.BranchId,
                SupplierId = dto.SupplierId,
                SupplierOrderId = dto.SupplierOrderId,
                ReceivedBy = cur.UserId,
                DateReceived = DateTime.UtcNow,
                Remarks = dto.Remarks
            };
            _db.StockIns.Add(stockIn);
            await _db.SaveChangesAsync();

            // Add items and update inventory
            if (dto.Items != null)
            {
                foreach (var itemDto in dto.Items)
                {
                    var item = new StockInItem
                    {
                        StockInId = stockIn.StockInId,
                        ItemId = itemDto.ItemId,
                        QuantityReceived = itemDto.QuantityReceived,
                        UnitCost = itemDto.UnitCost,
                        ExpirationDate = itemDto.ExpirationDate,
                        BatchNumber = itemDto.BatchNumber
                    };
                    _db.StockInItems.Add(item);

                    // Update inventory quantity
                    var inventoryItem = await _db.InventoryItems.FindAsync(itemDto.ItemId);
                    if (inventoryItem != null)
                    {
                        inventoryItem.Quantity += itemDto.QuantityReceived;

                        // Create stock movement record
                        var movement = new StockMovement
                        {
                            ItemId = itemDto.ItemId,
                            BranchId = dto.BranchId,
                            RecordedBy = cur.UserId,
                            MovementType = "Stock In",
                            Quantity = itemDto.QuantityReceived,
                            ReferenceId = stockIn.StockInId,
                            MovementDate = DateTime.UtcNow
                        };
                        _db.StockMovements.Add(movement);
                    }
                }
                await _db.SaveChangesAsync();
            }

            return CreatedAtAction(nameof(Get), new { id = stockIn.StockInId }, await GetStockInDto(stockIn.StockInId));
        }

        [HttpDelete("{id}")]
        [RequireRole("SuperAdmin", "Owner")]
        public async Task<IActionResult> Delete(int id)
        {
            var stockIn = await _db.StockIns.FindAsync(id);
            if (stockIn == null) return NotFound();

            // Delete items first
            var items = await _db.StockInItems
                .Where(sii => sii.StockInId == id)
                .ToListAsync();
            _db.StockInItems.RemoveRange(items);

            _db.StockIns.Remove(stockIn);
            await _db.SaveChangesAsync();
            return NoContent();
        }

        private async Task<List<int>> GetBranchIds(Users user)
        {
            if (user.Role == "Manager") return user.BranchId.HasValue ? new() { user.BranchId.Value } : new();
            return await _db.Branches.Where(b => b.CafeId == user.CafeId).Select(b => b.BranchId).ToListAsync();
        }

        private async Task<StockInResponseDto> GetStockInDto(int stockInId)
        {
            var stockIn = await _db.StockIns.FindAsync(stockInId);
            if (stockIn == null) return null;

            var branch = await _db.Branches.FindAsync(stockIn.BranchId);
            var supplier = stockIn.SupplierId.HasValue ? await _db.Suppliers.FindAsync(stockIn.SupplierId.Value) : null;
            var receiver = await _db.Users.FindAsync(stockIn.ReceivedBy);
            var items = await _db.StockInItems
                .Where(sii => sii.StockInId == stockInId)
                .ToListAsync();

            var itemDtos = new List<StockInItemResponseDto>();
            foreach (var item in items)
            {
                var inventoryItem = await _db.InventoryItems.FindAsync(item.ItemId);
                itemDtos.Add(new StockInItemResponseDto
                {
                    StockInItemId = item.StockInItemId,
                    StockInId = item.StockInId,
                    ItemId = item.ItemId,
                    ItemName = inventoryItem?.Name ?? $"Item #{item.ItemId}",
                    Unit = inventoryItem?.Unit ?? "—",
                    QuantityReceived = item.QuantityReceived,
                    UnitCost = item.UnitCost,
                    TotalCost = item.QuantityReceived * item.UnitCost,
                    ExpirationDate = item.ExpirationDate,
                    BatchNumber = item.BatchNumber ?? "—"
                });
            }

            return new StockInResponseDto
            {
                StockInId = stockIn.StockInId,
                BranchId = stockIn.BranchId,
                BranchName = branch?.Name ?? $"Branch #{stockIn.BranchId}",
                SupplierId = stockIn.SupplierId,
                SupplierName = supplier?.Name ?? (stockIn.SupplierId.HasValue ? $"Supplier #{stockIn.SupplierId}" : "—"),
                SupplierOrderId = stockIn.SupplierOrderId,
                ReceivedBy = stockIn.ReceivedBy,
                ReceivedByName = receiver?.Name ?? $"User #{stockIn.ReceivedBy}",
                DateReceived = stockIn.DateReceived,
                Remarks = stockIn.Remarks ?? "—",
                Items = itemDtos
            };
        }
    }
}
