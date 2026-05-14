# Inventory Deduction System - Implementation Guide

## Overview
The system automatically deducts inventory when POS orders are placed. This document explains how the inventory deduction logic works and how to test it.

## How It Works

### 1. Order Flow
When a cashier creates an order in the POS:

1. **Order Creation** (`OrdersController.cs`)
   - Creates an `Order` record with total amount
   - Auto-creates a `FinancialTransaction` record (Type: "Sales Revenue")

2. **Order Items Creation** (`OrderItemsController.cs`)
   - For each product in the cart, creates an `OrderItem` record
   - **Automatically triggers inventory deduction** via `DeductInventoryForProduct()` method

3. **Inventory Deduction** (`OrderItemsController.cs` - `DeductInventoryForProduct()`)
   - Retrieves product recipes (ingredient mappings)
   - For each ingredient:
     * Calculates required quantity: `recipe.QuantityRequired × order.Quantity`
     * Deducts from inventory: `item.Quantity -= deductAmount`
     * Creates `StockMovement` record with `MovementType="Sale"` for audit trail
   - Logs warning if insufficient inventory but **does not block the sale**

4. **Receipt Generation**
   - Creates a receipt record for the order

### 2. Stock Status Calculation
The system calculates stock status in real-time (`ProductsController.cs` - `GetStockStatus()`):

- **OUT OF STOCK**: Cannot make even 1 unit (any ingredient quantity < required quantity)
- **LOW STOCK**: Can make units but at least one ingredient is below threshold
- **OK**: All ingredients are above threshold

### 3. Frontend Behavior (`pos.order.tsx`)

#### Stock Status Badges
- Products show color-coded badges:
  * **Red "OUT OF STOCK"**: Product cannot be ordered
  * **Yellow "LOW STOCK"**: Product can be ordered but triggers warning
  * **No badge**: Product has sufficient stock

#### Low Stock Warning Dialog
- When user clicks "Charge" with low stock items in cart:
  * Shows warning dialog listing all low stock items
  * User can choose to:
    - **Cancel**: Return to cart without processing
    - **Proceed Anyway**: Complete the order despite low stock

#### Out of Stock Prevention
- Products marked "OUT OF STOCK" are:
  * Visually dimmed (50% opacity)
  * Disabled (cannot be clicked)
  * Cursor shows "not-allowed"

## Testing the System

### Prerequisites
1. Ensure you have:
   - Products with recipe mappings (ingredient → inventory item)
   - Inventory items with quantities
   - A Manager or Cashier account with branch access

### Test Scenario 1: Normal Order (Sufficient Stock)

1. **Setup**:
   - Product: "Iced Coffee"
   - Recipe: 10g Coffee, 1 cup Ice
   - Inventory: Coffee (100g), Ice (20 cups)

2. **Test Steps**:
   - Go to POS → Order
   - Add 2x "Iced Coffee" to cart
   - Click "Charge"
   - Order should process successfully

3. **Expected Results**:
   - Order created
   - Inventory deducted: Coffee (80g remaining), Ice (18 cups remaining)
   - Stock movements created with MovementType="Sale"
   - Financial transaction created for revenue

### Test Scenario 2: Low Stock Warning

1. **Setup**:
   - Product: "Iced Coffee"
   - Recipe: 10g Coffee, 1 cup Ice
   - Inventory: Coffee (25g, threshold 30g), Ice (20 cups)

2. **Test Steps**:
   - Go to POS → Order
   - Add 1x "Iced Coffee" to cart
   - Product should show "LOW STOCK" badge
   - Click "Charge"
   - Warning dialog should appear

3. **Expected Results**:
   - Dialog shows: "Some items in your cart have low inventory levels"
   - Lists "Iced Coffee (Qty: 1)"
   - User can cancel or proceed
   - If proceed: Order completes, inventory deducted

### Test Scenario 3: Out of Stock Prevention

1. **Setup**:
   - Product: "Iced Coffee"
   - Recipe: 10g Coffee, 1 cup Ice
   - Inventory: Coffee (5g), Ice (20 cups)

2. **Test Steps**:
   - Go to POS → Order
   - Find "Iced Coffee" in menu

3. **Expected Results**:
   - Product shows "OUT OF STOCK" badge
   - Product is dimmed and disabled
   - Cannot add to cart

### Test Scenario 4: Verify Stock Movements

1. **After completing orders**:
   - Check `StockMovements` table in database
   - Should see records with:
     * `MovementType = "Sale"`
     * `Quantity = negative value` (deduction)
     * `ReferenceId = ProductId`
     * `RecordedBy = UserId` (cashier who made the sale)

## Database Schema

### Key Tables

#### StockMovement
```sql
MovementId (PK)
ItemId (FK → InventoryItem)
BranchId (FK → Branch)
RecordedBy (FK → Users)
MovementType (string: "Sale", "Stock In", "Stock Out", etc.)
Quantity (decimal: negative for deductions)
ReferenceId (int: ProductId for sales)
MovementDate (datetime)
```

#### ProductRecipe
```sql
RecipeId (PK)
ProductId (FK → Product)
ItemId (FK → InventoryItem)
QuantityRequired (decimal: amount needed per unit)
```

## Important Notes

### Unit Matching
⚠️ **CRITICAL**: The system does NOT auto-convert units!
- Recipe unit MUST match inventory unit exactly
- Example: If recipe uses "g", inventory must be in "g"
- Mismatched units will cause incorrect deductions

### Insufficient Inventory Behavior
- System logs warning but **does not block sales**
- This allows business continuity even with stock issues
- Inventory can go negative
- Consider implementing hard blocks if needed

### Authorization
- Only **Manager** and **Cashier** roles can create orders
- They can only create orders for their assigned branch
- **Owner** and **Accountant** can view all orders but cannot create them

### Financial Integration
- Every order automatically creates a revenue transaction
- Visible in Finance → Transactions and Finance → Dashboard
- Used for profit/loss calculations

## Troubleshooting

### Issue: Inventory not deducting
**Check**:
1. Product has recipe mappings (`ProductRecipes` table)
2. Recipe `ItemId` matches actual inventory items
3. Units match between recipe and inventory
4. Backend logs for errors during `DeductInventoryForProduct()`

### Issue: Wrong stock status showing
**Check**:
1. Recipe `QuantityRequired` values are correct
2. Inventory `Quantity` and `Threshold` values are accurate
3. Units match between recipe and inventory

### Issue: Can't place order
**Check**:
1. User has Manager or Cashier role
2. User has `BranchId` assigned
3. Products belong to the user's branch
4. Backend is running and accessible

## Files Modified

### Backend
- `Controllers/Api/OrderItemsController.cs` - Inventory deduction logic
- `Controllers/Api/OrdersController.cs` - Auto-create revenue transactions
- `Controllers/Api/ProductsController.cs` - Stock status calculation
- `Models/StockMovement.cs` - Audit trail model

### Frontend
- `frontend/src/routes/pos.order.tsx` - POS UI with stock warnings
- `frontend/src/lib/api-types.ts` - TypeScript types for stock status

## Next Steps

1. **Test the complete flow**:
   - Create orders with different stock levels
   - Verify inventory deductions
   - Check stock movements table
   - Confirm financial transactions

2. **Monitor in production**:
   - Watch for negative inventory
   - Review stock movement logs
   - Adjust thresholds as needed

3. **Future enhancements**:
   - Add hard blocks for out-of-stock items (optional)
   - Implement unit conversion system
   - Add inventory alerts/notifications
   - Create inventory reports showing deduction history
