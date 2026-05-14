# 🧪 ML Prediction System - Testing Guide

## **Implementation Status: ✅ COMPLETE**

All components have been implemented and are ready for testing.

---

## **What's Been Implemented**

### **✅ Backend (C# / ASP.NET Core)**

1. **Database Models**
   - `Models/BranchHealthForecast.cs` - Stores daily predictions
   - `Models/BranchHealthSummary.cs` - Stores aggregated health metrics
   - Migration applied: `20260513105515_AddBranchHealthForecastTables`

2. **Services**
   - `Services/MLForecastImportService.cs` - Imports CSV predictions into database
   - `Services/MLDataExtractionService.cs` - Extracts cafe-specific training data
   - Both registered in `Program.cs`

3. **API Controllers**
   - `Controllers/Api/BranchHealthForecastsController.cs`
     - `GET /api/branchhealthforecasts` - Get all forecasts
     - `GET /api/branchhealthforecasts/branch/{id}` - Get forecasts for specific branch
     - `GET /api/branchhealthforecasts/data-summary` - View data summary
     - `GET /api/branchhealthforecasts/extract-training-data` - Download training CSV
     - `POST /api/branchhealthforecasts/save-training-data` - Save training data to file
     - `POST /api/branchhealthforecasts/import` - Import ML predictions
   - `Controllers/Api/BranchHealthSummariesController.cs`
     - `GET /api/branchhealthsummaries` - Get all summaries

4. **DTOs**
   - `DTOs/AnalyticsDtos.cs` - Request/response DTOs for forecasts and summaries

### **✅ Frontend (React / TypeScript / TanStack Router)**

1. **Type Definitions**
   - `frontend/src/lib/api-types.ts` - TypeScript interfaces for API responses

2. **UI Components**
   - `frontend/src/routes/analytics.predictions.tsx` - Complete prediction dashboard
     - KPI cards (Avg Forecast Profit, Healthy Days, Critical Days, Branches at Risk)
     - Data Summary panel with branch-level metrics
     - 30-day forecast line chart (multi-branch)
     - Executive summary table
     - Branch health cards
     - Action buttons: View Data Summary, Extract Training Data, Import ML Predictions

### **✅ Documentation**

1. `zMDfiles/ML_OWNER_WORKFLOW.md` - Complete workflow guide
2. `zMDfiles/ML_IMPLEMENTATION_SUMMARY.md` - Technical implementation details
3. `zMDfiles/ML_QUICK_START.md` - Quick start guide
4. `AIPrediction/README.md` - ML model documentation

### **✅ ML Assets**

1. `AIPrediction/cafe_profit_model_xgboost.pkl` - Pre-trained XGBoost model
2. `AIPrediction/cafe_branch_health_forecaster.ipynb` - Jupyter notebook for training
3. `AIPrediction/branch_health_forecast_30day.csv` - Sample forecast output
4. `AIPrediction/executive_summary.csv` - Sample summary output

---

## **Testing Checklist**

### **Phase 1: Backend API Testing**

#### **1.1 Start the Backend**

```bash
cd c:\Users\jan\source\repos\IT15\IT15
dotnet run
```

**Expected Output:**
```
info: Microsoft.Hosting.Lifetime[14]
      Now listening on: http://localhost:5000
      Now listening on: https://localhost:5001
```

#### **1.2 Test Data Summary Endpoint**

**Prerequisites:**
- You must be logged in as an **Owner** user
- Your cafe must have historical data (orders, expenses, waste)

**Test:**
```bash
# Using browser or Postman
GET https://localhost:5001/api/branchhealthforecasts/data-summary
```

**Expected Response:**
```json
{
  "cafeId": 1,
  "startDate": "2025-05-13T00:00:00",
  "endDate": "2026-05-13T00:00:00",
  "totalDaysAnalyzed": 365,
  "branches": [
    {
      "branchId": 1,
      "branchName": "Main Branch",
      "daysWithData": 120,
      "totalRevenue": 3600000,
      "totalOrders": 20000,
      "avgOrderValue": 180.00,
      "totalExpenses": 2000000,
      "totalWaste": 50000,
      "netProfit": 1550000,
      "avgDailyProfit": 12916.67
    }
  ]
}
```

**What to Check:**
- ✅ Response status: 200 OK
- ✅ `cafeId` matches your logged-in user's cafe
- ✅ `branches` array contains your active branches
- ✅ `daysWithData` > 0 for each branch
- ✅ Financial metrics are reasonable

