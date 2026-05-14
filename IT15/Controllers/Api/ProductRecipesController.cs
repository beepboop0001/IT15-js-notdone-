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
    public class ProductRecipesController : ControllerBase
    {
        private readonly CafeDbContext _db;
        public ProductRecipesController(CafeDbContext db) => _db = db;

        [HttpGet]
        [RequireRole("SuperAdmin", "Owner", "Manager")]
        public async Task<ActionResult<IEnumerable<ProductRecipeResponseDto>>> GetAll()
        {
            var items = await _db.ProductRecipes
                .AsNoTracking()
                .Select(pr => new ProductRecipe
                {
                    RecipeId = pr.RecipeId,
                    ProductId = pr.ProductId,
                    ItemId = pr.ItemId,
                    QuantityRequired = pr.QuantityRequired
                })
                .ToListAsync();
            return Ok(items.Select(Map));
        }

        [HttpGet("{id}")]
        [RequireRole("SuperAdmin", "Owner", "Manager")]
        public async Task<ActionResult<ProductRecipeResponseDto>> Get(int id)
        {
            var e = await _db.ProductRecipes.FindAsync(id);
            if (e == null) return NotFound();
            return Ok(Map(e));
        }

        [HttpPost]
        [RequireRole("SuperAdmin", "Owner", "Manager")]
        public async Task<ActionResult<ProductRecipeResponseDto>> Create(ProductRecipeCreateDto dto)
        {
            var e = new ProductRecipe
            {
                ProductId = dto.ProductId, ItemId = dto.ItemId, QuantityRequired = dto.QuantityRequired
            };
            _db.ProductRecipes.Add(e);
            await _db.SaveChangesAsync();
            return CreatedAtAction(nameof(Get), new { id = e.RecipeId }, Map(e));
        }

        [HttpPut("{id}")]
        [RequireRole("SuperAdmin", "Owner", "Manager")]
        public async Task<IActionResult> Update(int id, ProductRecipeCreateDto dto)
        {
            var e = await _db.ProductRecipes.FindAsync(id);
            if (e == null) return NotFound();
            e.ProductId = dto.ProductId; e.ItemId = dto.ItemId; e.QuantityRequired = dto.QuantityRequired;
            await _db.SaveChangesAsync();
            return NoContent();
        }

        [HttpDelete("{id}")]
        [RequireRole("SuperAdmin", "Owner")]
        public async Task<IActionResult> Delete(int id)
        {
            var e = await _db.ProductRecipes.FindAsync(id);
            if (e == null) return NotFound();
            _db.ProductRecipes.Remove(e);
            await _db.SaveChangesAsync();
            return NoContent();
        }

        private static ProductRecipeResponseDto Map(ProductRecipe e) => new()
        {
            RecipeId = e.RecipeId, ProductId = e.ProductId,
            ItemId = e.ItemId, QuantityRequired = e.QuantityRequired
        };
    }
}
