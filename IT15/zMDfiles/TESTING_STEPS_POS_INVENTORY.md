# Testing Steps: POS + Inventory Integration

## Prerequisites
- Backend server running on http://localhost:5157
- Frontend built and deployed to wwwroot
- Browser refreshed (Ctrl+F5)

## Test Accounts
- **Owner**: owner@brewlytics.dev / password123
- **Manager**: (Create one in Employee Accounts if needed)
- **Cashier**: (Create one in Employee Accounts if needed)

---

## Phase 1: Setup (As Cafe Owner)

### Step 1: Create Product Template with Recipe
1. **Login as Owner** (owner@brewlytics.dev)
2. Navigate to **Products → Product List**
3. Click **"Add Product"**
4. Fill in product details:
   - Product Name: `Cappuccino`
   - Category: `Coffee`
   - Price: `150`
   - Status: `Active`
5. In **Recipe Template** section, click **"Add Ingredient"**
6. Add first ingredient:
   - Ingredient Name: `Coffee Beans`
   - Unit: `g` (grams)
   - Quantity: `20`
7. Click **"Add Ingredient"** again
8. Add second ingredient:
   - Ingredient Name: `Milk`
   - Unit: `ml` (milliliters)
   - Quantity: `200`
9. Click **"Create Product"**
10. ✅ **Verify**: Product appears in Product List with "2 ingredients"

### Step 2: View Recipe Template
1. Navigate to **Products → Recipes**
2. ✅ **Verify**: See "Cappuccino" card with 2 ingredients listed
3. ✅ **Verify**: Shows "Coffee Beans: 20 g" and "Milk: 200 ml"

---

## Phase 2: Branch Setup (As Manager)

### Step 1: Login as Manager
1. **Logout** from Owner account
2. **Login as Manager** (or create a manager account first)
3. ✅ **Verify**: See branch name in top-right corner

### Step 2: Make Product Available at Branch
1. Navigate to **Products → Product List**
2. ✅ **Verify**: See two sections:
   - "Cafe Product Templates" (dashed border)
   - "Your Branch Products" (if any)
3. In **Cafe Product Templates**, find "Cappuccino"
4. Click **"Make Available"** button
5. ✅ **Verify**: Toast message "Cappuccino is now available at your branch"
6. ✅ **Verify**: Product moves to "Your Branch Products" section

### Step 3: Add Inventory Items
1. Navigate to **Inventory → Inventory Dashboard**
2. Click **"Add Item"** (or similar button)
3. Add first inventory item:
   - Name: `Arabica Coffee Beans`
   - Unit: `g`
   - Quantity: `5000`
   - Threshold: `500`
4. Click **"Save"** or **"Add"**
5. ✅ **Verify**: Item appears in inventory list with 5000g

6. Click **"Add Item"** again
7. Add second inventory item:
   - Name: `Fresh Milk`
   - Unit: `ml`
   - Quantity: `10000`
   - Threshold: `1000`
8. Click **"Save"** or **"Add"**
9. ✅ **Verify**: Item appears in inventory list with 10000ml

### Step 4: Map Recipe to Inventory
1. Navigate to **Products → Recipe Mapping**
2. ✅ **Verify**: See "Cappuccino" card with 2 ingredients to map
3. For **"Coffee Beans"** ingredient:
   - Click dropdown
   - Select **"Arabica Coffee Beans (5000 g available)"**
4. For **"Milk"** ingredient:
   - Click dropdown
   - Select **"Fresh Milk (10000 ml available)"**
5. ✅ **Verify**: Button changes from "Map All First" to "Save Mapping"
6. Click **"Save Mapping"**
7. ✅ **Verify**: Toast message "Recipe mapping saved for Cappuccino"
8. **Refresh the page** (F5)
9. ✅ **Verify**: Mappings are still selected (persisted)

---

## Phase 3: POS Testing (As Cashier)

### Step 1: Login as Cashier
1. **Logout** from Manager account
2. **Login as Cashier** (or use Manager account - both have POS access)
3. ✅ **Verify**: See branch name in top-right corner