**Troubleshooting:**
- ❌ 401 Unauthorized → You're not logged in
- ❌ 403 Forbidden → You're not an Owner
- ❌ 400 Bad Request "User must be associated with a cafe" → Your user doesn't have a CafeId
- ❌ Empty branches array → No active branches in database
- ❌ `daysWithData: 0` → No orders recorded for that branch

#### **1.3 Test Extract Training Data Endpoint**

**Test:**
```bash
GET https://localhost:5001/api/branchhealthforecasts/extract-training-data
```

**Expected Response:**
- File download: `training_data_cafe_X_YYYYMMDD.csv`
- Content-Type: `text/csv`

**CSV Format:**
```csv
date,branch_id,gross_revenue,transaction_count,avg_order_value,operational_expenses,waste_cost,net_operational_profit
2025-05-13,Main Branch,32000.00,180,177.78,18000.00,650.00,13350.00
2025-05-14,Main Branch,28500.00,165,172.73,17500.00,580.00,10420.00
...
```

**What to Check:**
- ✅ CSV downloads successfully
- ✅ Header row is correct
- ✅ Data rows contain your branch names
- ✅ Dates are in YYYY-MM-DD format
- ✅ Numbers are formatted with 2 decimal places
- ✅ At least 90 rows (90 days minimum for ML)

**Troubleshooting:**
- ❌ Empty CSV (only header) → No orders in date range
- ❌ Missing branches → Some branches have no orders
- ❌ All zeros → Data extraction query issue

#### **1.4 Test Import Predictions Endpoint**

**Prerequisites:**
- CSV files must exist in `AIPrediction/` folder:
  - `branch_health_forecast_30day.csv`
  - `executive_summary.csv`

**Test:**
```bash
POST https://localhost:5001/api/branchhealthforecasts/import
```

**Expected Response:**
```json
{
  "message": "Import successful",
  "forecastsImported": 120,
  "summariesImported": 4
}
```

**What to Check:**
- ✅ Response status: 200 OK
- ✅ `forecastsImported` > 0
- ✅ `summariesImported` > 0

**Troubleshooting:**
- ❌ 400 Bad Request → CSV files not found or invalid format
- ❌ "Branch not found" → Branch names in CSV don't match database
- ❌ 0 imported → CSV files are empty or malformed

#### **1.5 Test Get Forecasts Endpoint**

**Test:**
```bash
GET https://localhost:5001/api/branchhealthforecasts
```

**Expected Response:**
```json
[
  {
    "forecastId": 1,
    "branchId": 1,
    "branchName": "Main Branch",
    "forecastDate": "2026-05-14T00:00:00",
    "predictedProfit": 13500.50,
    "healthStatus": "Healthy",
    "generatedAt": "2026-05-13T10:30:00"
  },
  ...
]
```

**What to Check:**
- ✅ Array of forecast objects
- ✅ Only your cafe's branches are returned
- ✅ Dates are in the future (30-day forecast)
- ✅ Health status is one of: "Healthy", "Almost Unhealthy", "Unhealthy"

---

### **Phase 2: Frontend Testing**

#### **2.1 Start the Frontend**

```bash
cd c:\Users\jan\source\repos\IT15\IT15\frontend
npm run dev
```

**Expected Output:**
```
VITE v5.x.x  ready in xxx ms

➜  Local:   http://localhost:5173/
➜  Network: use --host to expose
```

#### **2.2 Navigate to AI Prediction Page**

1. Open browser: `http://localhost:5173`
2. Login as **Owner** user
3. Navigate to: **Analytics → AI Prediction**

**Expected UI:**
- Page title: "AI Sales Prediction & Branch Health"
- Subtitle: "30-day profit forecast and health monitoring powered by XGBoost ML"
- Three action buttons:
  - 🗄️ View Data Summary
  - 📥 Extract Training Data
  - ✨ Import ML Predictions

#### **2.3 Test "View Data Summary" Button**

**Steps:**
1. Click **"View Data Summary"** button
2. Wait for data to load

**Expected Result:**
- Data Summary panel appears
- Shows:
  - Analysis period (start/end dates)
  - Total days analyzed
  - Active branches count
  - Total net profit
  - Table with branch-level metrics:
    - Branch name
    - Days with data
    - Total revenue
    - Total orders
    - Avg order value
    - Total expenses
    - Total waste
    - Net profit
    - Avg daily profit
  - Blue info box with "Next Steps" instructions

