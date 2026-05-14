# 🎯 ML Prediction Workflow - Using YOUR Cafe's Data

## **Overview**

The ML prediction system now uses **YOUR actual cafe's operational data** to generate personalized forecasts for YOUR branches.

---

## **Complete Workflow**

```
┌─────────────────────────────────────────────────────────────────┐
│  STEP 1: Your Cafe's Database                                   │
│  - Orders, Expenses, Waste data                                 │
│  - Historical performance (last 12 months)                      │
└────────────────┬────────────────────────────────────────────────┘
                 │
                 ▼
┌─────────────────────────────────────────────────────────────────┐
│  STEP 2: Extract Training Data (Automated)                      │
│  - Click "Extract Training Data" button                         │
│  - System generates CSV with YOUR data                          │
│  - Downloads: training_data_cafe_X_YYYYMMDD.csv                 │
└────────────────┬────────────────────────────────────────────────┘
                 │
                 ▼
┌─────────────────────────────────────────────────────────────────┐
│  STEP 3: Run Python ML Model                                    │
│  - Open Jupyter notebook                                        │
│  - Load YOUR training data CSV                                  │
│  - Train XGBoost model on YOUR data                             │
│  - Generate 30-day forecasts for YOUR branches                  │
│  - Export: branch_health_forecast_30day.csv                     │
│  - Export: executive_summary.csv                                │
└────────────────┬────────────────────────────────────────────────┘
                 │
                 ▼
┌─────────────────────────────────────────────────────────────────┐
│  STEP 4: Import Predictions (Automated)                         │
│  - Click "Import ML Predictions" button                         │
│  - System loads YOUR forecasts into database                    │
│  - View YOUR personalized predictions                           │
└─────────────────────────────────────────────────────────────────┘
```

---

## **Step-by-Step Guide**

### **Step 1: View Your Data Summary**

1. Navigate to **Analytics → AI Prediction**
2. Click **"View Data Summary"** button
3. Review your cafe's historical data:
   - Analysis period (default: last 12 months)
   - Days with data per branch
   - Total revenue, orders, expenses
   - Waste costs
   - Net profit per branch

**What to check:**
- ✅ Do you have at least 90 days of data? (Minimum for ML)
- ✅ Are all your branches showing data?
- ✅ Is the data recent? (Last 30 days should have entries)

---

### **Step 2: Extract Your Training Data**

1. Click **"Extract Training Data"** button
2. CSV file downloads automatically: `training_data_cafe_X_YYYYMMDD.csv`
3. Save it to your `AIPrediction/` folder

**CSV Format:**
```csv
date,branch_id,gross_revenue,transaction_count,avg_order_value,operational_expenses,waste_cost,net_operational_profit
2025-01-01,Main Branch,32000.00,180,177.78,18000.00,650.00,13350.00
2025-01-02,Main Branch,28500.00,165,172.73,17500.00,580.00,10420.00
...
```

**What this contains:**
- Daily operational metrics for each of YOUR branches
- Last 12 months of data (or custom date range)
- All the features needed for ML training

---

### **Step 3: Run the ML Model**

#### **Option A: Using Jupyter Notebook (Recommended)**

1. Open `AIPrediction/cafe_branch_health_forecaster.ipynb`
2. Update the data path to YOUR extracted CSV:
   ```python
   # Change this line:
   df = pd.read_csv('training_data_cafe_X_YYYYMMDD.csv')
   ```
3. Run all cells
4. Model will:
   - Train on YOUR data
   - Learn YOUR patterns
   - Generate forecasts for YOUR branches
   - Export predictions to CSV

#### **Option B: Using Python Script**

```bash
cd AIPrediction
python train_and_forecast.py --input training_data_cafe_X_YYYYMMDD.csv
```

**Output Files:**
- `branch_health_forecast_30day.csv` - Daily predictions for 30 days
- `executive_summary.csv` - Aggregated health metrics

---

### **Step 4: Import Your Predictions**

1. Go back to **Analytics → AI Prediction**
2. Click **"Import ML Predictions"** button
3. System imports YOUR forecasts
4. View YOUR personalized predictions!

---

## **What Makes This YOUR Data?**

### **Data Extraction is Cafe-Specific**

The system automatically filters by YOUR CafeID:

