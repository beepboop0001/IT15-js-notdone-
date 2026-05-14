# Date Filter Implementation Plan

## Overview
Add date range filters and "Latest to Oldest" sorting to transaction and inventory pages across Owner, Manager, and Accountant roles.

## Components Created

### 1. DateFilter Component (`frontend/src/components/date-filter.tsx`)
Reusable date range filter with:
- From Date input
- To Date input
- Clear button (when dates are set)
- Calendar icons
- Responsive layout

### 2. Date Utilities (`frontend/src/lib/date-utils.ts`)
Helper functions:
- `sortByDateDesc()` - Sort items by date field (latest to oldest)
- `filterByDateRange()` - Filter items by date range

## Pages to Update

### Cafe Owner Side
1. ✅ **Transaction Page** (`finance.transactions.tsx`)
   - Date filter: transactionDate
   - Latest to oldest sorting
   
2. ⏳ **Expenses Page** (`finance.expenses.tsx`)
   - Date filter: expenseDate
   - Latest to oldest sorting

### Manager Side
3. ⏳ **Order History Page** (`pos.history.tsx`)
   - Latest to oldest sorting only (no date filter UI, just sort)
   - Sort by: orderDate
   
4. ⏳ **Inventory Dashboard Page** (`inventory.index.tsx`)
   - Latest to oldest sorting
   - Sort by: createdAt or lastUpdated
   
5. ⏳ **Stock In Page** (`inventory.stock-in.tsx`)
   - Date filter: dateReceived
   - Latest to oldest sorting
   
6. ⏳ **Stock Out Page** (`inventory.stock-out.tsx`)
   - Date filter: dateIssued
   - Latest to oldest sorting
   
7. ⏳ **Suppliers Order Page** (`inventory.supplier-orders.tsx`)
   - Date filter: orderDate
   - Latest to oldest sorting
   
8. ⏳ **Transactions Page** (`finance.transactions.tsx`)
   - Same as Owner (already done)
   
9. ⏳ **Expenses Page** (`finance.expenses.tsx`)
   - Same as Owner (already done)

### Accountant Side
10. ⏳ **Transactions Page** (`finance.transactions.tsx`)
    - Same as Owner (already done)
    
11. ⏳ **Expenses Page** (`finance.expenses.tsx`)
    - Same as Owner (already done)

## Implementation Pattern

For each page:

### 1. Add Imports
```typescript
import { DateFilter } from "@/components/date-filter";
import { sortByDateDesc, filterByDateRange } from "@/lib/date-utils";
```

### 2. Add State
```typescript
const [startDate, setStartDate] = useState("");
const [endDate, setEndDate] = useState("");
```

### 3. Apply Sorting and Filtering
```typescript
// Sort by date (latest to oldest)
const sortedItems = sortByDateDesc(items, "dateField");

// Filter by date range
const dateFilteredItems = filterByDateRange(
  sortedItems,
  "dateField",
  startDate,
  endDate
);

// Then apply other filters (search, etc.)
const filteredItems = dateFilteredItems.filter(/* search logic */);
```

### 4. Add UI (if date filter needed)
```tsx
<Panel title="Filters" className="mb-4">
  <div className="space-y-3">
    {/* Search input if exists */}
    <DateFilter
      startDate={startDate}
      endDate={endDate}
      onStartDateChange={setStartDate}
      onEndDateChange={setEndDate}
      onClear={() => {
        setStartDate("");
        setEndDate("");
      }}
    />
  </div>
</Panel>
```

### 5. For Sort-Only Pages (like Order History)
Just apply sorting, no UI changes needed:
```typescript
const sortedOrders = sortByDateDesc(orders, "orderDate");
// Use sortedOrders instead of orders in rendering
```

## Date Fields by Page

| Page | Date Field | Filter UI | Sort |
|------|-----------|-----------|------|
| Transactions | transactionDate | ✅ | ✅ |
| Expenses | expenseDate | ✅ | ✅ |
| Order History | orderDate | ❌ | ✅ |
| Inventory Dashboard | N/A | ❌ | ❌ |
| Stock In | dateReceived | ✅ | ✅ |
| Stock Out | dateIssued | ✅ | ✅ |
| Supplier Orders | orderDate | ✅ | ✅ |

## Testing Checklist

- [ ] Date filter shows calendar icons
- [ ] From/To date inputs work correctly
- [ ] Clear button appears when dates are set
- [ ] Clear button resets both dates
- [ ] Filtering works with only start date
- [ ] Filtering works with only end date
- [ ] Filtering works with both dates
- [ ] Latest to oldest sorting works
- [ ] Sorting + filtering work together
- [ ] Search + date filter work together
- [ ] Empty states show correct messages
- [ ] Date comparison includes full day (00:00 to 23:59)

## Benefits

1. **Better Data Management** - Users can focus on specific time periods
2. **Improved Performance** - Filter large datasets by date
3. **Consistent UX** - Same filter component across all pages
4. **Latest First** - Most recent data appears first (most useful)
5. **Flexible Filtering** - Can filter by start date only, end date only, or both
6. **Clear Visual Feedback** - Calendar icons and clear button

## Next Steps

1. Update remaining pages with date filters
2. Test all pages thoroughly
3. Verify sorting works correctly
4. Ensure date range filtering is accurate
5. Check mobile responsiveness
6. Update user documentation if needed
