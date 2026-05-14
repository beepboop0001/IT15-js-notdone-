# Testing Guide: Suppliers Module

## Overview
The Suppliers module has been enhanced with additional fields and a table-based UI for better vendor management.

## What Was Changed

### Backend Changes
1. **Model Updates** (`Models/Supplier.cs`):
   - Added `PhoneNumber` field
   - Added `Email` field
   - Added `PaymentTerms` field (e.g., "Cash", "15 days", "30 days")
   - Added `Status` field ("Active" or "Inactive")
   - Added `CreatedDate` field
   - Kept `Contact` field for backward compatibility

2. **DTOs Updated** (`DTOs/SupplierDtos.cs`):
   - Updated `SupplierResponseDto` with new fields
   - Updated `SupplierCreateDto` with new fields

3. **Controller Enhanced** (`Controllers/Api/SuppliersController.cs`):
   - Updated Create method to handle new fields
   - Updated Update method to handle new fields
   - Added proper projection to avoid navigation property errors

4. **Database Migration**:
   - Migration: `20260510095511_AddSupplierEnhancedFields`
   - Status: ✅ Applied successfully

### Frontend Changes
1. **Complete Rewrite** (`frontend/src/routes/inventory.suppliers.tsx`):
   - Changed from card layout to **table layout** (per user request)
   - Added search functionality (filters by name, phone, email, address)
   - Table columns: ID, Name, Phone, Email, Payment Terms, Status, Actions
   - Actions available:
     - **View** (Eye icon): Shows all details in a dialog
     - **Edit** (Pencil icon): Edit supplier information
     - **Activate/Deactivate** (Ban/CheckCircle icon): Toggle status
     - **Delete** (Trash icon): Remove supplier

2. **TypeScript Types** (`frontend/src/lib/api-types.ts`):
   - Updated `SupplierDto` interface with new fields

## Testing Steps

### 1. Start the Application
```bash
# Make sure you're in the project root directory
dotnet run
```
- Backend should start on: http://localhost:5157
- Frontend is served from wwwroot

### 2. Login
- Login as **Owner** or **Manager** (both have access to Suppliers)
- Navigate to: **Inventory → Suppliers**

### 3. Test Create Supplier
1. Click **"Add Supplier"** button
2. Fill in the form:
   - **Supplier Name**: "ABC Coffee Beans Co." (required)
   - **Phone Number**: "+63 912 345 6789" (required)
   - **Email**: "sales@abccoffee.com" (optional)
   - **Payment Terms**: Select "30 days" (dropdown)
   - **Address**: "123 Main St, Manila, Philippines" (optional)
   - **Status**: "Active" (default)
3. Click **"Create Supplier"**
4. ✅ Verify: Toast notification shows success
5. ✅ Verify: New supplier appears in the table

### 4. Test Search Functionality
1. In the search box, type part of the supplier name
2. ✅ Verify: Table filters to show only matching suppliers
3. Try searching by phone number
4. ✅ Verify: Search works for phone numbers too
5. Try searching by email
6. ✅ Verify: Search works for email addresses
7. Clear the search box
8. ✅ Verify: All suppliers are shown again

### 5. Test View Supplier Details
1. Click the **Eye icon** on any supplier row
2. ✅ Verify: Dialog opens showing all supplier details:
   - Supplier ID
   - Status badge
   - Name
   - Phone Number
   - Email
   - Payment Terms
   - Address
   - Created Date (formatted nicely)
3. Click **"Close"**
4. ✅ Verify: Dialog closes

### 6. Test Edit Supplier
1. Click the **Pencil icon** on any supplier row
2. ✅ Verify: Edit dialog opens with current values pre-filled
3. Change some fields:
   - Update phone number
   - Change payment terms to "15 days"
   - Update email
4. Click **"Save Changes"**
5. ✅ Verify: Toast notification shows success
6. ✅ Verify: Table updates with new values

### 7. Test Activate/Deactivate
1. Find an "Active" supplier
2. Click the **Ban icon** (red)
3. ✅ Verify: Toast shows "Supplier deactivated"
4. ✅ Verify: Status badge changes to "Inactive"
5. ✅ Verify: Icon changes to CheckCircle (green)
6. Click the **CheckCircle icon**
7. ✅ Verify: Toast shows "Supplier activated"
8. ✅ Verify: Status badge changes back to "Active"
9. ✅ Verify: Icon changes back to Ban

