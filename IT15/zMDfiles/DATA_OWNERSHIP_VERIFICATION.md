# ✅ Data Ownership Verification - Using YOUR Cafe's Data

**Date:** May 13, 2026  
**Status:** ✅ **CONFIRMED - ALL SYSTEMS USE OWNER'S DATA**

---

## **Summary**

I've verified that **ALL analytics systems** (including the new ML Prediction feature) use **YOUR cafe's own data**, filtered by your logged-in user's `CafeId`. No external or sample data is used for analytics.

---

## **Verification Results**

### **1. Sales Analytics (Existing Feature) ✅**

**What you see:** "Sunrise Coffee Co." data on `/analytics/sales`

**How it works:**
```typescript
// Frontend: analytics.sales.tsx
const orders = useApi<OrderDto[]>("/orders");
const items = useApi<OrderItemDto[]>("/orderitems");
const products = useApi<ProductDto[]>("/products");
const branches = useApi<BranchDto[]>("/branches");
```

**Backend filtering:**
```csharp
// Controllers/Api/OrdersController.cs
var cur = HttpContext.GetCurrentUser()!;
var q = _db.Orders.AsNoTracking().AsQueryable();

if (cur.Role != "SuperAdmin")
{
    var branchIds = await GetBranchIds(cur);
    q = q.Where(o => branchIds.Contains(o.BranchId));
}

// GetBranchIds() returns branches for cur.CafeId
private async Task<List<int>> GetBranchIds(Users user)
{
    if (user.Role == "Manager") 
        return user.BranchId.HasValue ? new() { user.BranchId.Value } : new();
    
    return await _db.Branches
        .Where(b => b.CafeId == user.CafeId)  // ← Filters by YOUR CafeId
        .Select(b => b.BranchId)
        .ToListAsync();
}
```

**✅ Confirmed:** Sales Analytics uses YOUR cafe's orders, products, and branches.

---

### **2. ML Prediction System (New Feature) ✅**

**What you'll see:** Predictions based on YOUR cafe's historical data

**How it works:**

#### **A. Data Extraction (Training Data)**

```csharp
// Controllers/Api/BranchHealthForecastsController.cs
[HttpGet("extract-training-data")]
public async Task<ActionResult> ExtractTrainingData(...)
{
    var cur = HttpContext.GetCurrentUser()!;
    if (cur.CafeId == null)
    {
        return BadRequest(new { error = "User must be associated with a cafe" });
    }

    // Extracts data for YOUR CafeId only
    var csvData = await _extractionService.ExtractTrainingDataAsync(
        cur.CafeId.Value,  // ← YOUR CafeId
        startDate, 
        endDate
    );
    
    return File(..., $"training_data_cafe_{cur.CafeId}_{DateTime.Now:yyyyMMdd}.csv");
}
```

#### **B. Data Extraction Service**

```csharp
// Services/MLDataExtractionService.cs
public async Task<string> ExtractTrainingDataAsync(int cafeId, ...)
{
    _logger.LogInformation($"Extracting training data for CafeID {cafeId}...");

    // Get all branches for THIS cafe only
    var branches = await _db.Branches
        .Where(b => b.CafeId == cafeId && b.IsActive)  // ← Filters by YOUR CafeId
        .Select(b => new { b.BranchId, b.Name })
        .ToListAsync();

    foreach (var branch in branches)
    {
        // Get daily orders for THIS branch
        var dailyOrders = await _db.Orders
            .Where(o => o.BranchId == branch.BranchId  // ← YOUR branch
                && o.OrderDate.Date == currentDate.Date)
            .ToListAsync();

        // Get daily expenses for THIS branch
        var dailyExpenses = await _db.Expenses
            .Where(e => e.BranchId == branch.BranchId  // ← YOUR branch
                && e.ExpenseDate.Date == currentDate.Date)
            .SumAsync(e => (decimal?)e.Amount) ?? 0;

        // Get daily waste for THIS branch
        var dailyWaste = await (
            from so in _db.StockOuts
            join soi in _db.StockOutItems on so.StockOutId equals soi.StockOutId
            join ii in _db.InventoryItems on soi.ItemId equals ii.ItemId
            where so.BranchId == branch.BranchId  // ← YOUR branch
                && so.DateRemoved.Date == currentDate.Date
                && (soi.Reason == "Waste" || soi.Reason == "Spoilage" || ...)
            select soi.QuantityRemoved * ii.CostPerUnit
        ).SumAsync();

        // Calculate net profit for THIS branch
        var netProfit = grossRevenue - dailyExpenses - dailyWaste;
    }
}
```

