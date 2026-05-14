using System;
using System.Collections.Generic;

namespace IT15.TempModels;

public partial class ProductRecipeTemplate
{
    public int TemplateId { get; set; }

    public int ProductId { get; set; }

    public string IngredientName { get; set; } = null!;

    public string Unit { get; set; } = null!;

    public decimal QuantityRequired { get; set; }

    public virtual Product Product { get; set; } = null!;
}