**What to Check:**
- ✅ Panel renders without errors
- ✅ Dates are correct (default: last 12 months)
- ✅ Branch data is accurate
- ✅ Numbers are formatted with commas and currency symbols
- ✅ "Next Steps" instructions are clear

**Troubleshooting:**
- ❌ Button does nothing → Check browser console for errors
- ❌ "Failed to load data summary" toast → Backend API error
- ❌ Empty table → No data in database

#### **2.4 Test "Extract Training Data" Button**

**Steps:**
1. Click **"Extract Training Data"** button
2. Wait for download

**Expected Result:**
- CSV file downloads: `training_data_YYYY-MM-DD.csv`
- Toast notification: "Training data downloaded successfully"

**What to Check:**
- ✅ File downloads to your Downloads folder
- ✅ File opens in Excel/CSV viewer
- ✅ Contains header row and data rows
- ✅ Branch names match your branches
- ✅ Dates are sequential

**Troubleshooting:**
- ❌ No download → Check browser console and network tab
- ❌ "Failed to extract training data" toast → Backend API error
- ❌ Empty file → No data in date range

#### **2.5 Test "Import ML Predictions" Button**

**Prerequisites:**
- Sample CSV files exist in `AIPrediction/` folder

**Steps:**
1. Click **"Import ML Predictions"** button
2. Wait for import to complete

**Expected Result:**
- Toast notification: "Imported X forecasts and Y summaries"
- Page refreshes with new data:
  - KPI cards update
  - 30-day forecast chart appears
  - Executive summary table populates
  - Branch health cards appear

**What to Check:**
- ✅ Toast shows success message
- ✅ KPI cards show non-zero values
- ✅ Chart renders with colored lines per branch
- ✅ Table shows branch health metrics
- ✅ Health status badges are colored correctly:
  - ✅ Green = Healthy
  - ⚠️ Yellow = Almost Unhealthy
  - 🚨 Red = Unhealthy

**Troubleshooting:**
- ❌ "Failed to import ML data" toast → CSV files missing or invalid
- ❌ Chart doesn't render → No forecast data imported
- ❌ Table is empty → No summary data imported

#### **2.6 Test Chart Interactions**

**Steps:**
1. Hover over chart lines
2. Check legend
3. Verify colors

**Expected Result:**
- Tooltip shows:
  - Date
  - Branch name
  - Predicted profit (₱X.XX)
- Legend shows all branch names
- Each branch has a unique color
- Lines are smooth and connected

**What to Check:**
- ✅ Tooltip appears on hover
- ✅ Values are formatted as currency
- ✅ All branches are visible
- ✅ Colors are distinct

#### **2.7 Test Executive Summary Table**

**Expected Columns:**
- Branch
- Baseline Profit
- Avg Forecast
- ✅ Healthy (count)
- ⚠️ At Risk (count)
- 🚨 Critical (count)
- Overall Status (badge)
- Trend (icon + text)
- Alert (badge or "—")

**What to Check:**
- ✅ All columns render
- ✅ Numbers are formatted with commas
- ✅ Status badges are colored correctly
- ✅ Trend icons match status:
  - 📈 Improving = green
  - 📉 Declining = red
  - ➡️ Stable = gray
- ✅ Alert badge shows "ACTION NEEDED" for at-risk branches

#### **2.8 Test Branch Health Cards**

**Expected Layout:**
- Grid of cards (1 per branch)
- Each card shows:
  - Branch name
  - Generation date
  - Health icon (✅/⚠️/🚨)
  - Baseline profit
  - Forecast avg profit
  - Variance percentage (green/red)
  - Overall status badge
  - Trend indicator
  - Alert message (if applicable)

**What to Check:**
- ✅ Cards render in grid layout
- ✅ Icons match health status
- ✅ Variance is calculated correctly
- ✅ Colors indicate positive/negative variance
- ✅ Alert message appears for unhealthy branches

---

### **Phase 3: End-to-End Workflow Testing**

#### **3.1 Complete Owner Workflow**

**Scenario:** Owner wants to generate predictions for their cafe

**Steps:**

1. **View Current Data**
   - Login as Owner
   - Navigate to Analytics → AI Prediction
   - Click "View Data Summary"
   - Verify you have sufficient data (90+ days)

2. **Extract Training Data**
   - Click "Extract Training Data"
   - Save CSV to `AIPrediction/` folder
   - Open CSV and verify data looks correct

