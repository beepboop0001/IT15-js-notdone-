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
    public class OrderItemsController : ControllerBase
    {
        private readonly CafeDbContext _db;
        public OrderItemsController(CafeDbContext db) => _db = db;

        [HttpGet]
        [RequireRole("SuperAdmin", "Owner", "Manager", "Cashier", "Accountant")]
        public async Task<ActionResult<IEnumerable<OrderItemResponseDto>>> GetAll([FromQuery] int? orderId = null)
        {
            var q = _db.OrderItems.AsNoTracking().AsQueryable();
            if (orderId.HasValue) q = q.Where(oi => oi.OrderId == orderId.Value);
            var items = await q.ToListAsync();
            return Ok(items.Select(Map));
        }

        [HttpGet("{id}")]
        [RequireRole("SuperAdmin", "Owner", "Manager", "Cashier", "Accountant")]
        public async Task<ActionResult<OrderItemResponseDto>> Get(int id)
        {
            var e = await _db.OrderItems.FindAsync(id);
            if (e == null) return NotFound();
            return Ok(Map(e));
        }

        [HttpPost]
        [RequireRole("SuperAdmin", "Owner", "Manager", "Cashier")]
        public async Task<ActionResult<OrderItemResponseDto>> Create(OrderItemCreateDto dto)
        {
            var e = new OrderItem
            {
                OrderId = dto.OrderId, ProductId = dto.ProductId,
                Quantity = dto.Quantity, UnitPrice = dto.UnitPrice, SubTotal = dto.SubTotal
            };
            _db.OrderItems.Add(e);
            await _db.SaveChangesAsync();

            // Automatically deduct inventory based on product recipes
            await DeductInventoryForProduct(dto.ProductId, dto.Quantity);

            return CreatedAtAction(nameof(Get), new { id = e.OrderItemId }, Map(e));
        }

        /// <summary>
        /// Deducts inventory for a product based on its recipe mappings.
        /// Creates stock movement records for audit trail.
        /// </summary>
        private async Task DeductInventoryForProduct(int productId, int quantity)
        {
            var cur = HttpContext.GetCurrentUser()!;
            
            // Get product recipes (ingredient mappings)
            var recipes = await _db.ProductRecipes
                .Include(pr => pr.InventoryItem)
                .Where(pr => pr.ProductId == productId)
                .ToListAsync();

            if (recipes.Count == 0)
            {
                // No recipe mapping - skip inventory deduction
                // This allows products without recipes to still be sold
                return;
            }

            foreach (var recipe in recipes)
            {
                var item = recipe.InventoryItem;
                var deductAmount = recipe.QuantityRequired * quantity;

                // Check if enough inventory is available
                if (item.Quantity < deductAmount)
                {
                    // Log warning but don't block the sale
                    // In a production system, you might want to throw an exception here
                    Console.WriteLine($"Warning: Insufficient inventory for {item.Name}. Required: {deductAmount}, Available: {item.Quantity}");
                }

                // Deduct from inventory
                item.Quantity -= deductAmount;

                // Create stock movement record for audit trail
                var movement = new StockMovement
                {
                    ItemId = item.ItemId,
                    BranchId = item.BranchId,
                    RecordedBy = cur.UserId,
                    MovementType = "Sale",
                    Quantity = -deductAmount, // Negative for deduction
                    ReferenceId = productId,
                    MovementDate = DateTime.UtcNow
                };
                _db.StockMovements.Add(movement);
            }

            await _db.SaveChangesAsync();
        }

        [HttpPut("{id}")]
        [RequireRole("SuperAdmin", "Owner", "Manager")]
        public async Task<IActionResult> Update(int id, OrderItemCreateDto dto)
        {
            var e = await _db.OrderItems.FindAsync(id);
            if (e == null) return NotFound();
            e.OrderId = dto.OrderId; e.ProductId = dto.ProductId;
            e.Quantity = dto.Quantity; e.UnitPrice = dto.UnitPrice; e.SubTotal = dto.SubTotal;
            await _db.SaveChangesAsync();
            return NoContent();
        }

        [HttpDelete("{id}")]
        [RequireRole("SuperAdmin", "Owner", "Manager")]
        public async Task<IActionResult> Delete(int id)
        {
            var e = await _db.OrderItems.FindAsync(id);
            if (e == null) return NotFound();
            _db.OrderItems.Remove(e);
            await _db.SaveChangesAsync();
            return NoContent();
        }

        private static OrderItemResponseDto Map(OrderItem e) => new()
        {
            OrderItemId = e.OrderItemId, OrderId = e.OrderId, ProductId = e.ProductId,
            Quantity = e.Quantity, UnitPrice = e.UnitPrice, SubTotal = e.SubTotal
        };
    }
}
