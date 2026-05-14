# 🚀 Quick Start Guide - Branch Health Forecaster

## **Get Started in 3 Steps**

### **Step 1: Run the Application**

```bash
# Terminal 1: Start Backend
cd IT15
dotnet run

# Terminal 2: Start Frontend
cd frontend
npm run dev
```

### **Step 2: Import ML Data**

1. Open browser: `http://localhost:5173`
2. Login as **Owner** or **SuperAdmin**
3. Navigate to **Analytics → AI Prediction**
4. Click **"Import ML Data"** button
5. Wait for success notification ✅

### **Step 3: View Predictions**

You'll see:
- 📊 **30-Day Forecast Chart** - Multi-branch profit predictions
- 📋 **Executive Summary Table** - Health metrics for all branches
- 🏥 **Branch Health Cards** - Individual branch status
- 📈 **KPI Dashboard** - Key metrics at a glance

---

## **What You'll See**

### **Health Status Indicators**

- ✅ **Healthy** - Profit ≥ 110% of baseline
- ⚠️ **Almost Unhealthy** - Profit between 70-110% of baseline
- 🚨 **Unhealthy** - Profit < 70% of baseline

### **Trend Indicators**

- 📈 **Improving** - Profit trending upward
- 📉 **Declining** - Profit trending downward
- ➡️ **Stable** - Profit relatively flat

### **Alerts**

- 🚨 **ACTION NEEDED** - Branch requires immediate attention

---

## **Sample Output**

Based on current ML data:

| Branch | Status | Healthy Days | At Risk | Critical | Alert |
|--------|--------|--------------|---------|----------|-------|
| B01 | ⚠️ Almost Unhealthy | 0 | 16 | 14 | 🚨 YES |
| B02 | 🚨 Unhealthy | 0 | 8 | 22 | 🚨 YES |
| B03 | 🚨 Unhealthy | 0 | 5 | 25 | 🚨 YES |
| B04 | 🚨 Unhealthy | 0 | 0 | 30 | 🚨 YES |

**All branches need attention!**

---

## **Troubleshooting**

### **Import Button Not Working?**

1. Check backend is running: `https://localhost:7012`
2. Check CSV files exist in `AIPrediction/` folder
3. Check browser console for errors
4. Verify you're logged in as Owner or SuperAdmin

### **No Data Showing?**

1. Click "Import ML Data" button first
2. Refresh the page
3. Check browser console for API errors
4. Verify database migration ran: `dotnet ef database update`

### **Branch Names Don't Match?**

The CSV uses branch IDs like "B01", "B02", etc.  
These are mapped to your actual branch names in the database.

If mapping fails:
1. Check your Branch table has branches named "B01", "B02", "B03", "B04"
2. Or update the CSV to match your actual branch names

---

## **API Testing**

Use the provided HTTP file:

```bash
# Open in VS Code with REST Client extension
Scripts/test_ml_import.http
```

Or use curl:

```bash
# Import data
curl -X POST https://localhost:7012/api/branchhealthforecasts/import \
  -H "Content-Type: application/json" \
  --cookie "your-auth-cookie"

# Get forecasts
curl https://localhost:7012/api/branchhealthforecasts \
  --cookie "your-auth-cookie"

# Get summaries
curl https://localhost:7012/api/branchhealthsummaries \
  --cookie "your-auth-cookie"
```

---

## **Next Steps**

1. ✅ Import ML data
2. ✅ Review branch health status
3. ✅ Identify branches needing attention
4. ✅ Take action on critical branches
5. 📅 Schedule weekly forecast reviews
6. 🔄 Retrain model monthly with new data

---

## **Need Help?**

- 📖 Read full documentation: `AIPrediction/README.md`
- 📊 Check implementation summary: `zMDfiles/ML_IMPLEMENTATION_SUMMARY.md`
- 🔍 Review ML feature analysis: `zMDfiles/ML_FEATURE_ANALYSIS.md`
- 🐛 Check logs in browser console and backend terminal

---

**Ready to predict the future? Let's go!** 🚀
