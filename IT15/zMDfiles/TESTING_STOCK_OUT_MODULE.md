# Testing Guide: Stock Out Module

## Overview
The Stock Out module records inventory reductions NOT caused by sales. This is for manual adjustments like damaged items, expired ingredients, waste, internal use, and inventory corrections.

**Important:** Sales deductions are handled automatically through the Recipe → POS integration. Stock Out is only for non-sales inventory reductions.

## Database Changes
- **Migration Applied:** `20260510142701_AddStockOutTables`
- **New Tables:**
  - `StockOuts` (header table)
  - `StockOutItems` (line items)

## Backend Implementation

### Models
- `Models/StockOut.cs` - Header record with branch, recorded by, date, remarks
- `Models/StockOutItem.cs` - Line items with item, quantity, reason

### DTOs
- `DTOs/StockOutDtos.cs` - Response and Create DTOs

### Controller
- `Controllers/Api/StockOutsController.cs`
- **Endpoints:**
  - `GET /api/stockouts` - Get all stock-out records (filtered by role)
  - `GET /api/stockouts/{id}` - Get single stock-out record
  - `POST /api/stockouts` - Create new stock-out (automatically deducts inventory)
  - `DELETE /api/stockouts/{id}` - Delete stock-out (Owner only)

### Automatic Inventory Integration
When a stock-out is created:
1. Inventory quantities are automatically reduced
2. Stock movements are created with negative quantities
3. Movement type includes the reason (e.g., "Stock Out - Damage")

## Frontend Implementation

### Page Location
`/inventory/stock-out`

### Features
1. **Card-based layout** showing each stock-out record
2. **Search functionality** - filters by SO number, branch, reason, remarks
3. **Create dialog** with:
   - Optional remarks field
   - Dynamic item list with reason dropdown
   - Reason options: Damage, Expired, Waste, Internal Use, Correction
4. **View dialog** showing complete details
5. **Delete functionality** (Owner only)

### UI Components
- Stock Out ID format: `SO-{id}`
- Status badge: "Removed" (red/destructive variant)
- Reason badges in table (red background)
- Current stock shown in item selector

## Testing Steps

### Prerequisites
1. Backend server running on `http://localhost:5157`
2. Frontend built and deployed to `wwwroot`
3. Login as Owner or Manager

### Test Case 1: Create Stock Out (Damage)
1. Navigate to `/inventory/stock-out`
2. Click "New Stock Out" button
3. Add remarks: "Broken coffee machine damaged beans"
4. Select item: "Coffee Beans"
5. Enter quantity: 5
6. Select reason: "Damage"
7. Click "Record Stock Out"
8. **Expected:** Success toast, inventory reduced by 5, stock movement created

### Test Case 2: Create Stock Out (Expired)
1. Click "New Stock Out"
2. Add remarks: "Monthly expiry check"
3. Add multiple items:
   - Milk: 2 liters, Reason: Expired
   - Sugar: 1 kg, Reason: Expired
4. Click "Record Stock Out"
5. **Expected:** Both items deducted from inventory

### Test Case 3: Create Stock Out (Internal Use)
1. Click "New Stock Out"
2. Add remarks: "Staff training session"
3. Select items used for training
4. Select reason: "Internal Use"
5. Click "Record Stock Out"
6. **Expected:** Inventory updated, reason shown as "Internal Use"

### Test Case 4: View Stock Out Details
1. Find any stock-out card
2. Click "View Details" button
3. **Expected:** Dialog shows:
   - Stock Out ID (SO-xxx)
   - Branch name
   - Date removed
   - Recorded by name
   - All items with quantities and reasons
   - Remarks (if any)

### Test Case 5: Search Functionality
1. Enter search query: "damage"
2. **Expected:** Only stock-outs with "Damage" reason shown
3. Clear search
4. Enter search query: "SO-1"
5. **Expected:** Stock-out with ID 1 shown

### Test Case 6: Delete Stock Out (Owner Only)
1. Login as Owner
2. Find a stock-out record
3. Click "Delete" button
4. Confirm deletion
5. **Expected:** Record deleted, success toast shown

### Test Case 7: Role-Based Access
1. Login as Manager
2. Navigate to `/inventory/stock-out`
3. **Expected:** Can view and create stock-outs for their branch only
4. Login as Cashier
5. Navigate to `/inventory/stock-out`
6. **Expected:** Access denied (403 Forbidden)

### Test Case 8: Inventory Verification
1. Note current inventory quantity for an item
2. Create stock-out removing 10 units
3. Navigate to `/inventory`
4. **Expected:** Inventory quantity reduced by 10
5. Check stock movements
6. **Expected:** Movement record with negative quantity and reason

### Test Case 9: Multiple Items in One Stock Out
1. Click "New Stock Out"
2. Add 5 different items with different reasons
3. Click "Record Stock Out"
4. **Expected:** All items deducted, all reasons recorded correctly

### Test Case 10: Validation
1. Click "New Stock Out"
2. Try to submit without selecting any items
3. **Expected:** Error toast: "Please add at least one valid item."
4. Add item but don't select inventory item (leave at "Select item")
5. Try to submit
6. **Expected:** Error toast

## Data Fields

### Stock Out Header
- **StockOutID** - Transaction ID (auto-generated)
- **BranchID** - Branch where removal occurred
- **RecordedBy** - User who recorded the removal
- **DateRemoved** - Date/time of removal
- **Remarks** - Optional notes

### Stock Out Items
- **StockOutItemID** - Unique item record ID
- **StockOutID** - Parent stock-out transaction
- **ItemID** - Inventory item removed
- **QuantityRemoved** - Amount deducted
- **Reason** - One of: Damage, Expired, Waste, Internal Use, Correction

## API Testing (Optional)

### Create Stock Out
```bash
POST http://localhost:5157/api/stockouts
Content-Type: application/json

{
  "BranchId": 1,
  "Remarks": "Test stock out",
  "Items": [
    {
      "ItemId": 1,
      "QuantityRemoved": 5,
      "Reason": "Damage"
    }
  ]
}
```

### Get All Stock Outs
```bash
GET http://localhost:5157/api/stockouts
```

### Get Single Stock Out
```bash
GET http://localhost:5157/api/stockouts/1
```

### Delete Stock Out
```bash
DELETE http://localhost:5157/api/stockouts/1
```

## Notes
- Stock Out is for **manual adjustments only**
- Sales-based inventory deductions happen automatically through POS
- Only Owner and Manager can create stock-outs
- Only Owner can delete stock-outs
- All stock-outs create negative stock movements for audit trail
- Reason field is required for each item
- Current stock is shown in item selector to prevent over-deduction