3. **Run ML Model** (Manual step - Python)
   - Open `AIPrediction/cafe_branch_health_forecaster.ipynb`
   - Update data path to your extracted CSV
   - Run all cells
   - Verify outputs:
     - `branch_health_forecast_30day.csv`
     - `executive_summary.csv`

4. **Import Predictions**
   - Go back to Analytics → AI Prediction
   - Click "Import ML Predictions"
   - Wait for success toast

5. **Review Predictions**
   - Check KPI cards for overview
   - Review 30-day forecast chart
   - Examine executive summary table
   - Identify branches needing attention
   - Review branch health cards

6. **Take Action**
   - For "Unhealthy" branches:
     - Investigate causes (high expenses, low revenue, high waste)
     - Plan corrective actions
   - For "Almost Unhealthy" branches:
     - Monitor closely
     - Implement preventive measures
   - For "Healthy" branches:
     - Maintain current operations
     - Identify best practices to replicate

**Success Criteria:**
- ✅ All steps complete without errors
- ✅ Predictions are specific to owner's branches
- ✅ Data is accurate and actionable
- ✅ UI is responsive and intuitive

---

### **Phase 4: Edge Case Testing**

#### **4.1 No Historical Data**

**Scenario:** New cafe with no orders yet

**Expected Behavior:**
- "View Data Summary" shows empty branches array
- "Extract Training Data" returns CSV with only header
- Message: "No data available. Continue operating and come back when you have 90+ days"

#### **4.2 Insufficient Data**

**Scenario:** Cafe with only 30 days of data

**Expected Behavior:**
- "View Data Summary" shows limited data
- "Extract Training Data" works but CSV has < 90 rows
- Warning: "Minimum 90 days recommended for accurate predictions"

#### **4.3 Missing CSV Files**

**Scenario:** Import predictions without CSV files

**Expected Behavior:**
- "Import ML Predictions" returns 400 Bad Request
- Toast: "Failed to import ML data"
- Error message: "CSV files not found"

#### **4.4 Branch Name Mismatch**

**Scenario:** CSV has branch names that don't exist in database

**Expected Behavior:**
- Import fails with error: "Branch not found: {branch_name}"
- Suggestion: "Ensure branch names match exactly"

#### **4.5 Multiple Cafes**

**Scenario:** Two owners logged in simultaneously

**Expected Behavior:**
- Each owner sees only THEIR data
- Cafe A's predictions don't appear for Cafe B
- Data extraction is filtered by CafeId

#### **4.6 Role-Based Access**

**Test each role:**

| Role | View Summary | Extract Data | Import Predictions | View Predictions |
|------|--------------|--------------|-------------------|------------------|
| SuperAdmin | ✅ | ✅ | ✅ | ✅ |
| Owner | ✅ | ✅ | ✅ | ✅ |
| Manager | ❌ | ❌ | ❌ | ✅ |
| Accountant | ❌ | ❌ | ❌ | ✅ |
| Cashier | ❌ | ❌ | ❌ | ❌ |

---

## **Performance Testing**

### **5.1 Large Dataset**

**Scenario:** Cafe with 2+ years of data, 10+ branches

**What to Check:**
- Data summary loads in < 5 seconds
- CSV extraction completes in < 10 seconds
- Chart renders smoothly with multiple lines
- Table pagination works (if implemented)

### **5.2 Concurrent Users**

**Scenario:** Multiple owners extracting data simultaneously

**What to Check:**
- No database locks
- Each user gets their own data
- No cross-contamination

---

## **Security Testing**

### **6.1 Authorization**

**Test:**
- Try accessing endpoints without login → 401 Unauthorized
- Try accessing as Cashier → 403 Forbidden
- Try accessing another cafe's data → 403 Forbidden

### **6.2 SQL Injection**

**Test:**
- Try malicious date parameters: `?startDate='; DROP TABLE Orders; --`
- Expected: Parameterized queries prevent injection

### **6.3 CSV Injection**

**Test:**
- Check CSV output for formula injection (=, +, -, @)
- Expected: Values are properly escaped

---

## **Browser Compatibility**

Test in:
- ✅ Chrome (latest)
- ✅ Firefox (latest)
- ✅ Edge (latest)
- ✅ Safari (latest)

**What to Check:**
- Chart renders correctly
- CSV downloads work
- Buttons are clickable
- Layout is responsive

---

## **Mobile Responsiveness**

Test on:
- 📱 Mobile (320px - 480px)
- 📱 Tablet (768px - 1024px)
- 🖥️ Desktop (1280px+)

