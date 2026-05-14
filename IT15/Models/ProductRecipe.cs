using System.ComponentModel.DataAnnotations;

namespace IT15.Models
{
    public class ProductRecipe
    {
        [Key]
        public int RecipeId { get; set; }
        public int ProductId { get; set; }
        public int ItemId { get; set; }

        public decimal QuantityRequired { get; set; }

        public virtual Product Product { get; set; }
        public virtual InventoryItem InventoryItem { get; set; }
    }
}
