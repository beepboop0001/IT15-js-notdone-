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
    public class SupplierOrderItemsController : ControllerBase
    {
        private readonly CafeDbContext _db;
        public SupplierOrderItemsController(CafeDbContext db) => _db = db;

        [HttpGet]
        [RequireRole("SuperAdmin", "Owner", "Manager")]
        public async Task<ActionResult<IEnumerable<SupplierOrderItemResponseDto>>> GetAll()
        {
            var items = await _db.SupplierOrderItems
                .AsNoTracking()
                .ToListAsync();

            var result = new List<SupplierOrderItemResponseDto>();
            foreach (var item in items)
            {
                var inventoryItem = await _db.InventoryItems.FindAsync(item.ItemId);
                result.Add(new SupplierOrderItemResponseDto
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
            return Ok(result);
        }

        [HttpGet("{id}")]
        [RequireRole("SuperAdmin", "Owner", "Manager")]
        public async Task<ActionResult<SupplierOrderItemResponseDto>> Get(int id)
        {
            var item = await _db.SupplierOrderItems.FindAsync(id);
            if (item == null) return NotFound();

            var inventoryItem = await _db.InventoryItems.FindAsync(item.ItemId);
            return Ok(new SupplierOrderItemResponseDto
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

        // Note: Create and Update are now handled through SupplierOrdersController
        // Individual item management is done as part of the order

        [HttpDelete("{id}")]
        [RequireRole("SuperAdmin", "Owner")]
        public async Task<IActionResult> Delete(int id)
        {
            var e = await _db.SupplierOrderItems.FindAsync(id);
            if (e == null) return NotFound();
            _db.SupplierOrderItems.Remove(e);
            await _db.SaveChangesAsync();
            return NoContent();
        }
    }
}