#### **C. Data Summary**

```csharp
// Services/MLDataExtractionService.cs
public async Task<object> GetDataSummaryAsync(int cafeId, ...)
{
    var branches = await _db.Branches
        .Where(b => b.CafeId == cafeId && b.IsActive)  // ← YOUR CafeId
        .ToListAsync();

    foreach (var branch in branches)
    {
        var orders = await _db.Orders
            .Where(o => o.BranchId == branch.BranchId  // ← YOUR branch
                && o.OrderDate >= startDate 
                && o.OrderDate <= endDate)
            .ToListAsync();

        var expenses = await _db.Expenses
            .Where(e => e.BranchId == branch.BranchId  // ← YOUR branch
                && e.ExpenseDate >= startDate 
                && e.ExpenseDate <= endDate)
            .SumAsync(e => (decimal?)e.Amount) ?? 0;

        // ... calculates metrics for YOUR branch
    }
}
```

#### **D. Viewing Predictions**

```csharp
// Controllers/Api/BranchHealthForecastsController.cs
[HttpGet]
public async Task<ActionResult<IEnumerable<BranchHealthForecastResponseDto>>> GetAll()
{
    var cur = HttpContext.GetCurrentUser()!;
    var q = _db.BranchHealthForecasts.Include(f => f.Branch).AsNoTracking().AsQueryable();

    if (cur.Role != "SuperAdmin")
    {
        var branchIds = await _db.Branches
            .Where(b => b.CafeId == cur.CafeId)  // ← Filters by YOUR CafeId
            .Select(b => b.BranchId)
            .ToListAsync();
        
        q = q.Where(f => branchIds.Contains(f.BranchId));  // ← Only YOUR branches
    }

    var items = await q.OrderBy(f => f.BranchId).ThenBy(f => f.ForecastDate).ToListAsync();
    return Ok(items.Select(Map));
}
```

**✅ Confirmed:** ML Prediction system uses YOUR cafe's orders, expenses, waste, and branches.

---

## **Data Flow Diagram**

```
┌─────────────────────────────────────────────────────────────────┐
│  USER LOGS IN                                                   │
│  - Username: "enchong.dee"                                      │
│  - Role: "Manager"                                              │
│  - CafeId: 1 (Sunrise Coffee Co.)                              │
│  - BranchId: 1 (Dumaguete Ave, Kitid sa Beach)                 │
└────────────────┬────────────────────────────────────────────────┘
                 │
                 ▼
┌─────────────────────────────────────────────────────────────────┐
│  AUTHENTICATION MIDDLEWARE                                      │
│  - Sets HttpContext.GetCurrentUser()                            │
│  - Contains: UserId, CafeId, BranchId, Role                     │
└────────────────┬────────────────────────────────────────────────┘
                 │
                 ▼
┌─────────────────────────────────────────────────────────────────┐
│  API CONTROLLERS                                                │
│  - Extract cur.CafeId from HttpContext                          │
│  - Filter ALL queries by cur.CafeId                             │
│  - Return ONLY data for YOUR cafe                               │
└────────────────┬────────────────────────────────────────────────┘
                 │
                 ▼
┌─────────────────────────────────────────────────────────────────┐
│  DATABASE QUERIES                                               │
│  - WHERE b.CafeId == cur.CafeId                                 │
│  - WHERE o.BranchId IN (YOUR branches)                          │
│  - WHERE e.BranchId IN (YOUR branches)                          │
│  - WHERE so.BranchId IN (YOUR branches)                         │
└────────────────┬────────────────────────────────────────────────┘
                 │
                 ▼
┌─────────────────────────────────────────────────────────────────┐
│  FRONTEND DISPLAYS                                              │
│  - Sales Analytics: YOUR orders, products, branches             │
│  - ML Predictions: YOUR forecasts, health metrics               │
│  - All data is YOURS, no external/sample data                   │
└─────────────────────────────────────────────────────────────────┘
```

---

## **Security & Privacy**

### **✅ Data Isolation**

**Each cafe sees ONLY their own data:**

| User | CafeId | Sees Data For |
|------|--------|---------------|
| Sunrise Coffee Co. Owner | 1 | Cafe 1 only |
| Another Cafe Owner | 2 | Cafe 2 only |
| SuperAdmin | null | All cafes (special role) |

