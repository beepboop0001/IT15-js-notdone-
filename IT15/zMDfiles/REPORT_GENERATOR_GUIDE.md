# Report Generator - Implementation Guide

## Overview
Complete report generation system for Sales, Inventory, and Expenses with PDF and Excel export functionality.

## Features Implemented

### 1. Report Types

#### Sales Report
- **Total Sales**: Sum of all orders in date range
- **Total Orders**: Count of orders
- **Average Order Value**: Sales / Orders
- **Order Details Table**: Shows recent orders with ID, date, and amount

#### Inventory Report
- **Total Items**: Count of inventory items
- **Total Quantity**: Sum of all quantities
- **Low Stock Items**: Count of items below threshold
- **Total Value**: Sum of (quantity × unit cost)
- **Inventory Table**: Shows all items with quantity, unit, threshold, and status

#### Expense Report
- **Total Expenses**: Manual + Supplier purchases
- **Manual Expenses**: Sum and count of manual expenses
- **Supplier Purchases**: Sum and count of received POs
- **Expense Breakdown Table**: Shows both manual and supplier expenses

### 2. Date Range Filtering
- **From Date**: Start date for report
- **To Date**: End date for report
- Filters all data (orders, expenses, supplier orders) by date range
- Required fields - must select both dates

### 3. Branch Filtering
- Automatically filters by Manager's assigned branch
- Shows branch name in configuration panel
- All data is branch-specific (handled by backend authorization)

### 4. Report Generation
- **Generate Report Button**: Creates report preview
- Validates date range is selected
- Loads and filters all necessary data
- Displays summary cards with key metrics
- Shows detailed tables with data

### 5. Export Functionality

#### PDF Export (HTML Format)
- Downloads as `.html` file
- Includes:
  * Report header with branch name and date range
  * Summary statistics
  * Detailed data tables
  * Professional formatting
- Can be opened in browser and printed to PDF

#### Excel Export (CSV Format)
- Downloads as `.csv` file
- Can be opened in Excel, Google Sheets, etc.
- Includes all data in tabular format
- Different columns for each report type

## User Flow

### Step 1: Select Report Type
Click one of three buttons:
- Sales Report
- Inventory Report
- Expense Report

### Step 2: Select Date Range
- **From Date**: Click calendar icon, select start date
- **To Date**: Click calendar icon, select end date

### Step 3: Generate Report
- Click "Generate Report" button
- System loads and filters data
- Report preview appears on right side

### Step 4: Review Report
- View summary cards with key metrics
- Scroll through detailed data tables
- Verify data is correct

### Step 5: Export Report
Two export options appear after generation:
- **PDF Button**: Downloads HTML file (can print to PDF)
- **Excel Button**: Downloads CSV file (opens in Excel)

## Report Details

### Sales Report Preview
```
┌─────────────────────────────────────┐
│ Sales Summary                       │
├─────────────────────────────────────┤
│ Total Sales:        ₱42,010.00      │
│ Total Orders:       7               │
│ Avg Order Value:    ₱6,001.43       │
└─────────────────────────────────────┘

Recent Orders:
Order ID | Date       | Amount
#1       | 5/11/2026  | ₱20,000.00
#2       | 5/11/2026  | ₱16.20
...
```

### Inventory Report Preview
```
┌─────────────────────────────────────┐
│ Inventory Summary                   │
├─────────────────────────────────────┤
│ Total Items:        15              │
│ Total Quantity:     1,234           │
│ Low Stock Items:    3               │
│ Total Value:        ₱45,678.00      │
└─────────────────────────────────────┘

Inventory Items:
Item Name | Quantity | Unit | Threshold | Status
Coffee    | 100      | g    | 50        | OK
Ice       | 15       | cups | 20        | Low Stock
...
```

### Expense Report Preview
```
┌─────────────────────────────────────┐
│ Expense Summary                     │
├─────────────────────────────────────┤
│ Total Expenses:     ₱42,010.00      │
│ Manual Expenses:    ₱0.00 (0)       │
│ Supplier Purchases: ₱42,010.00 (7)  │
└─────────────────────────────────────┘

Expense Breakdown:
Type     | Date       | Category/Supplier | Amount
Purchase | 5/11/2026  | Isla Inc.         | ₱20,000.00
Purchase | 5/11/2026  | Milkyway          | ₱9,000.00
...
```

## Technical Implementation

### Data Sources
- **Orders**: `/api/orders` - POS sales data
- **Order Items**: `/api/orderitems` - Individual items in orders
- **Inventory**: `/api/inventoryitems` - Stock levels
- **Expenses**: `/api/expenses` - Manual expenses
- **Supplier Orders**: `/api/supplierorders` - Purchase orders

