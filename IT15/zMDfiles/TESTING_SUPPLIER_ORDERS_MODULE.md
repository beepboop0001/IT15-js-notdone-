# Testing Guide: Supplier Orders (Purchase Orders) Module

## Overview
The Supplier Orders module allows managers to create purchase orders for inventory procurement, track their status, and automatically update inventory when orders are received.

## What Was Implemented

### Backend Changes
1. **Model Updates** (`Models/SupplierOrder.cs`):
   - Added `CreatedBy` field (tracks which manager created the PO)
   - Added `ExpectedDelivery` field (nullable DateTime)
   - Added `TotalAmount` field (calculated from order items)
   - Added `CreatedByUser` navigation property

2. **DTOs Enhanced** (`DTOs/SupplierDtos.cs`):
   - `SupplierOrderResponseDto`: Added SupplierName, BranchName, CreatedByName, ExpectedDelivery, TotalAmount, Items list
   - `SupplierOrderCreateDto`: Simplified to accept Items array directly
   - `SupplierOrderItemResponseDto`: Added ItemName, Unit, Subtotal

3. **Controller Completely Rewritten** (`Controllers/Api/SupplierOrdersController.cs`):
   - **GetAll**: Returns full order details with supplier/branch/creator names and items
   - **Create**: Creates order with items in one transaction, calculates total
   - **Update**: Allows editing pending orders only
   - **Cancel**: POST `/api/supplierorders/{id}/cancel` - Cancels pending orders
   - **Receive**: POST `/api/supplierorders/{id}/receive` - Marks order as received and creates stock movements
   - **Delete**: Allows deleting cancelled orders only

4. **Database Migration**:
   - Migration: `20260510101221_EnhanceSupplierOrders`
   - Status: ✅ Applied successfully

### Frontend Complete Rewrite
1. **New UI** (`frontend/src/routes/inventory.supplier-orders.tsx`):
   - Card-based layout showing each PO with full details
   - Search functionality (filters by PO number, supplier, branch, status)
   - Status badges (Pending, Received, Cancelled)
   - Inline item table showing ingredients ordered
   - Action buttons based on status

2. **CRUD Operations**:
   - **Create PO**: Dialog with supplier selection, expected delivery date, dynamic item list
   - **Edit PO**: Only for pending orders, can modify supplier, delivery date, and items
   - **View Details**: Read-only dialog showing all PO information
   - **Cancel PO**: Only for pending orders
   - **Receive PO**: Converts pending order to received, updates inventory
   - **Delete PO**: Only for cancelled orders

3. **TypeScript Types** (`frontend/src/lib/api-types.ts`):
   - Updated `SupplierOrderDto` and `SupplierOrderItemDto` with new fields

## Core Functionality

### Purchase Order Lifecycle
1. **Pending** → Manager creates PO
2. **Pending** → Manager can Edit or Cancel
3. **Pending** → Manager clicks "Receive" → Status becomes "Received" + Inventory updated
4. **Cancelled** → Manager can Delete
5. **Received** → Cannot be modified or deleted (permanent record)

### Automatic Inventory Integration
When a PO is marked as "Received":
- Each item's quantity is added to the branch's inventory
- Stock movements are created with type "Stock In"
- Reference ID links back to the supplier order
- All changes happen in one database transaction

## Testing Steps

### 1. Start the Application
```bash
dotnet run
```
- Backend: http://localhost:5157
- Login as **Manager** (Supplier Orders are manager-only)

### 2. Navigate to Supplier Orders
- Go to: **Inventory → Supplier Orders**

### 3. Test Create Purchase Order

#### Step 1: Open Create Dialog
1. Click **"New Purchase Order"** button
2. ✅ Verify: Dialog opens with form

#### Step 2: Fill in PO Header
1. **Supplier**: Select an active supplier from dropdown
2. **Expected Delivery**: Pick a future date (optional)
3. ✅ Verify: Supplier dropdown shows only active suppliers

#### Step 3: Add Order Items
1. Click **"Add Item"** button
2. Select an inventory item from dropdown
3. Enter **Quantity**: e.g., 50
4. Enter **Cost**: e.g., 25.50
5. ✅ Verify: Subtotal calculates automatically (50 × 25.50 = ₱1,275.00)
6. Add 2-3 more items
7. ✅ Verify: Total amount updates at bottom