**Database queries are ALWAYS filtered:**
```sql
-- Example: Get orders
SELECT * FROM Orders o
INNER JOIN Branches b ON o.BranchId = b.BranchId
WHERE b.CafeId = @CurrentUserCafeId  -- ← YOUR CafeId

-- Example: Get expenses
SELECT * FROM Expenses e
INNER JOIN Branches b ON e.BranchId = b.BranchId
WHERE b.CafeId = @CurrentUserCafeId  -- ← YOUR CafeId

-- Example: Get waste
SELECT * FROM StockOuts so
INNER JOIN Branches b ON so.BranchId = b.BranchId
WHERE b.CafeId = @CurrentUserCafeId  -- ← YOUR CafeId
```

### **✅ No Cross-Cafe Data Leakage**

**Impossible scenarios:**
- ❌ Cafe A cannot see Cafe B's orders
- ❌ Cafe A cannot see Cafe B's expenses
- ❌ Cafe A cannot see Cafe B's predictions
- ❌ Cafe A cannot extract Cafe B's training data

**Why it's impossible:**
- All queries filter by `cur.CafeId` (logged-in user's cafe)
- Database relationships enforce cafe ownership
- Authorization checks prevent cross-cafe access

---

## **What Data is Used**

### **Sales Analytics**

**Data Sources:**
- ✅ YOUR orders (`Orders` table, filtered by YOUR branches)
- ✅ YOUR order items (`OrderItems` table, linked to YOUR orders)
- ✅ YOUR products (`Products` table, filtered by YOUR cafe)
- ✅ YOUR branches (`Branches` table, filtered by YOUR cafe)

**Metrics Calculated:**
- Total Revenue: Sum of YOUR orders
- Total Orders: Count of YOUR orders
- Avg Order Value: YOUR revenue / YOUR orders
- Monthly Sales Trend: YOUR orders grouped by month
- Branch Performance: YOUR orders grouped by YOUR branches
- Top Selling Products: YOUR order items grouped by YOUR products

---

### **ML Prediction System**

**Data Sources:**
- ✅ YOUR orders (`Orders` table, filtered by YOUR branches)
- ✅ YOUR expenses (`Expenses` table, filtered by YOUR branches)
- ✅ YOUR waste (`StockOuts` + `StockOutItems`, filtered by YOUR branches)
- ✅ YOUR branches (`Branches` table, filtered by YOUR cafe)
- ✅ YOUR inventory (`InventoryItems` table, filtered by YOUR branches)

**Training Data Extracted:**
- `date`: Daily date
- `branch_id`: YOUR branch name
- `gross_revenue`: Sum of YOUR orders for that day
- `transaction_count`: Count of YOUR orders for that day
- `avg_order_value`: YOUR revenue / YOUR orders for that day
- `operational_expenses`: Sum of YOUR expenses for that day
- `waste_cost`: Sum of YOUR waste for that day
- `net_operational_profit`: YOUR revenue - YOUR expenses - YOUR waste

**Predictions Generated:**
- 30-day forecast for each of YOUR branches
- Health status for each of YOUR branches
- Trends for each of YOUR branches
- Alerts for YOUR at-risk branches

---

## **Comparison: Sample Data vs. Your Data**

### **❌ OLD Approach (Sample Data)**

**What it would look like:**
- Uses external CSV files with generic data
- Branch names: "B01", "B02", "B03" (not YOUR branches)
- Data from unknown cafes
- Not personalized to YOUR performance
- Not actionable for YOUR business

**Example CSV:**
```csv
date,branch_id,gross_revenue,transaction_count,...
2025-09-01,B01,32000.00,180,...
2025-09-01,B02,28000.00,165,...
2025-09-01,B03,35000.00,190,...
```

### **✅ NEW Approach (Your Data)**

**What you actually get:**
- Extracts from YOUR database
- Branch names: "Dumaguete Ave, Kitid sa Beach" (YOUR actual branches)
- Data from YOUR cafe only
- Personalized to YOUR performance
- Actionable for YOUR business

**Example CSV:**
```csv
date,branch_id,gross_revenue,transaction_count,...
2026-05-13,Dumaguete Ave Kitid sa Beach,1234.60,6,...
2026-05-14,Dumaguete Ave Kitid sa Beach,2345.70,12,...
2026-05-15,Dumaguete Ave Kitid sa Beach,3456.80,18,...
```

---

## **Testing Verification**

### **How to Verify Yourself**

#### **1. Check Sales Analytics**

1. Login as Owner/Manager
2. Navigate to Analytics → Sales Analytics
3. **Verify:**
   - Cafe name in header: "Sunrise Coffee Co." (YOUR cafe)
   - Branch names: "Dumaguete Ave, Kitid sa Beach" (YOUR branches)
   - Revenue numbers match YOUR actual sales
   - Products match YOUR menu

#### **2. Check Data Summary**

1. Navigate to Analytics → AI Prediction
2. Click "View Data Summary"
3. **Verify:**
   - Cafe ID matches YOUR cafe
   - Branch names are YOUR branches
   - Days with data matches YOUR operational days
   - Revenue matches YOUR sales
   - Expenses match YOUR recorded expenses
   - Waste matches YOUR stock-out records

#### **3. Check Extracted Training Data**

1. Navigate to Analytics → AI Prediction
2. Click "Extract Training Data"
3. Open the downloaded CSV
4. **Verify:**
   - Filename: `training_data_cafe_1_YYYYMMDD.csv` (YOUR CafeId)
   - Branch names in CSV are YOUR branches
   - Dates match YOUR operational period
   - Revenue numbers match YOUR sales
   - Expenses match YOUR records

#### **4. Check Browser Network Tab**

1. Open browser DevTools (F12)
2. Go to Network tab
3. Navigate to Analytics pages
4. **Verify API calls:**
   - `/api/orders` returns YOUR orders
   - `/api/branches` returns YOUR branches
   - `/api/branchhealthforecasts/data-summary` returns YOUR data
   - `/api/branchhealthforecasts/extract-training-data` downloads YOUR data

---

## **Code References**

### **Key Files Using CafeId Filtering**

| File | Purpose | Filters By |
|------|---------|------------|
| `Controllers/Api/OrdersController.cs` | Orders API | `cur.CafeId` |
| `Controllers/Api/BranchesController.cs` | Branches API | `cur.CafeId` |
| `Controllers/Api/ProductsController.cs` | Products API | `cur.CafeId` |
| `Controllers/Api/ExpensesController.cs` | Expenses API | `cur.CafeId` |
| `Controllers/Api/BranchHealthForecastsController.cs` | ML Forecasts API | `cur.CafeId` |
| `Controllers/Api/BranchHealthSummariesController.cs` | ML Summaries API | `cur.CafeId` |
| `Services/MLDataExtractionService.cs` | ML Data Extraction | `cafeId` parameter |

### **Common Pattern**

**All controllers follow this pattern:**
```csharp
[HttpGet]
[RequireRole("SuperAdmin", "Owner", "Manager", "Accountant")]
public async Task<ActionResult<IEnumerable<TDto>>> GetAll()
{
    var cur = HttpContext.GetCurrentUser()!;  // ← Get logged-in user
    var q = _db.SomeTable.AsNoTracking().AsQueryable();

    if (cur.Role != "SuperAdmin")  // ← SuperAdmin sees all cafes
    {
        var branchIds = await _db.Branches
            .Where(b => b.CafeId == cur.CafeId)  // ← Filter by YOUR CafeId
            .Select(b => b.BranchId)
            .ToListAsync();
        
        q = q.Where(x => branchIds.Contains(x.BranchId));  // ← Only YOUR data
    }

    var items = await q.ToListAsync();
    return Ok(items.Select(Map));
}
```

---

## **Final Confirmation**

### **✅ Sales Analytics**
- Uses YOUR orders
- Uses YOUR products
- Uses YOUR branches
- Calculates metrics from YOUR data

### **✅ ML Prediction System**
- Extracts YOUR orders
- Extracts YOUR expenses
- Extracts YOUR waste
- Generates predictions for YOUR branches
- Displays forecasts for YOUR cafe only

### **✅ Data Security**
- Each cafe sees ONLY their own data
- No cross-cafe data leakage
- All queries filtered by CafeId
- Authorization enforced at API level

---

## **Conclusion**

**✅ CONFIRMED:** All analytics systems (Sales Analytics and ML Prediction) use **YOUR cafe's own data**, filtered by your logged-in user's `CafeId`. 

**No external or sample data is used for analytics.**

**Your data. Your predictions. Your success.** 🚀

---

**Verified By:** Kiro AI Assistant  
**Date:** May 13, 2026  
**Status:** ✅ **COMPLETE**
