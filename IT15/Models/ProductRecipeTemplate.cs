using System.ComponentModel.DataAnnotations;

namespace IT15.Models
{
    /// <summary>
    /// Recipe template defined at cafe level by Owner.
    /// Contains ingredient names and quantities that branches will map to their inventory.
    /// </summary>
    public class ProductRecipeTemplate
    {
        [Key]
        public int TemplateId { get; set; }
        public int ProductId { get; set; }

        /// <summary>Generic ingredient name (e.g., "Coffee Beans", "Milk", "Sugar")</summary>
        public string IngredientName { get; set; }

        /// <summary>Unit of measurement (e.g., "g", "ml", "pcs")</summary>
        public string Unit { get; set; }

        /// <summary>Quantity required for this recipe</summary>
        public decimal QuantityRequired { get; set; }

        public virtual Product Product { get; set; }
    }
}