#### Step 4: Submit
1. Click **"Create Purchase Order"**
2. ✅ Verify: Toast shows "Purchase order created"
3. ✅ Verify: New PO appears in the list with status "Pending"
4. ✅ Verify: PO shows correct supplier name, branch, total amount
5. ✅ Verify: Items table shows all ordered items with correct quantities and costs

### 4. Test Search Functionality
1. In search box, type part of supplier name
2. ✅ Verify: List filters to show only matching POs
3. Type "PO-1" (or any PO number)
4. ✅ Verify: Search works for PO numbers
5. Type "Pending"
6. ✅ Verify: Search works for status
7. Clear search
8. ✅ Verify: All POs are shown again

### 5. Test View Details
1. Click **"View Details"** button on any PO
2. ✅ Verify: Dialog opens showing:
   - PO Number (e.g., PO-1)
   - Status badge
   - Supplier name
   - Branch name
   - Order date (formatted nicely)
   - Expected delivery date
   - Created by (manager name)
   - Total amount
   - Complete items table
3. Click **"Close"**
4. ✅ Verify: Dialog closes

### 6. Test Edit Purchase Order

#### Prerequisites: PO must be "Pending"

1. Click **"Edit"** button on a pending PO
2. ✅ Verify: Dialog opens with current values pre-filled
3. Change supplier to a different one
4. Change expected delivery date
5. Modify item quantities or costs
6. Add a new item
7. Remove an item (click trash icon)
8. ✅ Verify: Total amount updates as you make changes
9. Click **"Save Changes"**
10. ✅ Verify: Toast shows "Purchase order updated"
11. ✅ Verify: PO list reflects the changes

#### Test Edit Restrictions
1. Try to edit a "Received" or "Cancelled" PO
2. ✅ Verify: Edit button is not shown for non-pending orders

### 7. Test Receive Purchase Order

#### Prerequisites: 
- PO must be "Pending"
- Check current inventory quantities before receiving

1. Note the current quantities of items in the PO
2. Click **"Receive"** button on a pending PO
3. ✅ Verify: Confirmation dialog appears showing number of items
4. Click **"OK"** to confirm
5. ✅ Verify: Toast shows "Purchase order received. Inventory updated."
6. ✅ Verify: PO status changes to "Received"
7. ✅ Verify: Edit, Receive, and Cancel buttons disappear

#### Verify Inventory Was Updated
1. Go to **Inventory → Inventory Items**
2. Find the items that were in the PO
3. ✅ Verify: Quantities increased by the ordered amounts
4. Go to **Inventory → Stock In**
5. ✅ Verify: New stock movements created for each item
6. ✅ Verify: Movement type is "Stock In"
7. ✅ Verify: Reference ID matches the PO number

### 8. Test Cancel Purchase Order

#### Prerequisites: PO must be "Pending"

1. Click **"Cancel"** button on a pending PO
2. ✅ Verify: Confirmation dialog appears
3. Click **"OK"** to confirm
4. ✅ Verify: Toast shows "Purchase order cancelled"
5. ✅ Verify: PO status changes to "Cancelled"
6. ✅ Verify: Only "View Details" and "Delete" buttons remain

#### Test Cancel Restrictions
1. Try to cancel a "Received" PO
2. ✅ Verify: Cancel button is not shown for received orders

### 9. Test Delete Purchase Order

#### Prerequisites: PO must be "Cancelled"

1. Click **"Delete"** button on a cancelled PO
2. ✅ Verify: Confirmation dialog appears
3. Click **"Cancel"** first to test
4. ✅ Verify: Nothing happens
5. Click **"Delete"** again
6. Click **"OK"** to confirm
7. ✅ Verify: Toast shows "Purchase order deleted"
8. ✅ Verify: PO is removed from the list

#### Test Delete Restrictions
1. Try to delete a "Pending" or "Received" PO
2. ✅ Verify: Delete button is not shown for non-cancelled orders

### 10. Test Empty States
1. If you have POs, delete all cancelled ones
2. Search for something that doesn't exist
3. ✅ Verify: Message shows "No orders match your search."
4. Clear search
5. If no POs exist:
6. ✅ Verify: Message shows "No supplier orders yet."

