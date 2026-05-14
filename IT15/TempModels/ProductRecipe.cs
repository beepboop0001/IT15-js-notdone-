using System;
using System.Collections.Generic;

namespace IT15.TempModels;

public partial class ProductRecipe
{
    public int RecipeId { get; set; }

    public int ProductId { get; set; }

    public int ItemId { get; set; }

    public decimal QuantityRequired { get; set; }

    public virtual InventoryItem Item { get; set; } = null!;

    public virtual Product Product { get; set; } = null!;
}
