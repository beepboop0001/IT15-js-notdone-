# Testing Guide: Inventory Items Module

## Overview
The Inventory Items module is the master table for all ingredients and supplies. This is where you define what items exist in your inventory before you can use them in recipes, stock-in, stock-out, and supplier orders.

## Database Changes
- **Migration Applied:** `20260510143302_AddInventoryItemEnhancedFields`
- **New Fields Added:**
  - `CostPerUnit` (decimal) - Average cost per unit
  - `Status` (string) - Active or Inactive

## Existing Fields
- `ItemId` - Unique identifier (auto-generated)
- `BranchId` - Branch where item belongs
- `Name` - Ingredient name (e.g., "Coffee Beans")
- `Unit` - Measurement unit (kg, g, L, ml, pcs, box, pack)
- `Quantity` - Current stock quantity
- `Threshold` - Reorder level / minimum stock

## Backend Implementation

### Model
- `Models/InventoryItem.cs` - Enhanced with CostPerUnit and Status fields

### DTOs
- `DTOs/InventoryDtos.cs` - Updated with new fields and BranchName

### Controller
- `Controllers/Api/InventoryItemsController.cs`
- **Endpoints:**
  - `GET /api/inventoryitems` - Get all items (filtered by role)
  - `GET /api/inventoryitems/{id}` - Get single item
  - `POST /api/inventoryitems` - Create new item
  - `PUT /api/inventoryitems/{id}` - Update item
  - `DELETE /api/inventoryitems/{id}` - Delete item

## Frontend Implementation

### Page Location
`/inventory` (inventory.index.tsx)

### Features
1. **KPI Cards** showing:
   - Total Items
   - Low Stock Items (with critical count)
   - Out of Stock
   - Active Items

2. **Search functionality** - filters by name, branch, unit, status

3. **Table layout** with columns:
   - ID
   - Item Name
   - Branch
   - Unit
   - Current Stock
   - Reorder Level
   - Cost/Unit (₱)
   - Stock Status (Normal/Low/Critical)
   - Status (Active/Inactive)
   - Actions (View, Edit, Activate/Deactivate, Delete)

4. **Create dialog** with:
   - Branch selector
   - Item name
   - Unit dropdown (kg, g, L, ml, pcs, box, pack)
   - Initial quantity
   - Reorder level
   - Cost per unit
   - Status (Active/Inactive)

5. **Edit dialog** - same fields as create

6. **View dialog** - displays all item details including total value

7. **Quick actions:**
   - Toggle Active/Inactive status
   - Delete item

### Stock Status Logic
- **Critical:** Quantity ≤ 50% of threshold (red)
- **Low:** Quantity < threshold (yellow)
- **Normal:** Quantity ≥ threshold (green)

## Testing Steps

### Prerequisites
1. Backend server running on `http://localhost:5157`
2. Frontend built and deployed to `wwwroot`
3. Login as Owner or Manager

### Test Case 1: View Inventory Dashboard
1. Navigate to `/inventory`
2. **Expected:** See KPI cards with counts
3. **Expected:** See table with all inventory items
4. **Expected:** Each item shows stock status badge

### Test Case 2: Create New Inventory Item
1. Click "New Item" button
2. Fill in form:
   - Branch: Select your branch
   - Item Name: "Coffee Beans - Arabica"
   - Unit: kg
   - Initial Quantity: 50
   - Reorder Level: 20
   - Cost Per Unit: 450
   - Status: Active
3. Click "Create Item"
4. **Expected:** Success toast, item appears in table

### Test Case 3: Create Item with Different Units
1. Create items with different units:
   - "Milk" - L (liters)
   - "Sugar" - kg (kilograms)
   - "Cups" - pcs (pieces)
   - "Coffee Filters" - box (boxes)
2. **Expected:** All items created with correct units

### Test Case 4: Edit Inventory Item
1. Find an item in the table
2. Click the Edit (pencil) icon
3. Change:
   - Quantity: 30
   - Cost Per Unit: 500
4. Click "Update Item"
5. **Expected:** Item updated, changes reflected in table

### Test Case 5: View Item Details
1. Click the View (eye) icon on any item
2. **Expected:** Dialog shows:
   - Item ID
   - Status badge
   - Item name
   - Branch name
   - Unit
   - Current stock
   - Reorder level
   - Cost per unit
   - Stock status
   - Total value (quantity × cost per unit)

### Test Case 6: Search Functionality
1. Enter search query: "coffee"
2. **Expected:** Only items with "coffee" in name shown
3. Clear search
4. Enter search query: "Active"
5. **Expected:** Only active items shown

