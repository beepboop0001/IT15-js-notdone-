# Product Template System Implementation

## Overview
Implemented a centralized product catalog system where Cafe Owners create product templates with recipe templates that all branches can reference.

## Architecture

### 1. **Cafe-Level Product Templates** (Owner creates)
- Products with `CafeId` (not tied to any branch)
- Include recipe templates with generic ingredient names
- Serve as the master catalog for all branches

### 2. **Recipe Templates** (Part of product template)
- Generic ingredient names (e.g., "Coffee Beans", "Milk", "Sugar")
- Quantity and unit specifications
- All branches see the same recipe requirements

### 3. **Branch-Level Products** (Manager creates - optional)
- Products with `BranchId` (branch-specific)
- Can have their own recipes mapped to branch inventory

## Database Changes

### New Table: `ProductRecipeTemplates`
```sql
- TemplateId (PK)
- ProductId (FK to Products)
- IngredientName (string) - Generic name like "Coffee Beans"
- Unit (string) - "g", "ml", "pcs", etc.
- QuantityRequired (decimal)
```

### Modified Table: `Products`
```sql
- CafeId (nullable) - For cafe-level templates
- BranchId (nullable) - For branch-specific products
- One of CafeId or BranchId must be set
```

## API Changes

### ProductsController

**GET /api/products**
- Owner: Returns cafe-level product templates with recipe templates
- Manager/Cashier: Returns branch-specific products
- SuperAdmin: Returns all products

**POST /api/products**
- Owner: Creates cafe-level product template with recipe templates
- Manager: Creates branch-specific product
- Accepts `RecipeTemplates` array in request body

**PUT /api/products/{id}**
- Updates product and recipe templates
- Owner can update cafe-level templates
- Manager can update branch products

### DTOs Updated

**ProductResponseDto**
```csharp
{
    ProductId, CafeId?, BranchId?,
    Name, Category, Price, Status,
    RecipeTemplates?: List<ProductRecipeTemplateDto>
}
```

**ProductCreateDto**
```csharp
{
    CafeId?, BranchId?,
    Name, Category, Price, Status,
    RecipeTemplates?: List<ProductRecipeTemplateDto>
}
```

**ProductRecipeTemplateDto** (New)
```csharp
{
    TemplateId?, IngredientName, Unit, QuantityRequired
}
```

## Usage Flow

### For Cafe Owner:
1. Navigate to Products page
2. Click "Add Product"
3. Fill in product details (Name, Category, Price)
4. Add recipe ingredients:
   - Ingredient Name: "Coffee Beans"
   - Unit: "g"
   - Quantity: 20
5. Click "Create Product"
6. Product template is now available to all branches

### For Branch Manager:
1. Can view cafe-level product templates (read-only)
2. Can create branch-specific products if needed
3. Later: Will map template ingredients to their inventory items

## Next Steps (Not Yet Implemented)

1. **Frontend Updates**:
   - Update `frontend/src/routes/products.tsx` to:
     - Show recipe template fields instead of inventory item dropdown
     - Allow adding multiple ingredients with name, unit, quantity
     - Remove branch selection for Owner (auto-use CafeId)

2. **Branch Inventory Mapping** (Future feature):
   - Create a page where managers map template ingredients to inventory
   - Example: "Coffee Beans" → "Arabica Beans" (from branch inventory)
   - Store mappings in `ProductRecipe` table

3. **POS Integration**:
   - When selling a product, deduct from mapped inventory items
   - Use recipe template quantities for deduction

## Migration Applied
- Migration: `20260509094954_AddProductTemplatesAndRecipeTemplates`
- Status: ✅ Applied successfully

## Files Modified
- `Models/Product.cs` - Added CafeId, made BranchId nullable
- `Models/ProductRecipeTemplate.cs` - New model
- `Models/Cafe.cs` - Added Products collection
- `Data/CafeDbContext.cs` - Added ProductRecipeTemplates DbSet and relationships
- `Controllers/Api/ProductsController.cs` - Complete rewrite for template support
- `DTOs/ProductDtos.cs` - Added template DTOs

## Testing Checklist
- [ ] Owner can create product with recipe templates
- [ ] Recipe templates are saved and returned with product
- [ ] Manager cannot see owner's templates (only branch products)
- [ ] Owner can update product and recipe templates
- [ ] Recipe templates are deleted when product is deleted (cascade)
- [ ] Frontend shows recipe template fields (not yet implemented)

---
**Status**: Backend implementation complete ✅  
**Next**: Update frontend to use new API structure