### 8. Test Delete Supplier
1. Click the **Trash icon** on a supplier row
2. ✅ Verify: Confirmation dialog appears
3. Click **"Cancel"** first
4. ✅ Verify: Nothing happens
5. Click **Trash icon** again
6. Click **"OK"** to confirm
7. ✅ Verify: Toast shows "Supplier deleted"
8. ✅ Verify: Supplier is removed from the table

### 9. Test Empty States
1. If you have suppliers, delete them all
2. ✅ Verify: Message shows "No suppliers yet."
3. Type something in the search box
4. ✅ Verify: Message shows "No suppliers match your search."

### 10. Test Payment Terms Options
1. Click **"Add Supplier"**
2. Click the Payment Terms dropdown
3. ✅ Verify: Options available:
   - Cash
   - 15 days
   - 30 days
   - 45 days
   - 60 days

### 11. Test Status Options
1. In the Create/Edit dialog
2. Click the Status dropdown
3. ✅ Verify: Options available:
   - Active
   - Inactive

## Expected Behavior

### Table Layout
- Clean, professional table with proper spacing
- Columns are properly aligned
- Actions are right-aligned
- Hover effects on rows
- Icons are intuitive and properly sized

### Search
- Real-time filtering as you type
- Searches across: name, phone, email, address
- Case-insensitive search

### Status Badge
- "Active" shows as green badge
- "Inactive" shows as gray/muted badge

### Icons
- Eye (View): Blue/default color
- Pencil (Edit): Default color
- Ban (Deactivate): Yellow/warning color
- CheckCircle (Activate): Green/success color
- Trash (Delete): Red/destructive color

### Dialogs
- View dialog: Read-only, shows all information
- Create dialog: Empty form with defaults
- Edit dialog: Pre-filled with current values
- All dialogs have proper validation

## Common Issues & Solutions

### Issue: "Failed to load suppliers"
- **Cause**: Backend not running or database connection issue
- **Solution**: Check that `dotnet run` is running and database is accessible

### Issue: "Failed to create supplier"
- **Cause**: Required fields missing or validation error
- **Solution**: Ensure Name and Phone Number are filled in

### Issue: Search not working
- **Cause**: JavaScript error or data not loaded
- **Solution**: Check browser console for errors, refresh page

### Issue: Status toggle not working
- **Cause**: Backend validation or permission issue
- **Solution**: Check that you're logged in as Owner or Manager

## Database Schema

The Suppliers table now has these columns:
```sql
SupplierId (int, PK)
Name (nvarchar)
PhoneNumber (nvarchar)
Email (nvarchar)
Address (nvarchar)
PaymentTerms (nvarchar)
Status (nvarchar)
CreatedDate (datetime2)
Contact (nvarchar) -- Legacy field
```

## API Endpoints

- `GET /api/suppliers` - Get all suppliers
- `GET /api/suppliers/{id}` - Get single supplier
- `POST /api/suppliers` - Create supplier
- `PUT /api/suppliers/{id}` - Update supplier
- `DELETE /api/suppliers/{id}` - Delete supplier

## Next Steps (Optional Enhancements)

1. **View Purchase History**: Add a link in the View dialog to see all supplier orders for that supplier
2. **Bulk Import**: Add CSV import functionality for multiple suppliers
3. **Supplier Performance**: Track on-time delivery rates and quality scores
4. **Contact History**: Log communications with suppliers
5. **Document Attachments**: Allow uploading contracts, certificates, etc.

## Summary

✅ Backend model updated with new fields
✅ Database migration created and applied
✅ Controller updated with proper CRUD operations
✅ Frontend completely rewritten with table layout
✅ Search functionality implemented
✅ All CRUD operations working (Create, Read, Update, Delete)
✅ Status toggle (Activate/Deactivate) working
✅ View dialog shows all details
✅ Frontend built and deployed to wwwroot

The Suppliers module is now production-ready! 🎉