```sql
-- Only YOUR branches
WHERE b.CafeId = {YOUR_CAFE_ID}

-- Only YOUR orders
WHERE o.BranchId IN (SELECT BranchId FROM Branch WHERE CafeId = {YOUR_CAFE_ID})

-- Only YOUR expenses
WHERE e.BranchId IN (SELECT BranchId FROM Branch WHERE CafeId = {YOUR_CAFE_ID})

-- Only YOUR waste
WHERE so.BranchId IN (SELECT BranchId FROM Branch WHERE CafeId = {YOUR_CAFE_ID})
```

### **Predictions are Branch-Specific**

Each forecast is for YOUR specific branches:
- Branch A → Predictions based on Branch A's historical performance
- Branch B → Predictions based on Branch B's historical performance
- etc.

---

## **API Endpoints**

### **1. View Data Summary**
```
GET /api/branchhealthforecasts/data-summary?startDate=2025-01-01&endDate=2025-12-31
```

**Response:**
```json
{
  "cafeId": 1,
  "startDate": "2025-01-01",
  "endDate": "2025-12-31",
  "totalDaysAnalyzed": 365,
  "branches": [
    {
      "branchId": 1,
      "branchName": "Main Branch",
      "daysWithData": 320,
      "totalRevenue": 9600000,
      "totalOrders": 54000,
      "avgOrderValue": 177.78,
      "totalExpenses": 5400000,
      "totalWaste": 195000,
      "netProfit": 4005000,
      "avgDailyProfit": 12515.63
    }
  ]
}
```

### **2. Extract Training Data**
```
GET /api/branchhealthforecasts/extract-training-data?startDate=2025-01-01&endDate=2025-12-31
```

**Response:** CSV file download

### **3. Import Predictions**
```
POST /api/branchhealthforecasts/import
```

**Response:**
```json
{
  "message": "Import successful",
  "forecastsImported": 120,
  "summariesImported": 4
}
```

---

## **Data Requirements**

### **Minimum Requirements**
- ✅ At least **90 days** of historical data
- ✅ At least **1 active branch**
- ✅ At least **100 orders** total
- ✅ Recent data (within last 30 days)

### **Recommended for Best Results**
- ✅ **12 months** of historical data
- ✅ **Multiple branches** for comparison
- ✅ **Consistent daily operations** (no long gaps)
- ✅ **Complete expense tracking**
- ✅ **Waste/spoilage records**

---

## **Troubleshooting**

### **"No data available"**
- **Cause:** Your cafe doesn't have enough historical data
- **Solution:** Continue operating and collecting data. Come back when you have 90+ days

### **"Insufficient data for branch X"**
- **Cause:** Specific branch has gaps in data
- **Solution:** Ensure daily orders, expenses, and waste are being recorded

### **"Model predictions seem off"**
- **Cause:** Data quality issues or unusual patterns
- **Solution:** 
  1. Check data summary for anomalies
  2. Verify expense and waste tracking is accurate
  3. Retrain model with cleaned data

### **"Import failed - branch not found"**
- **Cause:** Branch names in CSV don't match database
- **Solution:** Ensure branch names are consistent

---

## **Best Practices**

### **1. Regular Data Collection**
- Record orders daily
- Track expenses daily
- Log waste/spoilage immediately
- Keep data consistent

### **2. Monthly Retraining**
- Extract new data monthly
- Retrain model with latest patterns
- Import fresh predictions
- Compare with previous forecasts

### **3. Act on Insights**
- Review branch health weekly
- Address "Unhealthy" branches immediately
- Investigate "Almost Unhealthy" trends
- Celebrate "Healthy" performance

### **4. Data Quality**
- Audit data regularly
- Fix missing entries
- Correct obvious errors
- Maintain consistent categories

---

## **Privacy & Security**

✅ **Your data stays YOUR data:**
- Only YOU can extract YOUR cafe's data
- Only YOUR CafeID is used in queries
- Other cafes cannot see YOUR data
- Predictions are stored per-cafe

✅ **Role-based access:**
- Only **Owner** and **SuperAdmin** can extract data
- Only **Owner** and **SuperAdmin** can import predictions
- All roles with analytics access can VIEW predictions

---

## **Next Steps**

1. ✅ Click "View Data Summary" to check your data
2. ✅ Click "Extract Training Data" to download CSV
3. ✅ Run Python ML model with YOUR data
4. ✅ Click "Import ML Predictions" to load forecasts
5. ✅ Review YOUR personalized predictions
6. ✅ Take action on branch health insights

---

**Your data. Your predictions. Your success.** 🚀
