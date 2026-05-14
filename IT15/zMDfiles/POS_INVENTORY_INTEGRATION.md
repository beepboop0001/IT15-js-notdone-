# POS & Inventory Integration - Implementation Guide

## Overview
This document describes the complete integration between the POS (Point of Sale) and Inventory systems in Brewlytics.

## Architecture

### 1. Product Template System (Cafe Owner)
- **Owner creates product templates** at cafe level with recipe templates
- Recipe templates contain **generic ingredient names** (e.g., "Coffee Beans: 20g", "Milk: 100ml")
- Templates are visible to all branches

### 2. Recipe Mapping (Manager)
- **Managers map recipe templates to actual inventory items**
- Example: "Coffee Beans" → "Arabica Coffee Beans" (from inventory)
- Mapping is stored in `ProductRecipes` table
- Each branch can have different inventory items for the same template

### 3. Automatic Inventory Deduction (POS)
- When an order is placed in POS, inventory is **automatically deducted**
- System looks up product recipes and deducts the required quantities
- Creates audit trail in `StockMovements` table

## Database Schema

### Key Tables

#### ProductRecipeTemplate (Cafe Level)
```
- TemplateId (PK)
- ProductId (FK to Products)
- IngredientName (string) - Generic name
- Unit (string) - g, ml, pcs, etc.
- QuantityRequired (decimal)
```

#### ProductRecipe (Branch Level)
```
- RecipeId (PK)
- ProductId (FK to Products)
- ItemId (FK to InventoryItems)
- QuantityRequired (decimal)
```

#### InventoryItem (Branch Level)
```
- ItemId (PK)
- BranchId (FK to Branches)
- Name (string)
- Unit (string)
- Quantity (decimal) - Current stock
- Threshold (decimal) - Low stock warning level
```

#### StockMovement (Audit Trail)
```
- MovementId (PK)
- ItemId (FK to InventoryItems)
- BranchId (FK to Branches)
- RecordedBy (FK to Users)
- MovementType (string) - "Sale", "Stock In", "Stock Out", etc.
- Quantity (decimal) - Positive for additions, negative for deductions
- ReferenceId (int?) - Reference to Order/Product
- MovementDate (DateTime)
```

## Workflow

### Step 1: Cafe Owner Creates Product Template
1. Owner goes to **Products → Product List**
2. Clicks **"Add Product"**
3. Fills in product details (name, category, price)
4. Adds **recipe template ingredients**:
   - Ingredient Name: "Coffee Beans"
   - Unit: "g"
   - Quantity: 20
5. Saves the product template

### Step 2: Manager Makes Product Available
1. Manager goes to **Products → Product List**
2. Sees **"Cafe Product Templates"** section
3. Clicks **"Make Available"** on desired products
4. Product is now available at the branch

### Step 3: Manager Maps Recipe to Inventory
1. Manager goes to **Products → Recipe Mapping**
2. Sees all products with recipe templates
3. For each ingredient:
   - Selects corresponding inventory item from dropdown
   - Example: "Coffee Beans" → "Arabica Coffee Beans"
4. Clicks **"Save Mapping"**

### Step 4: Manager Adds Inventory
1. Manager goes to **Inventory → Inventory Dashboard**
2. Adds inventory items (if not already added):
   - Name: "Arabica Coffee Beans"
   - Unit: "g"
   - Quantity: 5000
   - Threshold: 500
3. Uses **Stock In** to receive new inventory

### Step 5: Cashier Creates Order (POS)
1. Cashier goes to **POS → Order Screen**
2. Selects products and quantities
3. Clicks **"Charge"** to complete order
4. **System automatically**:
   - Creates order and order items
   - Looks up product recipes
   - Deducts inventory quantities
   - Creates stock movement records

## API Endpoints

### Products
- `GET /api/products` - Get products (Owner sees templates, Manager sees templates + branch products)
- `POST /api/products` - Create product (Owner creates template, Manager creates branch product)

### Product Recipes (Recipe Mapping)
- `GET /api/productrecipes` - Get all recipe mappings
- `POST /api/productrecipes` - Create recipe mapping
- `DELETE /api/productrecipes/{id}` - Delete recipe mapping

