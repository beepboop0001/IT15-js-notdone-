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
    public class SupplierOrdersController : ControllerBase
    {
        private readonly CafeDbContext _db;
        public SupplierOrdersController(CafeDbContext db) => _db = db;

        [HttpGet]
        [RequireRole("SuperAdmin", "Owner", "Manager", "Accountant")]
        public async Task<ActionResult<IEnumerable<SupplierOrderResponseDto>>> GetAll()
        {
            try
            {
                var cur = HttpContext.GetCurrentUser()!;
                Console.WriteLine($"[SupplierOrders] User: {cur.UserId}, Role: {cur.Role}");
                
                var q = _db.SupplierOrders.AsNoTracking();
                
                if (cur.Role != "SuperAdmin")
                {
                    var branchIds = await GetBranchIds(cur);
                    Console.WriteLine($"[SupplierOrders] Branch IDs: {string.Join(", ", branchIds)}");
                    q = q.Where(so => branchIds.Contains(so.BranchId));
                }

                Console.WriteLine("[SupplierOrders] Fetching orders...");
                var orders = await q
                    .OrderByDescending(so => so.OrderDate)
                    .ToListAsync();
                Console.WriteLine($"[SupplierOrders] Found {orders.Count} orders");

                var result = new List<SupplierOrderResponseDto>();
                foreach (var order in orders)
                {
                    var supplier = await _db.Suppliers.FindAsync(order.SupplierId);
                    var branch = await _db.Branches.FindAsync(order.BranchId);
                    var creator = await _db.Users.FindAsync(order.CreatedBy);
                    var items = await _db.SupplierOrderItems
                        .Where(soi => soi.SupplierOrderId == order.SupplierOrderId)
                        .ToListAsync();

                    var itemDtos = new List<SupplierOrderItemResponseDto>();
                    foreach (var item in items)
                    {
                        var inventoryItem = await _db.InventoryItems.FindAsync(item.ItemId);
                        itemDtos.Add(new SupplierOrderItemResponseDto
                        {
                            SupplierOrderItemId = item.SupplierOrderItemId,
                            SupplierOrderId = item.SupplierOrderId,
                            ItemId = item.ItemId,
                            ItemName = inventoryItem?.Name ?? $"Item #{item.ItemId}",
                            Unit = inventoryItem?.Unit ?? "—",
                            Quantity = item.Quantity,
                            Cost = item.Cost,
                            Subtotal = item.Quantity * item.Cost
                        });
                    }

                    result.Add(new SupplierOrderResponseDto
                    {
                        SupplierOrderId = order.SupplierOrderId,
                        SupplierId = order.SupplierId,
                        SupplierName = supplier?.Name ?? $"Supplier #{order.SupplierId}",
                        BranchId = order.BranchId,
                        BranchName = branch?.Name ?? $"Branch #{order.BranchId}",
                        CreatedBy = order.CreatedBy,
                        CreatedByName = creator?.Name ?? $"User #{order.CreatedBy}",
                        Status = order.Status ?? "Pending",
                        OrderDate = order.OrderDate,
                        ExpectedDelivery = order.ExpectedDelivery,
                        TotalAmount = order.TotalAmount,
                        Items = itemDtos
                    });
                }

                return Ok(result);
            }
            catch (Exception ex)
            {
                // Log the error for debugging
                Console.WriteLine($"Error in SupplierOrdersController.GetAll: {ex.Message}");
                Console.WriteLine($"Stack trace: {ex.StackTrace}");
                return StatusCode(500, new { error = "Failed to retrieve supplier orders." });
            }
        }

        [HttpGet("{id}")]
        [RequireRole("SuperAdmin", "Owner", "Manager", "Accountant")]
        public async Task<ActionResult<SupplierOrderResponseDto>> Get(int id)
        {
            var cur = HttpContext.GetCurrentUser()!;
            var order = await _db.SupplierOrders.FindAsync(id);
            if (order == null) return NotFound();
            
            if (cur.Role != "SuperAdmin")
            {
                var branchIds = await GetBranchIds(cur);
                if (!branchIds.Contains(order.BranchId)) return Forbid();
            }

            var supplier = await _db.Suppliers.FindAsync(order.SupplierId);
            var branch = await _db.Branches.FindAsync(order.BranchId);
            var creator = await _db.Users.FindAsync(order.CreatedBy);
            var items = await _db.SupplierOrderItems
                .Where(soi => soi.SupplierOrderId == order.SupplierOrderId)
                .ToListAsync();

            var itemDtos = new List<SupplierOrderItemResponseDto>();
            foreach (var item in items)
            {
                var inventoryItem = await _db.InventoryItems.FindAsync(item.ItemId);
                itemDtos.Add(new SupplierOrderItemResponseDto
                {
                    SupplierOrderItemId = item.SupplierOrderItemId,
                    SupplierOrderId = item.SupplierOrderId,
                    ItemId = item.ItemId,
                    ItemName = inventoryItem?.Name ?? $"Item #{item.ItemId}",
                    Unit = inventoryItem?.Unit ?? "—",
                    Quantity = item.Quantity,
                    Cost = item.Cost,
                    Subtotal = item.Quantity * item.Cost
                });
            }

            return Ok(new SupplierOrderResponseDto
            {
                SupplierOrderId = order.SupplierOrderId,
                SupplierId = order.SupplierId,
                SupplierName = supplier?.Name ?? $"Supplier #{order.SupplierId}",
                BranchId = order.BranchId,
                BranchName = branch?.Name ?? $"Branch #{order.BranchId}",
                CreatedBy = order.CreatedBy,
                CreatedByName = creator?.Name ?? $"User #{order.CreatedBy}",
                Status = order.Status,
                OrderDate = order.OrderDate,
                ExpectedDelivery = order.ExpectedDelivery,
                TotalAmount = order.TotalAmount,
                Items = itemDtos
            });
        }

        [HttpPost]
        [RequireRole("SuperAdmin", "Owner", "Manager")]
        public async Task<ActionResult<SupplierOrderResponseDto>> Create(SupplierOrderCreateDto dto)
        {
            var cur = HttpContext.GetCurrentUser()!;
            if (cur.Role != "SuperAdmin")
            {
                var branchIds = await GetBranchIds(cur);
                if (!branchIds.Contains(dto.BranchId)) return Forbid();
            }

            // Calculate total amount
            decimal totalAmount = 0;
            if (dto.Items != null)
            {
                foreach (var item in dto.Items)
                {
                    totalAmount += item.Quantity * item.Cost;
                }
            }

            var order = new SupplierOrder
            {
                SupplierId = dto.SupplierId,
                BranchId = dto.BranchId,
                CreatedBy = cur.UserId,
                Status = "Pending",
                OrderDate = DateTime.UtcNow,
                ExpectedDelivery = dto.ExpectedDelivery,
                TotalAmount = totalAmount
            };
            _db.SupplierOrders.Add(order);
            await _db.SaveChangesAsync();

            // Add items
            if (dto.Items != null)
            {
                foreach (var itemDto in dto.Items)
                {
                    var item = new SupplierOrderItem
                    {
                        SupplierOrderId = order.SupplierOrderId,
                        ItemId = itemDto.ItemId,
                        Quantity = itemDto.Quantity,
                        Cost = itemDto.Cost
                    };
                    _db.SupplierOrderItems.Add(item);
                }
                await _db.SaveChangesAsync();
            }

            return CreatedAtAction(nameof(Get), new { id = order.SupplierOrderId }, await GetOrderDto(order.SupplierOrderId));
        }

        [HttpPut("{id}")]
        [RequireRole("SuperAdmin", "Owner", "Manager")]
        public async Task<IActionResult> Update(int id, SupplierOrderCreateDto dto)
        {
            var order = await _db.SupplierOrders.FindAsync(id);
            if (order == null) return NotFound();

            // Only allow editing if status is Pending
            if (order.Status != "Pending")
            {
                return BadRequest("Only pending orders can be edited.");
            }

            var cur = HttpContext.GetCurrentUser()!;
            if (cur.Role != "SuperAdmin")
            {
                var branchIds = await GetBranchIds(cur);
                if (!branchIds.Contains(order.BranchId)) return Forbid();
            }

            // Calculate new total amount
            decimal totalAmount = 0;
            if (dto.Items != null)
            {
                foreach (var item in dto.Items)
                {
                    totalAmount += item.Quantity * item.Cost;
                }
            }

            order.SupplierId = dto.SupplierId;
            order.ExpectedDelivery = dto.ExpectedDelivery;
            order.TotalAmount = totalAmount;

            // Remove old items and add new ones
            var oldItems = await _db.SupplierOrderItems
                .Where(soi => soi.SupplierOrderId == id)
                .ToListAsync();
            _db.SupplierOrderItems.RemoveRange(oldItems);

            if (dto.Items != null)
            {
                foreach (var itemDto in dto.Items)
                {
                    var item = new SupplierOrderItem
                    {
                        SupplierOrderId = order.SupplierOrderId,
                        ItemId = itemDto.ItemId,
                        Quantity = itemDto.Quantity,
                        Cost = itemDto.Cost
                    };
                    _db.SupplierOrderItems.Add(item);
                }
            }

            await _db.SaveChangesAsync();
            return NoContent();
        }

        [HttpPost("{id}/cancel")]
        [RequireRole("SuperAdmin", "Owner", "Manager")]
        public async Task<IActionResult> Cancel(int id)
        {
            var order = await _db.SupplierOrders.FindAsync(id);
            if (order == null) return NotFound();

            if (order.Status != "Pending")
            {
                return BadRequest("Only pending orders can be cancelled.");
            }

            var cur = HttpContext.GetCurrentUser()!;
            if (cur.Role != "SuperAdmin")
            {
                var branchIds = await GetBranchIds(cur);
                if (!branchIds.Contains(order.BranchId)) return Forbid();
            }

            order.Status = "Cancelled";
            await _db.SaveChangesAsync();
            return NoContent();
        }

        [HttpPost("{id}/receive")]
        [RequireRole("SuperAdmin", "Owner", "Manager")]
        public async Task<IActionResult> Receive(int id)
        {
            var order = await _db.SupplierOrders.FindAsync(id);
            if (order == null) return NotFound();

            if (order.Status != "Pending")
            {
                return BadRequest("Only pending orders can be received.");
            }

            var cur = HttpContext.GetCurrentUser()!;
            if (cur.Role != "SuperAdmin")
            {
                var branchIds = await GetBranchIds(cur);
                if (!branchIds.Contains(order.BranchId)) return Forbid();
            }

            // Get all items in this order
            var items = await _db.SupplierOrderItems
                .Where(soi => soi.SupplierOrderId == id)
                .ToListAsync();

            // Create stock movements for each item (Stock In)
            foreach (var item in items)
            {
                var inventoryItem = await _db.InventoryItems.FindAsync(item.ItemId);
                if (inventoryItem != null)
                {
                    // Update inventory quantity
                    inventoryItem.Quantity += item.Quantity;

                    // Create stock movement record
                    var movement = new StockMovement
                    {
                        ItemId = item.ItemId,
                        BranchId = order.BranchId,
                        RecordedBy = cur.UserId,
                        MovementType = "Stock In",
                        Quantity = item.Quantity,
                        ReferenceId = order.SupplierOrderId,
                        MovementDate = DateTime.UtcNow
                    };
                    _db.StockMovements.Add(movement);
                }
            }

            // Update order status
            order.Status = "Received";
            await _db.SaveChangesAsync();

            return NoContent();
        }

        [HttpDelete("{id}")]
        [RequireRole("SuperAdmin", "Owner")]
        public async Task<IActionResult> Delete(int id)
        {
            var order = await _db.SupplierOrders.FindAsync(id);
            if (order == null) return NotFound();

            // Only allow deleting cancelled orders
            if (order.Status != "Cancelled")
            {
                return BadRequest("Only cancelled orders can be deleted.");
            }

            // Delete items first
            var items = await _db.SupplierOrderItems
                .Where(soi => soi.SupplierOrderId == id)
                .ToListAsync();
            _db.SupplierOrderItems.RemoveRange(items);

            _db.SupplierOrders.Remove(order);
            await _db.SaveChangesAsync();
            return NoContent();
        }

        private async Task<List<int>> GetBranchIds(Users user)
        {
            if (user.Role == "Manager") return user.BranchId.HasValue ? new() { user.BranchId.Value } : new();
            if (!user.CafeId.HasValue) return new List<int>(); // Return empty list if no CafeId
            return await _db.Branches.Where(b => b.CafeId == user.CafeId).Select(b => b.BranchId).ToListAsync();
        }

        private async Task<SupplierOrderResponseDto?> GetOrderDto(int orderId)
        {
            var order = await _db.SupplierOrders.FindAsync(orderId);
            if (order == null) return null;

            var supplier = await _db.Suppliers.FindAsync(order.SupplierId);
            var branch = await _db.Branches.FindAsync(order.BranchId);
            var creator = await _db.Users.FindAsync(order.CreatedBy);
            var items = await _db.SupplierOrderItems
                .Where(soi => soi.SupplierOrderId == orderId)
                .ToListAsync();

            var itemDtos = new List<SupplierOrderItemResponseDto>();
            foreach (var item in items)
            {
                var inventoryItem = await _db.InventoryItems.FindAsync(item.ItemId);
                itemDtos.Add(new SupplierOrderItemResponseDto
                {
                    SupplierOrderItemId = item.SupplierOrderItemId,
                    SupplierOrderId = item.SupplierOrderId,
                    ItemId = item.ItemId,
                    ItemName = inventoryItem?.Name ?? $"Item #{item.ItemId}",
                    Unit = inventoryItem?.Unit ?? "—",
                    Quantity = item.Quantity,
                    Cost = item.Cost,
                    Subtotal = item.Quantity * item.Cost
                });
            }

            return new SupplierOrderResponseDto
            {
                SupplierOrderId = order.SupplierOrderId,
                SupplierId = order.SupplierId,
                SupplierName = supplier?.Name ?? $"Supplier #{order.SupplierId}",
                BranchId = order.BranchId,
                BranchName = branch?.Name ?? $"Branch #{order.BranchId}",
                CreatedBy = order.CreatedBy,
                CreatedByName = creator?.Name ?? $"User #{order.CreatedBy}",
                Status = order.Status ?? "Pending",
                OrderDate = order.OrderDate,
                ExpectedDelivery = order.ExpectedDelivery,
                TotalAmount = order.TotalAmount,
                Items = itemDtos
            };
        }
    }
}