### Step 2: Create Order
1. Navigate to **POS → Order Screen**
2. ✅ **Verify**: See "Cappuccino" in the menu (only branch products, no duplicates)
3. ✅ **Verify**: Price shows ₱150.00
4. Click on **"Cappuccino"** card
5. ✅ **Verify**: Product appears in "Order Summary" with quantity 1
6. Click **"+"** button to increase quantity to **3**
7. ✅ **Verify**: Quantity shows 3, subtotal shows ₱450.00
8. ✅ **Verify**: Tax (8%) calculated: ₱36.00
9. ✅ **Verify**: Total shows ₱486.00

### Step 3: Complete Order
1. Click **"Charge"** button
2. ✅ **Verify**: Toast message "Order #X charged"
3. ✅ **Verify**: Cart clears automatically
4. ✅ **Verify**: Order Summary shows "No items yet"

---

## Phase 4: Verify Inventory Deduction (As Manager)

### Step 1: Check Inventory Levels
1. **Switch to Manager account** (or stay logged in if you used Manager for POS)
2. Navigate to **Inventory → Inventory Dashboard**
3. Find **"Arabica Coffee Beans"**
   - **Expected**: 5000g - (20g × 3) = **4940g**
   - ✅ **Verify**: Quantity shows 4940g
4. Find **"Fresh Milk"**
   - **Expected**: 10000ml - (200ml × 3) = **9400ml**
   - ✅ **Verify**: Quantity shows 9400ml

### Step 2: Check Stock Movements (Audit Trail)
1. Navigate to **Inventory → Stock Movements** (if available)
2. ✅ **Verify**: See 2 new entries with:
   - Movement Type: "Sale"
   - Quantity: -60 (for Coffee Beans)
   - Quantity: -600 (for Milk)
   - Recorded by: Cashier name
   - Timestamp: Recent

---

## Phase 5: Multiple Orders Test

### Step 1: Create Another Order
1. Go back to **POS → Order Screen**
2. Add **"Cappuccino"** × **5** to cart
3. Click **"Charge"**
4. ✅ **Verify**: Order completed successfully

### Step 2: Verify Cumulative Deduction
1. Navigate to **Inventory → Inventory Dashboard**
2. Find **"Arabica Coffee Beans"**
   - **Previous**: 4940g
   - **Deducted**: 20g × 5 = 100g
   - **Expected**: 4940g - 100g = **4840g**
   - ✅ **Verify**: Quantity shows 4840g
3. Find **"Fresh Milk"**
   - **Previous**: 9400ml
   - **Deducted**: 200ml × 5 = 1000ml
   - **Expected**: 9400ml - 1000ml = **8400ml**
   - ✅ **Verify**: Quantity shows 8400ml

---

## Phase 6: Edge Cases Testing

### Test 1: Product Without Recipe Mapping
1. **As Owner**: Create a new product "Croissant" WITHOUT recipe template
2. **As Manager**: Make it available at branch
3. **As Cashier**: Sell "Croissant" in POS
4. ✅ **Verify**: Order completes successfully
5. ✅ **Verify**: No inventory is deducted (product has no recipe)

### Test 2: Insufficient Inventory
1. **As Manager**: Go to Inventory Dashboard
2. Manually set **"Arabica Coffee Beans"** to **10g** (very low)
3. **As Cashier**: Try to sell **"Cappuccino"** × **1** (requires 20g)
4. ✅ **Verify**: Order still completes (system allows negative inventory)
5. ✅ **Verify**: Inventory shows **-10g** (negative stock)
6. ✅ **Verify**: Check browser console for warning message

### Test 3: View Order History
1. Navigate to **POS → Order History**
2. ✅ **Verify**: See all orders created
3. ✅ **Verify**: Order details show correct totals
4. Click on an order to view details
5. ✅ **Verify**: See order items with quantities and prices

---

## Phase 7: Stock Replenishment

### Step 1: Stock In
1. **As Manager**: Navigate to **Inventory → Stock In**
2. Select **"Arabica Coffee Beans"**
3. Enter quantity: **5000g**
4. Add reason: "Weekly delivery"
5. Click **"Record Stock In"**
6. ✅ **Verify**: Inventory updated
7. ✅ **Verify**: Stock movement recorded

### Step 2: Verify Updated Inventory
1. Navigate to **Inventory → Inventory Dashboard**
2. ✅ **Verify**: "Arabica Coffee Beans" shows updated quantity
3. ✅ **Verify**: Can continue selling products

---

## Expected Results Summary