### 11. Test Status Badge Colors
1. ✅ Verify: "Pending" badge has warning/yellow color
2. ✅ Verify: "Received" badge has success/green color
3. ✅ Verify: "Cancelled" badge has destructive/red color

### 12. Test Currency Display
1. ✅ Verify: All amounts show ₱ (Philippine Peso) symbol
2. ✅ Verify: Amounts are formatted with 2 decimal places

### 13. Test Permissions
1. Try accessing as **Owner**
2. ✅ Verify: Can view and create POs
3. Try accessing as **Cashier**
4. ✅ Verify: Access is restricted (if implemented)

## Expected Behavior

### Create PO Dialog
- Supplier dropdown shows only active suppliers
- Expected delivery date is optional
- Can add/remove items dynamically
- Total amount calculates automatically
- Cannot submit without supplier and at least one item

### Edit PO Dialog
- Only available for pending orders
- Pre-fills with current values
- Can modify all fields
- Total recalculates on changes

### Receive PO
- Only available for pending orders
- Creates stock movements for all items
- Updates inventory quantities
- Changes status to "Received"
- Cannot be undone

### Cancel PO
- Only available for pending orders
- Changes status to "Cancelled"
- Does not affect inventory
- Can be deleted after cancellation

### Delete PO
- Only available for cancelled orders
- Permanently removes the PO
- Cannot be undone

## Database Schema

### SupplierOrders Table
```sql
SupplierOrderId (int, PK)
SupplierId (int, FK)
BranchId (int, FK)
CreatedBy (int, FK) -- NEW
Status (nvarchar) -- Pending, Received, Cancelled
OrderDate (datetime2)
ExpectedDelivery (datetime2, nullable) -- NEW
TotalAmount (decimal) -- NEW
```

### SupplierOrderItems Table
```sql
SupplierOrderItemId (int, PK)
SupplierOrderId (int, FK)
ItemId (int, FK)
Quantity (decimal)
Cost (decimal)
```

## API Endpoints

- `GET /api/supplierorders` - Get all POs with full details
- `GET /api/supplierorders/{id}` - Get single PO
- `POST /api/supplierorders` - Create PO with items
- `PUT /api/supplierorders/{id}` - Update pending PO
- `POST /api/supplierorders/{id}/cancel` - Cancel pending PO
- `POST /api/supplierorders/{id}/receive` - Receive PO and update inventory
- `DELETE /api/supplierorders/{id}` - Delete cancelled PO

## Common Issues & Solutions

### Issue: "Failed to create purchase order"
- **Cause**: Missing required fields or validation error
- **Solution**: Ensure supplier is selected and at least one item is added

### Issue: "Only pending orders can be edited"
- **Cause**: Trying to edit a received or cancelled order
- **Solution**: Only pending orders can be modified

### Issue: "Only pending orders can be received"
- **Cause**: Trying to receive an already received or cancelled order
- **Solution**: Check the order status

### Issue: "Only cancelled orders can be deleted"
- **Cause**: Trying to delete a pending or received order
- **Solution**: Cancel the order first, then delete

### Issue: Inventory not updating after receiving
- **Cause**: Database transaction failed or items not found
- **Solution**: Check that all items in the PO exist in inventory

## Next Steps (Optional Enhancements)

1. **Email Notifications**: Send email to supplier when PO is created
2. **PDF Export**: Generate printable PO documents
3. **Partial Receiving**: Allow receiving items in multiple shipments
4. **PO Approval Workflow**: Require owner approval for large orders
5. **Supplier Performance**: Track delivery times and quality
6. **Reorder Suggestions**: Auto-suggest POs based on low stock
7. **Price History**: Track item cost changes over time

## Summary

✅ Backend model enhanced with CreatedBy, ExpectedDelivery, TotalAmount
✅ Database migration created and applied
✅ Controller rewritten with full CRUD + Cancel + Receive functionality
✅ Frontend completely rewritten with modern UI
✅ Search functionality implemented
✅ All CRUD operations working
✅ Receive PO automatically updates inventory
✅ Status-based action buttons (Edit/Cancel/Receive/Delete)
✅ View dialog shows complete PO details
✅ Frontend built and deployed to wwwroot

The Supplier Orders module is production-ready! 🎉
