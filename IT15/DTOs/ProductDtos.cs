namespace IT15.DTOs
{
    // ── Product ──
    public class ProductResponseDto
    {
        public int ProductId { get; set; }
        public int? CafeId { get; set; }
        public int? BranchId { get; set; }
        public string Name { get; set; }
        public string Category { get; set; }
        public decimal Price { get; set; }
        public string Status { get; set; }
        public List<ProductRecipeTemplateDto>? RecipeTemplates { get; set; }
        public string? StockStatus { get; set; } // "ok", "low", "out"
    }

    public class ProductCreateDto
    {
        public int? CafeId { get; set; }
        public int? BranchId { get; set; }
        public string Name { get; set; }
        public string Category { get; set; }
        public decimal Price { get; set; }
        public string Status { get; set; }
        public List<ProductRecipeTemplateDto>? RecipeTemplates { get; set; }
    }

    // ── ProductRecipeTemplate (Cafe-level recipe template) ──
    public class ProductRecipeTemplateDto
    {
        public int? TemplateId { get; set; }
        public string IngredientName { get; set; }
        public string Unit { get; set; }
        public decimal QuantityRequired { get; set; }
    }

    // ── ProductRecipe (Branch-specific recipe mapping to inventory) ──
    public class ProductRecipeResponseDto
    {
        public int RecipeId { get; set; }
        public int ProductId { get; set; }
        public int ItemId { get; set; }
        public decimal QuantityRequired { get; set; }
    }

    public class ProductRecipeCreateDto
    {
        public int ProductId { get; set; }
        public int ItemId { get; set; }
        public decimal QuantityRequired { get; set; }
    }
}