### Inventory Items
- `GET /api/inventoryitems` - Get inventory items for branch
- `POST /api/inventoryitems` - Add inventory item
- `PUT /api/inventoryitems/{id}` - Update inventory item

### Orders (POS)
- `POST /api/orders` - Create order
- `POST /api/orderitems` - Create order item (automatically deducts inventory)

### Stock Movements (Audit Trail)
- `GET /api/stockmovements` - Get stock movement history
- `POST /api/stockmovements` - Manual stock adjustment

## Features

### ✅ Implemented
1. **Product Template System** - Owner creates templates with recipes
2. **Recipe Mapping UI** - Manager maps templates to inventory
3. **Automatic Inventory Deduction** - POS automatically deducts inventory
4. **Audit Trail** - All inventory changes tracked in StockMovements
5. **Low Stock Warnings** - Threshold-based warnings (UI pending)

### 🔄 Pending
1. **Low Stock Alerts** - Visual warnings in POS when inventory is low
2. **Inventory Reports** - Stock level reports and analytics
3. **Supplier Integration** - Automatic reorder when stock is low
4. **Batch/Lot Tracking** - Track inventory by batch/lot number
5. **Expiry Date Tracking** - Track and alert on expiring inventory

## Code Changes

### Backend
- **OrderItemsController.cs** - Added `DeductInventoryForProduct()` method
- **ProductsController.cs** - Updated to return cafe templates for managers
- **ProductRecipesController.cs** - Already existed, no changes needed

### Frontend
- **products.index.tsx** - Shows cafe templates with "Make Available" button
- **products.recipe-mapping.tsx** - New page for mapping recipes to inventory
- **pos.order.tsx** - Filters to only show branch products
- **app-shell.tsx** - Added "Recipe Mapping" to navigation

## Testing Checklist

### As Cafe Owner:
- [ ] Create product template with recipe ingredients
- [ ] Verify template appears in Product List
- [ ] Verify template appears in Recipes page

### As Manager:
- [ ] See cafe templates in Product List
- [ ] Click "Make Available" to add product to branch
- [ ] Go to Recipe Mapping
- [ ] Map each ingredient to inventory item
- [ ] Save mapping
- [ ] Verify mapping is saved (refresh page)

### As Manager (Inventory):
- [ ] Add inventory items (Inventory Dashboard)
- [ ] Use Stock In to add quantities
- [ ] Verify quantities are updated

### As Cashier (POS):
- [ ] Go to POS Order Screen
- [ ] Add products to cart
- [ ] Complete order
- [ ] Verify inventory is deducted (check Inventory Dashboard)
- [ ] Verify stock movement is recorded

## Notes

### Insufficient Inventory
- Currently, the system **logs a warning** but **does not block the sale**
- This allows sales to continue even with low/negative inventory
- In production, you may want to:
  - Block sales when inventory is insufficient
  - Show warning to cashier
  - Allow override with manager approval

### Recipe Mapping
- Products without recipe mappings can still be sold
- Inventory deduction only happens if recipes are mapped
- This allows flexibility for services or non-inventory products

### Stock Movements
- All inventory changes are tracked with:
  - Movement type (Sale, Stock In, Stock Out, etc.)
  - Quantity (negative for deductions)
  - User who recorded the change
  - Reference ID (product/order)
  - Timestamp

## Future Enhancements

1. **Real-time Inventory Sync** - WebSocket updates for live inventory levels
2. **Multi-location Transfers** - Transfer inventory between branches
3. **Waste Tracking** - Track spoilage and waste
4. **Recipe Costing** - Calculate product cost based on ingredient costs
5. **Profit Margin Analysis** - Compare selling price vs ingredient cost
6. **Predictive Ordering** - ML-based inventory forecasting
7. **Barcode Scanning** - Scan products and inventory items
8. **Mobile POS** - Mobile app for POS operations

## Support

For questions or issues, contact the development team or refer to the main documentation.

---
**Last Updated:** 2026-05-10
**Version:** 1.0
