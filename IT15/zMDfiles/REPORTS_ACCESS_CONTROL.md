# Reports Module - Access Control Summary

## Overview
The Reports module contains confidential financial data and is restricted to specific roles only.

## Access Control by Role

### ✅ **Cafe Owner**
- **Full Access** to all report types
- Can view all branches in their cafe
- Access to:
  * Report Generator (Sales, Inventory, Expenses)
  * Branch Performance Report (all branches)

### ✅ **Accountant**
- **Full Access** to all report types
- Can view all branches in their cafe
- Access to:
  * Report Generator (Sales, Inventory, Expenses)
  * Branch Performance Report (all branches)

### ✅ **Manager**
- **Limited Access** to reports
- Can only view their assigned branch
- Access to:
  * Report Generator (Sales, Inventory, Expenses) - own branch only
  * Branch Performance Report - own branch only

### ❌ **SuperAdmin**
- **NO ACCESS** to Reports module
- Reports contain confidential cafe financial data
- SuperAdmin is platform administrator, not cafe staff

### ❌ **Cashier**
- **NO ACCESS** to Reports module
- Cashiers should focus on POS operations
- No need for financial reporting access

## Implementation Details

### RBAC Configuration (`frontend/src/lib/rbac.ts`)
```typescript
export const ROLE_MODULES: Record<Role, ModuleKey[]> = {
  SuperAdmin: [
    "Dashboard",
    "POS",
    "Inventory",
    "Products",
    "Analytics",
    "Finance",
    // "Reports" - REMOVED
    "Administration",
    "Security",
    "Settings",
  ],
  Owner: [
    "Dashboard",
    "Subscription",
    "Products",
    "Analytics",
    "Finance",
    "Reports", // ✅ HAS ACCESS
    "Administration",
    "Settings",
  ],
  Manager: [
    "Dashboard",
    "POS",
    "Inventory",
    "Products",
    "Analytics",
    "Finance",
    "Reports", // ✅ HAS ACCESS (limited)
    "Settings"
  ],
  Accountant: [
    "Dashboard",
    "Finance",
    "Analytics",
    "Reports", // ✅ HAS ACCESS
    "Settings"
  ],
  Cashier: [
    "Dashboard",
    "POS",
    "Products",
    // "Reports" - NO ACCESS
    "Settings"
  ],
};
```

### Branch Report Data Filtering
```typescript
// Filter branches based on user role
const visibleBranches = useMemo(() => {
  if (user?.role === "Manager" || user?.role === "Cashier") {
    // Manager/Cashier see only their branch
    return branchPerformance.filter(bp => bp.branch.branchId === user.branchId);
  }
  if (user?.role === "Owner" || user?.role === "Accountant") {
    // Owner/Accountant see all branches in their cafe
    return branchPerformance;
  }
  // No access for other roles (including SuperAdmin)
  return [];
}, [branchPerformance, user]);
```

## Security Measures

### 1. **Frontend Route Protection**
- RBAC checks prevent unauthorized navigation
- Users without Reports access don't see the menu item
- Direct URL access is blocked by ProtectedShell

### 2. **Backend Authorization**
- All API endpoints filter data by user's cafe/branch
- Manager/Cashier: Only see their assigned branch data
- Owner/Accountant: Only see their cafe's data
- SuperAdmin: No special access to cafe financial data

### 3. **Data Isolation**
- Each cafe's data is completely isolated
- No cross-cafe data visibility
- Branch-level isolation for Manager/Cashier roles

## Report Types and Access

### Report Generator (`/reports`)
**Access**: Owner, Accountant, Manager

**Features**:
- Sales Report: Order history and revenue
- Inventory Report: Stock levels and values
- Expense Report: Manual expenses + supplier purchases
- Date range filtering
- PDF/Excel export

**Data Scope**:
- Owner/Accountant: All branches in their cafe
- Manager: Only their assigned branch

### Branch Performance Report (`/reports/branches`)
**Access**: Owner, Accountant, Manager

**Features**:
- Current month financial overview
- Revenue, expenses, profit per branch
- Health status indicators
- Performance metrics

**Data Scope**:
- Owner/Accountant: All branches with summary totals
- Manager: Only their assigned branch (no summary)

## Why SuperAdmin is Excluded

### Confidentiality
- Financial reports contain sensitive business data
- Profit margins, revenue, expenses are confidential
- Only cafe staff should access this information

### Role Separation
- SuperAdmin manages the platform, not individual cafes
- Platform administration ≠ Business management
- Clear separation of concerns

### Trust and Privacy
- Cafe owners trust the platform with their data
- They don't expect platform admins to view financials
- Privacy is a key selling point

## Testing Access Control

### Test as Owner
1. Login as Cafe Owner
2. Navigate to Reports menu
3. ✅ Should see: Report Generator, Branch Report
4. ✅ Should see: All branches in cafe

### Test as Accountant
1. Login as Accountant
2. Navigate to Reports menu
3. ✅ Should see: Report Generator, Branch Report
4. ✅ Should see: All branches in cafe

### Test as Manager
1. Login as Manager
2. Navigate to Reports menu
3. ✅ Should see: Report Generator, Branch Report
4. ✅ Should see: Only assigned branch
5. ❌ Should NOT see: Other branches or summary totals

### Test as Cashier
1. Login as Cashier
2. Check sidebar menu
3. ❌ Should NOT see: Reports menu item
4. Try direct URL: `/reports`
5. ❌ Should be blocked or redirected

### Test as SuperAdmin
1. Login as SuperAdmin
2. Check sidebar menu
3. ❌ Should NOT see: Reports menu item
4. Try direct URL: `/reports`
5. ❌ Should be blocked or redirected

## Summary

**Reports Module Access**:
- ✅ Cafe Owner: Full access, all branches
- ✅ Accountant: Full access, all branches
- ✅ Manager: Limited access, own branch only
- ❌ SuperAdmin: No access (confidential data)
- ❌ Cashier: No access (not needed for role)

This ensures financial data remains confidential and is only accessible to authorized cafe personnel.
