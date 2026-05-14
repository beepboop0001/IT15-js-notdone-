using System;
using System.Collections.Generic;

namespace IT15.TempModels;

public partial class Product
{
    public int ProductId { get; set; }

    public int? CafeId { get; set; }

    public int? BranchId { get; set; }

    public string Name { get; set; } = null!;

    public string Category { get; set; } = null!;

    public decimal Price { get; set; }

    public string Status { get; set; } = null!;

    public virtual Branch? Branch { get; set; }

    public virtual Cafe? Cafe { get; set; }

    public virtual ICollection<OrderItem> OrderItems { get; set; } = new List<OrderItem>();

    public virtual ICollection<ProductRecipeTemplate> ProductRecipeTemplates { get; set; } = new List<ProductRecipeTemplate>();

    public virtual ICollection<ProductRecipe> ProductRecipes { get; set; } = new List<ProductRecipe>();
}