**What to Check:**
- Cards stack vertically on mobile
- Table scrolls horizontally
- Buttons are touch-friendly
- Chart is readable

---

## **Accessibility Testing**

### **7.1 Keyboard Navigation**

**Test:**
- Tab through all buttons
- Press Enter to activate
- Expected: All interactive elements are accessible

### **7.2 Screen Reader**

**Test:**
- Use NVDA/JAWS to read page
- Expected: All content is announced correctly

### **7.3 Color Contrast**

**Test:**
- Check badge colors meet WCAG AA standards
- Expected: Green, yellow, red badges are readable

---

## **Error Handling**

### **8.1 Network Errors**

**Test:**
- Stop backend server
- Click buttons
- Expected: Toast shows "Failed to connect" message

### **8.2 Invalid Data**

**Test:**
- Corrupt CSV files
- Try to import
- Expected: Graceful error message, no crash

### **8.3 Database Errors**

**Test:**
- Stop database
- Try to extract data
- Expected: Error logged, user sees friendly message

---

## **Logging & Monitoring**

### **9.1 Backend Logs**

**Check logs for:**
- ✅ "Extracting training data for CafeID X"
- ✅ "Extracted Y rows of training data"
- ✅ "Training data saved to {path}"
- ✅ "Import successful: X forecasts, Y summaries"
- ❌ Error logs with stack traces

### **9.2 Frontend Console**

**Check for:**
- ✅ No console errors
- ✅ No console warnings
- ✅ API calls logged (in dev mode)

---

## **Deployment Checklist**

Before deploying to production:

- [ ] All tests pass
- [ ] No console errors
- [ ] Backend compiles without errors
- [ ] Frontend builds successfully
- [ ] Database migrations applied
- [ ] CSV files are in correct location
- [ ] Environment variables set
- [ ] CORS configured correctly
- [ ] HTTPS enabled
- [ ] Authentication working
- [ ] Authorization rules enforced
- [ ] Logging configured
- [ ] Error handling tested
- [ ] Performance acceptable
- [ ] Documentation complete

---

## **Known Issues & Limitations**

### **Current Limitations**

1. **Manual ML Training**
   - Python model must be run manually
   - No automated scheduling yet
   - Future: Implement background job

2. **CSV-Based Import**
   - Predictions imported via CSV files
   - No direct Python → Database integration yet
   - Future: REST API between Python and C#

3. **No Historical Comparison**
   - Can't compare current predictions with previous ones
   - Future: Add version tracking

4. **No Real-Time Updates**
   - Predictions are static after import
   - Future: Add real-time recalculation

5. **Limited Date Range Selection**
   - Default: last 12 months
   - Can specify custom range via query params
   - Future: Add date picker in UI

### **Future Enhancements**

- [ ] Automated nightly ML training
- [ ] Real-time prediction updates
- [ ] Historical prediction comparison
- [ ] What-if scenario analysis
- [ ] Recommendation engine
- [ ] Email alerts for unhealthy branches
- [ ] Mobile app integration
- [ ] Export to PDF/Excel
- [ ] Custom date range picker in UI
- [ ] Prediction confidence intervals
- [ ] Feature importance visualization
- [ ] Model performance metrics dashboard

---

## **Support & Troubleshooting**

### **Common Issues**

**Issue:** "No data available"
- **Solution:** Ensure your cafe has at least 90 days of historical data

**Issue:** "Branch not found"
- **Solution:** Verify branch names in CSV match database exactly

**Issue:** "Import failed"
- **Solution:** Check CSV files exist in `AIPrediction/` folder

**Issue:** Chart doesn't render
- **Solution:** Clear browser cache, refresh page

**Issue:** Slow performance
- **Solution:** Reduce date range, optimize database queries

### **Getting Help**

1. Check documentation: `zMDfiles/ML_OWNER_WORKFLOW.md`
2. Review logs: Backend console and browser console
3. Verify data: Use "View Data Summary" to check data quality
4. Test API directly: Use Postman/curl to isolate issues
5. Contact support: Provide error messages and logs

---

## **Success Metrics**

After testing, you should be able to:

- ✅ Extract YOUR cafe's training data
- ✅ Generate predictions specific to YOUR branches
- ✅ Import and view personalized forecasts
- ✅ Identify branches needing attention
- ✅ Make data-driven decisions
- ✅ Track branch health over time
- ✅ Improve profitability based on insights

---

**Ready to test? Start with Phase 1: Backend API Testing!** 🚀
