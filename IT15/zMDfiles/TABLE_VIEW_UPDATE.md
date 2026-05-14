# Employee & Accountant Table View Update

## Overview
Updated the employee and accountant list tables to show only essential information with a "View" button to display complete details in a modal dialog.

## Changes Made

### Employee Table (frontend/src/routes/admin.employees.tsx)

#### Table Columns (Simplified)
**Before:**
- Name
- Username
- Role
- Branch
- Date Created
- Status
- Date Deactivated
- Actions

**After:**
- First Name
- Last Name
- Address
- Phone Number
- Status
- Actions (View, Reassign, Deactivate/Activate)

#### New View Dialog
Added `ViewEmployeeDialog` component that displays complete employee information organized into sections:

**Personal Information:**
- First Name
- Last Name
- Age
- Sex
- Address

**Contact Information:**
- Phone Number
- Email Address

**Account Information:**
- Username
- Role (with Manager highlighted)
- Branch
- Status (Active/Inactive)

**Employment Information:**
- Date Created
- Date Deactivated (if applicable)
- Deactivation Reason (if applicable)

### Accountant Table (frontend/src/routes/admin.accountant.tsx)

#### Table Columns (Simplified)
**Before:**
- Name
- Username
- Email
- Status
- Actions

**After:**
- First Name
- Last Name
- Address
- Phone Number
- Status
- Actions (View, Deactivate/Activate)

#### New View Dialog
Added `ViewAccountantDialog` component with the same structure as employee view (minus branch assignment since accountants are cafe-wide).

## UI/UX Improvements

### Table Benefits
1. **Cleaner Layout** - Fewer columns make the table easier to scan
2. **Essential Info First** - Shows the most important identification and contact details
3. **Better Mobile Experience** - Fewer columns work better on smaller screens
4. **Faster Loading** - Less data rendered initially

### View Dialog Features
1. **Organized Sections** - Information grouped logically with headers
2. **Visual Hierarchy** - Section titles in primary color, labels in muted color
3. **2-Column Grid** - Efficient use of space for related fields
4. **Responsive Design** - Scrollable on smaller screens (max-h-[90vh])
5. **Complete Information** - All employee/accountant details in one place
6. **Read-Only View** - Clear presentation without edit functionality

### Action Buttons
- **View Button** - Eye icon, available for both active and inactive employees
- **Reassign Button** - Only for active employees (employees only)
- **Deactivate Button** - Ban icon, only for active employees
- **Activate Button** - CheckCircle icon, only for inactive employees

## Visual Design

### Table Layout
```
┌─────────────┬─────────────┬──────────────┬──────────────┬────────┬─────────────┐
│ First Name  │ Last Name   │ Address      │ Phone Number │ Status │ Actions     │
├─────────────┼─────────────┼──────────────┼──────────────┼────────┼─────────────┤
│ Juan        │ Dela Cruz   │ 123 Main St  │ 09123456789  │ Active │ View Reass. │
│ Maria       │ Santos      │ 456 Oak Ave  │ 09187654321  │ Active │ View Reass. │
└─────────────┴─────────────┴──────────────┴──────────────┴────────┴─────────────┘
```

### View Dialog Layout
```
┌────────────────────────────────────────────────────────┐
│  Employee Details                                   ✕  │
├────────────────────────────────────────────────────────┤
│                                                        │
│  Personal Information                                  │
│  ┌──────────────────┬──────────────────┐             │
│  │ First Name       │ Last Name        │             │
│  │ Juan             │ Dela Cruz        │             │
│  ├──────────────────┼──────────────────┤             │
│  │ Age              │ Sex              │             │
│  │ 25               │ Male             │             │
│  └──────────────────┴──────────────────┘             │
│  Address: 123 Main St, Barangay, City, Province       │
│                                                        │
│  ─────────────────────────────────────────────────    │
│                                                        │
│  Contact Information                                   │
│  ┌──────────────────┬──────────────────┐             │
│  │ Phone Number     │ Email Address    │             │
│  │ 09123456789      │ juan@email.com   │             │
│  └──────────────────┴──────────────────┘             │
│                                                        │
│  ─────────────────────────────────────────────────    │
│                                                        │
│  Account Information                                   │
│  ┌──────────────────┬──────────────────┐             │
│  │ Username         │ Role             │             │
│  │ juan.delacruz    │ Cashier          │             │
│  ├──────────────────┼──────────────────┤             │
│  │ Branch           │ Status           │             │
│  │ Main Branch      │ Active           │             │
│  └──────────────────┴──────────────────┘             │
│                                                        │
│  ─────────────────────────────────────────────────    │
│                                                        │
│  Employment Information                                │
│  ┌──────────────────┬──────────────────┐             │
│  │ Date Created     │                  │             │
│  │ 5/12/2026        │                  │             │
│  └──────────────────┴──────────────────┘             │
│                                                        │
│                                    [Close]             │
└────────────────────────────────────────────────────────┘
```

