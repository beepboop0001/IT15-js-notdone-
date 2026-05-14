# Inventory Quantity Protection

## Business Rule
**Inventory quantities MUST NEVER be edited directly.** Inventory can only change through proper transactions to maintain data integrity and audit trails.

## Allowed Transaction Types

Inventory quantities can only be modified through:

1. **Stock In** - Receiving inventory from suppliers
2. **Stock Out** - Manual adjustments (damage, expired, waste, internal use, corrections)
3. **POS Sales** - Automatic deduction when orders are processed (via Recipe → POS integration)

## Implementation

### Frontend Changes

#### Create Inventory Item Dialog
- **Removed:** "Initial Quantity" input field
- **Behavior:** All new inventory items start with quantity = 0
- **Note Added:** "Initial quantity will be set to 0. Use Stock In to add inventory."
- **User Action:** After creating an item, use Stock In to add initial inventory

#### Edit Inventory Item Dialog
- **Changed:** Quantity field is now **read-only** (disabled)
- **Display:** Shows current quantity but cannot be edited
- **Styling:** Grayed out with `bg-muted cursor-not-allowed` classes
- **Note Added:** "Quantity cannot be edited directly. Use Stock In/Out transactions to adjust inventory."

#### Fields That CAN Be Edited
- Branch
- Item Name
- Unit
- Reorder Level (Threshold)
- Cost Per Unit
- Status (Active/Inactive)

#### Fields That CANNOT Be Edited
- ❌ Quantity (read-only, transaction-based only)

### Backend Enforcement

#### Create Endpoint (`POST /api/inventoryitems`)
```csharp
Quantity = 0, // Always start with 0, use Stock In to add inventory
```
- Ignores any `Quantity` value sent in the DTO
- Always sets quantity to 0
- Comment added for clarity

#### Update Endpoint (`PUT /api/inventoryitems/{id}`)
```csharp
// Update fields EXCEPT Quantity - quantity can only change through transactions
e.BranchId = dto.BranchId;
e.Name = dto.Name;
e.Unit = dto.Unit;
// e.Quantity is NOT updated here - only through Stock In/Out/POS
e.Threshold = dto.Threshold;
e.CostPerUnit = dto.CostPerUnit;
e.Status = dto.Status ?? "Active";
```
- Explicitly does NOT update the `Quantity` field
- Even if a quantity value is sent in the request, it's ignored
- Comment added for clarity

### Transaction-Based Quantity Updates

#### Stock In (`POST /api/stockins`)
```csharp
inventoryItem.Quantity += itemDto.QuantityReceived;
```
- Increases inventory quantity
- Creates stock movement record
- Audit trail maintained

#### Stock Out (`POST /api/stockouts`)
```csharp
inventoryItem.Quantity -= itemDto.QuantityRemoved;
```
- Decreases inventory quantity
- Creates stock movement record with reason
- Audit trail maintained

#### POS Sales (`POST /api/orderitems`)
```csharp
inventoryItem.Quantity -= recipe.QuantityRequired * dto.Quantity;
```
- Automatic deduction based on product recipes
- Creates stock movement record
- Audit trail maintained

## Benefits

### 1. Data Integrity
- Prevents accidental or unauthorized quantity changes
- Ensures all inventory changes are intentional and documented

### 2. Audit Trail
- Every quantity change is recorded in `StockMovements` table
- Can track who made changes, when, and why
- Full history of inventory transactions

### 3. Accountability
- All changes tied to specific transactions
- Clear responsibility (Stock In/Out recorded by user, POS by cashier)
- Easier to investigate discrepancies

### 4. Business Logic Enforcement
- Prevents bypassing business rules
- Ensures proper workflow (can't just "fix" inventory without documentation)
- Maintains consistency across the system

## Testing

### Test Case 1: Create New Item
1. Navigate to `/inventory`
2. Click "New Item"
3. **Expected:** No quantity input field visible
4. Fill in other fields and create
5. **Expected:** Item created with quantity = 0
6. **Verify:** Check database - quantity should be 0

### Test Case 2: Edit Existing Item
1. Navigate to `/inventory`
2. Click Edit (pencil icon) on any item
3. **Expected:** Quantity field is visible but disabled (grayed out)
4. Try to click on quantity field
5. **Expected:** Cannot edit, cursor shows "not-allowed"
6. Change other fields (name, threshold, etc.)
7. Click "Update Item"
8. **Expected:** Other fields updated, quantity unchanged

### Test Case 3: Backend Protection (API Test)
```bash
# Try to update quantity via API
PUT http://localhost:5157/api/inventoryitems/1
Content-Type: application/json

{
  "BranchId": 1,
  "Name": "Coffee Beans",
  "Unit": "kg",
  "Quantity": 999,  // This should be ignored
  "Threshold": 20,
  "CostPerUnit": 450,
  "Status": "Active"
}
```
**Expected:** Request succeeds but quantity remains unchanged in database

### Test Case 4: Proper Quantity Update via Stock In
1. Navigate to `/inventory/stock-in`
2. Click "New Stock In"
3. Add item with quantity 50
4. Click "Record Stock In"
5. **Expected:** Inventory quantity increases by 50
6. **Verify:** Stock movement record created

## Files Modified

### Frontend
- `frontend/src/routes/inventory.index.tsx` ✅
  - Removed quantity input from Create dialog
  - Made quantity read-only in Edit dialog
  - Added informational notes

### Backend
- `Controllers/Api/InventoryItemsController.cs` ✅
  - Create: Always sets quantity to 0
  - Update: Ignores quantity field, doesn't update it

## Migration Notes

**No database migration needed** - this is a business logic change, not a schema change.

Existing inventory items retain their current quantities. Going forward:
- New items start at 0
- Quantities can only change through transactions
- Direct editing is prevented at both frontend and backend levels

## Important Notes

1. **This is a critical business rule** - do not remove or bypass this protection
2. **If quantity needs correction** - use Stock Out with reason "Correction"
3. **For initial inventory** - use Stock In after creating the item
4. **Backend is the final authority** - even if frontend is bypassed, backend won't update quantity
5. **Audit trail is mandatory** - all quantity changes must be traceable

## Related Modules

- **Stock In** - `/inventory/stock-in` - Add inventory
- **Stock Out** - `/inventory/stock-out` - Remove inventory
- **POS** - `/pos/order` - Automatic deduction via recipes
- **Stock Movements** - Audit trail of all changes