### ✅ What Should Work:
1. **Product Templates** - Owner creates templates with recipes
2. **Make Available** - Manager adds templates to branch
3. **Recipe Mapping** - Manager maps ingredients to inventory
4. **Inventory Management** - Add items, track quantities
5. **POS Sales** - Sell products, calculate totals
6. **Auto Deduction** - Inventory automatically reduced on sale
7. **Audit Trail** - All changes tracked in stock movements
8. **Multiple Products** - Can sell different products
9. **Multiple Quantities** - Can sell multiple units
10. **Stock Replenishment** - Can add inventory back

### ⚠️ Known Behaviors:
1. **Negative Inventory** - System allows sales even with insufficient stock (logs warning)
2. **No Recipe = No Deduction** - Products without recipes don't affect inventory
3. **Branch Isolation** - Each branch has separate inventory

---

## Troubleshooting

### Issue: Product not appearing in POS
- **Check**: Is product status "Active"?
- **Check**: Did manager click "Make Available"?
- **Check**: Is product in "Your Branch Products" section?

### Issue: Inventory not deducting
- **Check**: Did manager map recipe to inventory items?
- **Check**: Go to Recipe Mapping and verify mappings are saved
- **Check**: Check browser console for errors

### Issue: "No branch selected" error
- **Check**: Is user assigned to a branch?
- **Check**: User role is Manager or Cashier (not Owner)

### Issue: Duplicate products in POS
- **Check**: Should be fixed - only branch products show
- **Check**: Refresh browser (Ctrl+F5)

---

## Success Criteria

✅ **All tests pass** = POS + Inventory integration is working correctly!

You should be able to:
- Create product templates as Owner
- Make products available as Manager
- Map recipes to inventory as Manager
- Sell products in POS as Cashier
- See inventory automatically deduct
- Track all changes in audit trail

---

## Next Steps After Testing

1. **Test with real data** - Add more products and inventory items
2. **Test low stock scenarios** - Set thresholds and monitor warnings
3. **Test multiple branches** - Verify isolation between branches
4. **Test different roles** - Verify permissions work correctly
5. **Performance testing** - Test with many products and orders

---

**Last Updated:** 2026-05-10
**Version:** 1.0


---

## Phase 8: Low Stock Warnings Testing

### Step 1: Set Up Low Stock Scenario
1. **As Manager**: Navigate to **Inventory → Inventory Dashboard**
2. Find **"Arabica Coffee Beans"**
3. Click **"Edit"** button
4. Set **Threshold (Reorder Level)**: `500g`
5. Set **Quantity**: `450g` (below threshold)
6. Click **"Save"**
7. ✅ **Verify**: Quantity updated to 450g

8. Find **"Fresh Milk"**
9. Click **"Edit"** button
10. Set **Threshold (Reorder Level)**: `1000ml`
11. Set **Quantity**: `800ml` (below threshold)
12. Click **"Save"**
13. ✅ **Verify**: Quantity updated to 800ml

### Step 2: Test Low Stock Visual Indicators
1. **As Cashier**: Navigate to **POS → Order Screen**
2. **Refresh the page** (F5) to reload product data
3. Find **"Cappuccino"** product card
4. ✅ **Verify**: **"LOW STOCK"** badge appears (yellow/warning color)
5. ✅ **Verify**: Badge is positioned at top-right of product card
6. ✅ **Verify**: Product card is still clickable (not disabled)
7. ✅ **Verify**: Product can be added to cart normally

### Step 3: Test Low Stock Warning Dialog
1. Add **"Cappuccino"** × **1** to cart
2. ✅ **Verify**: Product appears in Order Summary
3. Click **"Charge"** button
4. ✅ **Verify**: Warning dialog appears with:
   - Title: "Low Stock Warning" with alert triangle icon
   - Message: "Some items in your cart have low inventory levels. Do you want to proceed with this order?"
   - List showing: "Cappuccino (Qty: 1)"
   - Warning text: "Continuing with this order may result in insufficient inventory for future orders."
   - Two buttons: "Cancel" and "Proceed Anyway"

### Step 4: Test Cancel Action
1. In the warning dialog, click **"Cancel"** button
2. ✅ **Verify**: Dialog closes
3. ✅ **Verify**: Order is NOT processed
4. ✅ **Verify**: Cart still contains "Cappuccino"
5. ✅ **Verify**: Inventory quantities unchanged