## Code Structure

### New Components

#### ViewEmployeeDialog
```typescript
function ViewEmployeeDialog({
  user,
  branches,
  onClose,
}: {
  user: UserDto;
  branches: BranchDto[];
  onClose: () => void;
})
```

#### ViewAccountantDialog
```typescript
function ViewAccountantDialog({
  user,
  onClose,
}: {
  user: UserDto;
  onClose: () => void;
})
```

### State Management
Added `viewing` state to both pages:
```typescript
const [viewing, setViewing] = useState<UserDto | null>(null);
```

### Icon Imports
Added Eye icon from lucide-react:
```typescript
import { Plus, Pencil, Ban, CheckCircle, Eye } from "lucide-react";
```

## User Workflow

### Viewing Employee Details
1. User clicks "View" button on any employee row
2. Modal dialog opens showing complete employee information
3. Information is organized into logical sections
4. User can read all details without editing
5. User clicks "Close" to return to the table

### Benefits for Cafe Owners
1. **Quick Scanning** - Table shows key identification info at a glance
2. **Detailed Review** - View dialog provides complete employee records
3. **Clean Interface** - Less clutter, easier to find specific employees
4. **Better Organization** - Information grouped by category
5. **Professional Presentation** - Polished, easy-to-read format

## Responsive Design

### Table
- Horizontal scroll on smaller screens
- Maintains readability with fewer columns
- Actions column stays visible on the right

### View Dialog
- Max width: 2xl (672px)
- Max height: 90vh (scrollable)
- 2-column grid for field pairs
- Full-width for address and long text
- Mobile-friendly spacing

## Accessibility

- Semantic HTML structure
- Proper heading hierarchy (h3 for sections)
- Label elements for field names
- Clear visual hierarchy with color coding
- Keyboard navigation support (dialog)
- Screen reader friendly

## Files Modified

- `frontend/src/routes/admin.employees.tsx`
  - Updated table columns
  - Added ViewEmployeeDialog component
  - Added viewing state and handlers
  - Updated action buttons

- `frontend/src/routes/admin.accountant.tsx`
  - Updated table columns
  - Added ViewAccountantDialog component
  - Added viewing state and handlers
  - Updated action buttons

## Testing Checklist

- [ ] Employee table displays correct columns
- [ ] Accountant table displays correct columns
- [ ] View button opens dialog for employees
- [ ] View button opens dialog for accountants
- [ ] All employee information displays correctly in dialog
- [ ] All accountant information displays correctly in dialog
- [ ] Dialog closes when clicking Close button
- [ ] Dialog closes when clicking outside (if enabled)
- [ ] View works for both active and inactive employees
- [ ] Reassign and Deactivate buttons still work
- [ ] Activate button still works for inactive employees
- [ ] Dialog is scrollable on small screens
- [ ] Table is horizontally scrollable on small screens
- [ ] All data fields show "—" when empty

## Future Enhancements

Potential improvements:
- Add "Edit" button in view dialog for quick updates
- Add "Print" button to generate employee record PDF
- Add "Export" button to download employee data
- Add profile photo display in view dialog
- Add employment history timeline
- Add notes/comments section
- Add document attachments list
- Add performance metrics (if applicable)