### Test Case 7: Stock Status Indicators
1. Create item with:
   - Quantity: 5
   - Threshold: 20
2. **Expected:** Stock status shows "Critical" (red badge)
3. Edit item, change quantity to 15
4. **Expected:** Stock status shows "Low" (yellow badge)
5. Edit item, change quantity to 25
6. **Expected:** Stock status shows "Normal" (green badge)

### Test Case 8: Toggle Active/Inactive Status
1. Find an active item
2. Click the Ban icon (red X)
3. **Expected:** Status changes to "Inactive", icon changes to CheckCircle (green)
4. Click the CheckCircle icon
5. **Expected:** Status changes back to "Active"

### Test Case 9: Delete Inventory Item
1. Create a test item
2. Click the Delete (trash) icon
3. Confirm deletion
4. **Expected:** Item deleted, success toast shown

### Test Case 10: Delete Item with Dependencies
1. Try to delete an item that's used in:
   - Product recipes
   - Stock movements
   - Supplier orders
2. **Expected:** Error message: "Cannot delete: related records exist."

### Test Case 11: Role-Based Access
1. Login as Manager
2. Navigate to `/inventory`
3. **Expected:** Can view and manage items for their branch only
4. Login as Cashier
5. Navigate to `/inventory`
6. **Expected:** Access denied (403 Forbidden)

### Test Case 12: KPI Card Accuracy
1. Create items with different stock levels:
   - Item A: Quantity 0 (out of stock)
   - Item B: Quantity 5, Threshold 20 (critical)
   - Item C: Quantity 15, Threshold 20 (low)
   - Item D: Quantity 30, Threshold 20 (normal)
2. Check KPI cards:
   - **Total Items:** 4
   - **Low Stock Items:** 2 (1 critical)
   - **Out of Stock:** 1
   - **Active Items:** 4

### Test Case 13: Cost Per Unit and Total Value
1. Create item:
   - Name: "Premium Coffee"
   - Quantity: 10
   - Cost Per Unit: 500
2. View item details
3. **Expected:** Total value shows ₱5,000.00 (10 × 500)

### Test Case 14: Integration with Other Modules
1. Create inventory item "Test Ingredient"
2. Navigate to `/products/recipe-mapping`
3. **Expected:** "Test Ingredient" appears in ingredient dropdown
4. Navigate to `/inventory/stock-in`
5. **Expected:** "Test Ingredient" appears in item selector
6. Navigate to `/inventory/stock-out`
7. **Expected:** "Test Ingredient" appears in item selector

## Data Fields Summary

| Field | Description | Example |
|-------|-------------|---------|
| ItemId | Unique identifier | 1 |
| BranchId | Branch where item belongs | 1 |
| Name | Ingredient name | Coffee Beans |
| Unit | Measurement unit | kg, g, L, ml, pcs |
| Quantity | Current stock | 50.00 |
| Threshold | Reorder level | 20.00 |
| CostPerUnit | Average cost | 450.00 |
| Status | Active or Inactive | Active |

## Connections to Other Modules

The Inventory Items table connects to:
1. **Product Recipes** - Maps recipe ingredients to inventory items
2. **Stock In** - Records inventory received
3. **Stock Out** - Records inventory removed
4. **Supplier Orders** - Orders ingredients from suppliers
5. **Stock Movements** - Tracks all inventory changes

## API Testing (Optional)

### Create Inventory Item
```bash
POST http://localhost:5157/api/inventoryitems
Content-Type: application/json

{
  "BranchId": 1,
  "Name": "Coffee Beans - Arabica",
  "Unit": "kg",
  "Quantity": 50,
  "Threshold": 20,
  "CostPerUnit": 450,
  "Status": "Active"
}
```

### Get All Items
```bash
GET http://localhost:5157/api/inventoryitems
```

### Update Item
```bash
PUT http://localhost:5157/api/inventoryitems/1
Content-Type: application/json

{
  "BranchId": 1,
  "Name": "Coffee Beans - Arabica Premium",
  "Unit": "kg",
  "Quantity": 60,
  "Threshold": 25,
  "CostPerUnit": 500,
  "Status": "Active"
}
```

### Delete Item
```bash
DELETE http://localhost:5157/api/inventoryitems/1
```

## Notes
- Inventory Items is the foundation for all inventory management
- Items must be created before they can be used in other modules
- Cost Per Unit helps track inventory value
- Status allows deactivating items without deleting them
- Stock status is calculated automatically based on quantity and threshold
- Deleting items with dependencies will fail (data integrity protection)