### Step 5: Test Proceed Anyway Action
1. Click **"Charge"** button again
2. ✅ **Verify**: Warning dialog appears again
3. Click **"Proceed Anyway"** button
4. ✅ **Verify**: Dialog closes
5. ✅ **Verify**: Order processes successfully
6. ✅ **Verify**: Toast message "Order #X charged"
7. ✅ **Verify**: Cart clears
8. ✅ **Verify**: Inventory deducted:
   - Coffee Beans: 450g - 20g = 430g
   - Milk: 800ml - 200ml = 600ml

### Step 6: Test Out of Stock Scenario
1. **As Manager**: Navigate to **Inventory → Inventory Dashboard**
2. Find **"Arabica Coffee Beans"**
3. Click **"Edit"** button
4. Set **Quantity**: `10g` (less than required 20g for one Cappuccino)
5. Click **"Save"**
6. ✅ **Verify**: Quantity updated to 10g

7. **As Cashier**: Navigate to **POS → Order Screen**
8. **Refresh the page** (F5)
9. Find **"Cappuccino"** product card
10. ✅ **Verify**: **"OUT OF STOCK"** badge appears (red/destructive color)
11. ✅ **Verify**: Product card is grayed out/disabled
12. ✅ **Verify**: Cursor shows "not-allowed" when hovering
13. Try clicking the product card
14. ✅ **Verify**: Product is NOT added to cart
15. ✅ **Verify**: Product card does not respond to clicks

### Step 7: Test Multiple Low Stock Items
1. **As Manager**: Create another product "Latte" with recipe:
   - Coffee Beans: 20g
   - Milk: 250ml
2. Make "Latte" available at branch
3. Map recipe to same inventory items
4. Set inventory levels:
   - Coffee Beans: 100g (above threshold but low)
   - Milk: 500ml (below threshold)
5. **As Cashier**: Add both products to cart:
   - Cappuccino × 2
   - Latte × 1
6. Click **"Charge"**
7. ✅ **Verify**: Warning dialog lists ALL low stock items:
   - "Cappuccino (Qty: 2)"
   - "Latte (Qty: 1)"
8. Click **"Proceed Anyway"**
9. ✅ **Verify**: All items processed correctly

### Step 8: Test Stock Status Updates
1. **As Manager**: Set inventory to normal levels:
   - Coffee Beans: 5000g
   - Milk: 10000ml
2. **As Cashier**: Refresh POS page
3. ✅ **Verify**: "LOW STOCK" badges disappear
4. ✅ **Verify**: Products show no badges (normal stock)
5. Add products to cart and click **"Charge"**
6. ✅ **Verify**: NO warning dialog appears
7. ✅ **Verify**: Order processes immediately

---

## Phase 9: Stock Status Calculation Logic

### Understanding Stock Status
The system calculates stock status based on:
1. **Current Inventory Quantity** - How much is in stock
2. **Reorder Level (Threshold)** - Minimum desired quantity
3. **Recipe Requirements** - How much is needed per product

### Stock Status Rules:
- **"ok"** (No badge):
  - Inventory quantity ≥ Reorder Level
  - Sufficient stock to fulfill orders
  
- **"low"** (Yellow "LOW STOCK" badge):
  - Inventory quantity < Reorder Level
  - Still enough to fulfill at least one order
  - Warning: Reorder soon
  
- **"out"** (Red "OUT OF STOCK" badge):
  - Inventory quantity < Recipe requirement
  - Cannot fulfill even one order
  - Product disabled in POS

### Example Calculations:
**Product: Cappuccino**
- Recipe requires: 20g Coffee Beans, 200ml Milk
- Reorder level: 500g Coffee Beans, 1000ml Milk

**Scenario 1: Normal Stock**
- Coffee Beans: 5000g → Status: "ok" ✅
- Milk: 10000ml → Status: "ok" ✅
- **Result**: No badge, no warning

**Scenario 2: Low Stock**
- Coffee Beans: 450g (< 500g threshold) → Status: "low" ⚠️
- Milk: 800ml (< 1000ml threshold) → Status: "low" ⚠️
- **Result**: "LOW STOCK" badge, warning dialog on charge