### Date Filtering Logic
```typescript
const filteredOrders = orders.filter(o => {
  const orderDate = new Date(o.orderDate);
  if (dateFrom && orderDate < new Date(dateFrom)) return false;
  if (dateTo && orderDate > new Date(dateTo + "T23:59:59")) return false;
  return true;
});
```

### PDF Generation
- Creates HTML document with embedded styles
- Includes all report data in tables
- Downloads as `.html` file
- User can open in browser and print to PDF

### Excel Generation
- Creates CSV (Comma-Separated Values) format
- Each report type has different columns
- Downloads as `.csv` file
- Opens directly in Excel/Google Sheets

## File Structure

### Frontend
- `frontend/src/routes/reports.index.tsx` - Main report generator page

### Components Used
- `ProtectedShell` - Authentication wrapper
- `PageHeader` - Page title and subtitle
- `Panel` - Card containers
- `Button` - Action buttons
- `Input` - Date inputs
- `Label` - Form labels
- `Badge` - Status indicators

## User Roles

### Manager
- Can generate reports for their assigned branch only
- Sees only their branch data
- Full access to all report types

### Owner/Accountant
- Can generate reports for all branches in their cafe
- Sees aggregated data across branches
- Full access to all report types

## Testing Checklist

### Sales Report
- [ ] Select "Sales Report"
- [ ] Choose date range with orders
- [ ] Click "Generate Report"
- [ ] Verify total sales matches sum of orders
- [ ] Verify order count is correct
- [ ] Check average order value calculation
- [ ] Click "PDF" - verify download
- [ ] Click "Excel" - verify download and opens in Excel

### Inventory Report
- [ ] Select "Inventory Report"
- [ ] Choose any date range
- [ ] Click "Generate Report"
- [ ] Verify total items count
- [ ] Verify low stock items highlighted
- [ ] Check inventory table shows all items
- [ ] Click "PDF" - verify download
- [ ] Click "Excel" - verify download

### Expense Report
- [ ] Select "Expense Report"
- [ ] Choose date range with expenses
- [ ] Click "Generate Report"
- [ ] Verify total expenses = manual + supplier
- [ ] Check expense breakdown shows both types
- [ ] Verify amounts are correct
- [ ] Click "PDF" - verify download
- [ ] Click "Excel" - verify download

### Date Range Filtering
- [ ] Try generating without dates - should show error
- [ ] Select only "From" date - should show error
- [ ] Select only "To" date - should show error
- [ ] Select valid range - should work
- [ ] Change date range - report should update
- [ ] Change report type - should reset generation

## Future Enhancements

### Advanced Features
1. **Real PDF Generation**
   - Use library like `jsPDF` or `pdfmake`
   - Generate actual PDF files instead of HTML

2. **Charts and Graphs**
   - Add visual charts to reports
   - Sales trends over time
   - Expense category breakdown pie chart
   - Inventory status bar chart

3. **Email Reports**
   - Send reports via email
   - Schedule automatic reports
   - Email to multiple recipients

4. **Custom Date Ranges**
   - Quick select: Today, This Week, This Month, This Year
   - Custom presets: Last 7 days, Last 30 days, etc.

5. **Report Templates**
   - Save custom report configurations
   - Reuse common report settings
   - Share templates with team

6. **Advanced Filters**
   - Filter by product category
   - Filter by expense category
   - Filter by supplier
   - Multiple branch selection (for Owner)

7. **Comparison Reports**
   - Compare two date ranges
   - Year-over-year comparison
   - Month-over-month trends

8. **Export Formats**
   - JSON export for API integration
   - XML export
   - Direct print functionality

## Troubleshooting

### Issue: "Please select date range" error
**Solution**: Make sure both From Date and To Date are selected

### Issue: No data showing in report
**Solution**: 
- Check if date range includes actual data
- Verify branch has data for selected period
- Try expanding date range

### Issue: PDF/Excel buttons disabled
**Solution**: Click "Generate Report" first before exporting

### Issue: Downloaded file won't open
**Solution**:
- PDF (HTML): Open with web browser, then print to PDF
- Excel (CSV): Open with Excel, Google Sheets, or text editor

### Issue: Wrong data in report
**Solution**:
- Verify correct report type selected
- Check date range is correct
- Confirm branch filter is appropriate

## Summary

The Report Generator provides:
- ✅ Three report types (Sales, Inventory, Expenses)
- ✅ Date range filtering
- ✅ Branch-specific data
- ✅ Visual summary cards
- ✅ Detailed data tables
- ✅ PDF export (HTML format)
- ✅ Excel export (CSV format)
- ✅ Professional formatting
- ✅ Real-time data from backend
- ✅ Manager role access

All reports are based on actual branch data and update in real-time as new orders, inventory changes, and expenses are recorded.
