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
    public class ProductsController : ControllerBase
    {
        private readonly CafeDbContext _db;
        public ProductsController(CafeDbContext db) => _db = db;

        /// <summary>
        /// Get products. Owner sees cafe-level templates. Manager/Cashier see cafe templates + branch products.
        /// </summary>
        [HttpGet]
        [RequireRole("SuperAdmin", "Owner", "Manager", "Cashier")]
        public async Task<ActionResult<IEnumerable<ProductResponseDto>>> GetAll()
        {
            var cur = HttpContext.GetCurrentUser()!;
            var q = _db.Products.Include(p => p.RecipeTemplates).AsNoTracking().AsQueryable();
            
            if (cur.Role == "SuperAdmin")
            {
                // SuperAdmin sees all products
            }
            else if (cur.Role == "Owner")
            {
                // Owner sees cafe-level product templates
                q = q.Where(p => p.CafeId == cur.CafeId && p.BranchId == null);
            }
            else if (cur.Role == "Manager" || cur.Role == "Cashier")
            {
                // Manager/Cashier see cafe-level templates (for their cafe) + branch-specific products
                q = q.Where(p => (p.CafeId == cur.CafeId && p.BranchId == null) || p.BranchId == cur.BranchId);
            }
            
            var items = await q.ToListAsync();
            var result = new List<ProductResponseDto>();

            foreach (var item in items)
            {
                var dto = MapProduct(item);
                
                // Calculate stock status for branch products
                if (item.BranchId.HasValue)
                {
                    dto.StockStatus = await GetStockStatus(item.ProductId);
                }
                
                result.Add(dto);
            }

            return Ok(result);
        }

        /// <summary>
        /// Check stock status for a product based on its recipe mappings
        /// </summary>
        private async Task<string> GetStockStatus(int productId)
        {
            var recipes = await _db.ProductRecipes
                .Include(pr => pr.InventoryItem)
                .Where(pr => pr.ProductId == productId)
                .ToListAsync();

            if (recipes.Count == 0)
            {
                return "ok"; // No recipe mapping, no stock check
            }

            bool hasLowStock = false;
            bool hasOutOfStock = false;

            foreach (var recipe in recipes)
            {
                var item = recipe.InventoryItem;
                var requiredQty = recipe.QuantityRequired;

                // Check if out of stock (can't make even 1 unit)
                if (item.Quantity < requiredQty)
                {
                    hasOutOfStock = true;
                    break;
                }

                // Check if low stock (below threshold)
                if (item.Quantity < item.Threshold)
                {
                    hasLowStock = true;
                }
            }

            if (hasOutOfStock) return "out";
            if (hasLowStock) return "low";
            return "ok";
        }

        [HttpGet("{id}")]
        [RequireRole("SuperAdmin", "Owner", "Manager", "Cashier")]
        public async Task<ActionResult<ProductResponseDto>> Get(int id)
        {
            var cur = HttpContext.GetCurrentUser()!;
            var e = await _db.Products.Include(p => p.RecipeTemplates).FirstOrDefaultAsync(p => p.ProductId == id);
            if (e == null) return NotFound();
            
            // Authorization check
            if (cur.Role == "Owner" && e.CafeId != cur.CafeId) return Forbid();
            if ((cur.Role == "Manager" || cur.Role == "Cashier") && e.BranchId != cur.BranchId) return Forbid();
            
            return Ok(MapProduct(e));
        }

        /// <summary>
        /// Owner creates cafe-level product template with recipe template.
        /// Manager creates branch-specific product.
        /// </summary>
        [HttpPost]
        [RequireRole("SuperAdmin", "Owner", "Manager")]
        public async Task<ActionResult<ProductResponseDto>> Create(ProductCreateDto dto)
        {
            var cur = HttpContext.GetCurrentUser()!;
            
            Product e;
            if (cur.Role == "Owner")
            {
                // Owner creates cafe-level product template
                e = new Product
                {
                    CafeId = cur.CafeId,
                    BranchId = null,
                    Name = dto.Name,
                    Category = dto.Category,
                    Price = dto.Price,
                    Status = dto.Status
                };
            }
            else if (cur.Role == "Manager")
            {
                // Manager creates branch-specific product
                e = new Product
                {
                    CafeId = null,
                    BranchId = cur.BranchId,
                    Name = dto.Name,
                    Category = dto.Category,
                    Price = dto.Price,
                    Status = dto.Status
                };
            }
            else
            {
                // SuperAdmin can create either
                e = new Product
                {
                    CafeId = dto.CafeId,
                    BranchId = dto.BranchId,
                    Name = dto.Name,
                    Category = dto.Category,
                    Price = dto.Price,
                    Status = dto.Status
                };
            }
            
            _db.Products.Add(e);
            await _db.SaveChangesAsync();
            
            // Add recipe templates if provided (for cafe-level products)
            if (dto.RecipeTemplates != null && dto.RecipeTemplates.Count > 0 && e.CafeId.HasValue)
            {
                foreach (var template in dto.RecipeTemplates)
                {
                    _db.ProductRecipeTemplates.Add(new ProductRecipeTemplate
                    {
                        ProductId = e.ProductId,
                        IngredientName = template.IngredientName,
                        Unit = template.Unit,
                        QuantityRequired = template.QuantityRequired
                    });
                }
                await _db.SaveChangesAsync();
            }
            
            // Reload with templates
            e = await _db.Products.Include(p => p.RecipeTemplates).FirstAsync(p => p.ProductId == e.ProductId);
            
            return CreatedAtAction(nameof(Get), new { id = e.ProductId }, MapProduct(e));
        }

        [HttpPut("{id}")]
        [RequireRole("SuperAdmin", "Owner", "Manager")]
        public async Task<IActionResult> Update(int id, ProductCreateDto dto)
        {
            var cur = HttpContext.GetCurrentUser()!;
            var e = await _db.Products.Include(p => p.RecipeTemplates).FirstOrDefaultAsync(p => p.ProductId == id);
            if (e == null) return NotFound();
            
            // Authorization check
            if (cur.Role == "Owner" && e.CafeId != cur.CafeId) return Forbid();
            if (cur.Role == "Manager" && e.BranchId != cur.BranchId) return Forbid();
            
            e.Name = dto.Name;
            e.Category = dto.Category;
            e.Price = dto.Price;
            e.Status = dto.Status;
            
            // Update recipe templates if provided (for cafe-level products)
            if (dto.RecipeTemplates != null && e.CafeId.HasValue)
            {
                // Remove old templates
                _db.ProductRecipeTemplates.RemoveRange(e.RecipeTemplates);
                
                // Add new templates
                foreach (var template in dto.RecipeTemplates)
                {
                    _db.ProductRecipeTemplates.Add(new ProductRecipeTemplate
                    {
                        ProductId = e.ProductId,
                        IngredientName = template.IngredientName,
                        Unit = template.Unit,
                        QuantityRequired = template.QuantityRequired
                    });
                }
            }
            
            await _db.SaveChangesAsync();
            return NoContent();
        }

        [HttpDelete("{id}")]
        [RequireRole("SuperAdmin", "Owner", "Manager")]
        public async Task<IActionResult> Delete(int id)
        {
            var cur = HttpContext.GetCurrentUser()!;
            var e = await _db.Products.FindAsync(id);
            if (e == null) return NotFound();
            
            // Authorization check
            if (cur.Role == "Owner" && e.CafeId != cur.CafeId) return Forbid();
            if (cur.Role == "Manager" && e.BranchId != cur.BranchId) return Forbid();
            
            _db.Products.Remove(e);
            try { await _db.SaveChangesAsync(); }
            catch (DbUpdateException) { return Conflict("Cannot delete: related records exist."); }
            return NoContent();
        }

        private static ProductResponseDto MapProduct(Product e) => new()
        {
            ProductId = e.ProductId,
            CafeId = e.CafeId,
            BranchId = e.BranchId,
            Name = e.Name,
            Category = e.Category,
            Price = e.Price,
            Status = e.Status,
            RecipeTemplates = e.RecipeTemplates?.Select(rt => new ProductRecipeTemplateDto
            {
                TemplateId = rt.TemplateId,
                IngredientName = rt.IngredientName,
                Unit = rt.Unit,
                QuantityRequired = rt.QuantityRequired
            }).ToList()
        };
    }
}