**Scenario 3: Out of Stock**
- Coffee Beans: 10g (< 20g required) → Status: "out" 🚫
- **Result**: "OUT OF STOCK" badge, product disabled

---

## Verification Checklist - Low Stock Warnings

### Visual Indicators
- [ ] "LOW STOCK" badge appears when inventory < reorder level
- [ ] Badge is yellow/warning color
- [ ] Badge positioned at top-right of product card
- [ ] Low stock products remain clickable
- [ ] "OUT OF STOCK" badge appears when inventory < recipe requirement
- [ ] Out of stock badge is red/destructive color
- [ ] Out of stock products are disabled (grayed out)
- [ ] Cursor shows "not-allowed" on out of stock products

### Warning Dialog
- [ ] Dialog appears when charging low stock items
- [ ] Dialog does NOT appear for normal stock items
- [ ] Dialog shows alert triangle icon
- [ ] Dialog lists all low stock items in cart
- [ ] Dialog shows item names and quantities
- [ ] "Cancel" button closes dialog without processing
- [ ] "Proceed Anyway" button processes order
- [ ] Dialog shows loading state during processing

### Functionality
- [ ] Low stock products can be added to cart
- [ ] Out of stock products cannot be added to cart
- [ ] Warning dialog blocks order until user confirms
- [ ] Canceling dialog preserves cart contents
- [ ] Proceeding processes order and deducts inventory
- [ ] Stock status updates after each order
- [ ] Multiple low stock items all listed in dialog

### Edge Cases
- [ ] Product with one ingredient low, one normal → Shows "LOW STOCK"
- [ ] Product with one ingredient out → Shows "OUT OF STOCK"
- [ ] Empty cart → No warning dialog
- [ ] All normal stock → No warning dialog
- [ ] Mixed cart (some low, some normal) → Dialog lists only low items

---

## Troubleshooting - Low Stock Warnings

### Issue: Low stock badge not appearing
- **Check**: Refresh the page (F5) to reload product data
- **Check**: Verify inventory quantity < reorder level
- **Check**: Check browser console for API errors
- **Check**: Verify `stockStatus` field in API response

### Issue: Warning dialog not appearing
- **Check**: Verify at least one item in cart has "low" stock status
- **Check**: Check browser console for JavaScript errors
- **Check**: Verify `showLowStockWarning` state is updating

### Issue: Out of stock products still clickable
- **Check**: Refresh the page to reload product data
- **Check**: Verify inventory quantity < recipe requirement
- **Check**: Check that `disabled` prop is applied to button

### Issue: Stock status not updating
- **Check**: Refresh page after inventory changes
- **Check**: Verify backend `GetStockStatus()` method is running
- **Check**: Check that reorder levels are set correctly

---

## API Endpoints - Stock Status

### GET /products
**Response includes:**
```json
{
  "productId": 1,
  "name": "Cappuccino",
  "price": 150.00,
  "stockStatus": "low",  // "ok", "low", or "out"
  ...
}
```

### Stock Status Calculation (Backend)
Located in: `Controllers/Api/ProductsController.cs`

```csharp
private async Task<string> GetStockStatus(int productId, int branchId)
{
    // 1. Get product recipes (ingredient mappings)
    // 2. For each ingredient, check inventory quantity
    // 3. Compare with reorder level and recipe requirement
    // 4. Return "out" if any ingredient insufficient
    // 5. Return "low" if any ingredient below reorder level
    // 6. Return "ok" if all ingredients sufficient
}
```

---

## Success Criteria - Low Stock Warnings

✅ **All tests pass** = Low stock warning system is working correctly!

You should be able to:
- See visual badges for low and out of stock products
- Receive warning dialog before processing low stock orders
- Choose to cancel or proceed with low stock orders
- Prevent adding out of stock products to cart
- See stock status update in real-time
- Handle multiple low stock items in one order

---

## Next Steps After Low Stock Testing

1. **Set Reorder Levels** - Configure appropriate thresholds for all inventory items
2. **Monitor Stock Levels** - Regularly check inventory dashboard
3. **Reorder Process** - Establish workflow for restocking low items
4. **Notifications** - Consider adding email/SMS alerts for low stock
5. **Reports** - Generate low stock reports for management

---

**Phase 8 Added:** 2026-05-10
**Low Stock Warnings Version:** 1.0
