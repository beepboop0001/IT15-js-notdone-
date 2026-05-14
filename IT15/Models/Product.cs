using System.ComponentModel.DataAnnotations;

namespace IT15.Models
{
    public class Product
    {
        [Key]
        public int ProductId { get; set; }
        
        /// <summary>
        /// CafeId for cafe-level product templates (Owner creates these).
        /// Null for branch-specific products.
        /// </summary>
        public int? CafeId { get; set; }
        
        /// <summary>
        /// BranchId for branch-specific products (Manager creates these).
        /// Null for cafe-level templates.
        /// </summary>
        public int? BranchId { get; set; }

        public string Name { get; set; }
        public string Category { get; set; }
        public decimal Price { get; set; }
        public string Status { get; set; }

        public virtual Cafe Cafe { get; set; }
        public virtual Branch Branch { get; set; }
        public virtual ICollection<OrderItem> OrderItems { get; set; } = new List<OrderItem>();
        
        /// <summary>Branch-specific recipes that map to actual inventory items</summary>
        public virtual ICollection<ProductRecipe> ProductRecipes { get; set; } = new List<ProductRecipe>();
        
        /// <summary>Cafe-level recipe templates with generic ingredient names</summary>
        public virtual ICollection<ProductRecipeTemplate> RecipeTemplates { get; set; } = new List<ProductRecipeTemplate>();
    }
}
