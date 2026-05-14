# Sales Forecasting Module - ML.NET Linear Regression

## Overview

This module provides AI-powered sales forecasting using ML.NET's Linear Regression algorithm. It analyzes historical sales data and predicts future sales trends for the next 30 periods (days or months).

## Features

- **Automatic Data Aggregation**: Loads historical sales from `SalesSummary` or `Orders` tables
- **Flexible Time Periods**: Supports both daily and monthly aggregation
- **Linear Regression Model**: Uses ML.NET's SDCA (Stochastic Dual Coordinate Ascent) trainer
- **Model Quality Metrics**: Returns R² score to indicate prediction accuracy
- **Multi-tenant Support**: Filters data by cafe and branch
- **Role-based Access**: Available to SuperAdmin, Owner, and Accountant roles

## Architecture

### Backend Components

1. **SalesForecastService** (`Services/SalesForecastService.cs`)
   - Core ML.NET forecasting logic
   - Data loading and aggregation
   - Model training and prediction generation

2. **AIPredictionsController** (`Controllers/Api/AIPredictionsController.cs`)
   - REST API endpoint: `GET /api/aipredictions/forecast`
   - Query parameters:
     - `branchId` (optional): Filter by specific branch
     - `periods` (default: 30): Number of periods to forecast
     - `aggregation` (default: "Daily"): "Daily" or "Monthly"

3. **DTOs** (`DTOs/AnalyticsDtos.cs`)
   - `ForecastResultDto`: Individual forecast data point
   - `SalesForecastResponseDto`: Complete forecast response with metadata

### Frontend Components

1. **SalesForecastChart** (`frontend/src/components/sales-forecast-chart.tsx`)
   - React component with Recharts visualization
   - Interactive period selection (7, 14, 30, 60, 90 days)
   - Toggle between daily and monthly aggregation
   - Displays model quality metrics and statistics

2. **Analytics Predictions Page** (`frontend/src/routes/analytics.predictions.tsx`)
   - Integrated sales forecast chart
   - Combined with existing branch health forecasts

## API Usage

### Request

```http
GET /api/aipredictions/forecast?branchId=1&periods=30&aggregation=Daily
Headers:
  X-User-Id: {userId}
```

### Response

```json
{
  "forecasts": [
    {
      "periodIndex": 0,
      "date": "2026-05-15T00:00:00",
      "predictedSales": 15234.50
    },
    ...
  ],
  "aggregationPeriod": "Daily",
  "trainingDataStart": "2026-02-01T00:00:00",
  "trainingDataEnd": "2026-05-14T00:00:00",
  "trainingDataPoints": 103,
  "modelQuality": 0.85,
  "generatedAt": "2026-05-14T10:30:00Z"
}
```

## How It Works

### 1. Data Loading
- Queries `SalesSummary` table for pre-aggregated daily sales
- Falls back to `Orders` table if no summary data exists
- Aggregates by day or month based on the `aggregation` parameter
- Filters by `cafeId` and/or `branchId` based on user permissions

### 2. Feature Engineering
- Converts each time period into a numeric `TimeIndex` (0, 1, 2, ...)
- Uses `TimeIndex` as the single feature for prediction
- Sales amount becomes the label (target variable)

### 3. Model Training
- Creates ML.NET pipeline with feature concatenation
- Trains SDCA Linear Regression model
- Evaluates model quality using R² metric
- R² closer to 1.0 indicates better predictions

### 4. Prediction Generation
- Extends the `TimeIndex` sequence into the future
- Generates predictions for the next N periods
- Calculates future dates based on aggregation period
- Ensures non-negative predictions (sales can't be negative)

## Model Quality (R² Score)

The R² (R-squared) score indicates how well the model fits the data:

- **0.9 - 1.0**: Excellent fit - predictions are highly reliable
- **0.7 - 0.9**: Good fit - predictions are generally accurate
- **0.5 - 0.7**: Moderate fit - predictions show general trends
- **< 0.5**: Poor fit - more data or different model may be needed

## Requirements

- **Minimum Data**: At least 2 historical data points
- **Recommended Data**: 30+ days for daily forecasts, 12+ months for monthly forecasts
- **ML.NET Package**: Already included in `IT15.csproj` (version 3.0.1)

## Usage Example

### From Frontend

```typescript
import { SalesForecastChart } from "@/components/sales-forecast-chart";

// In your component
<SalesForecastChart 
  branchId={1} 
  periods={30} 
  aggregation="Daily" 
/>
```

### From Backend

```csharp
// Inject the service
private readonly SalesForecastService _forecastService;

// Generate forecast
var forecast = await _forecastService.GenerateForecastAsync(
    cafeId: 1,
    branchId: 2,
    periodsToForecast: 30,
    aggregationPeriod: "Daily"
);
```

## Limitations

- Linear regression assumes a linear trend in sales data
- Does not account for seasonality, holidays, or external factors
- Best suited for short to medium-term forecasts (30-90 days)
- Requires consistent historical data for accurate predictions

## Future Enhancements

Potential improvements for more advanced forecasting:

1. **Time Series Models**: Implement ARIMA, Prophet, or LSTM for better seasonality handling
2. **Feature Engineering**: Add day of week, month, holidays, weather data
3. **Ensemble Methods**: Combine multiple models for improved accuracy
4. **Anomaly Detection**: Identify and handle outliers in historical data
5. **Confidence Intervals**: Provide prediction ranges instead of point estimates
6. **Model Persistence**: Save trained models to avoid retraining on every request

## Troubleshooting

### "Insufficient historical data for forecasting"
- Ensure you have at least 2 data points in the database
- Check that `SalesSummary` or `Orders` tables contain data for the selected cafe/branch

### Low R² Score (< 0.5)
- Sales data may not follow a linear trend
- Consider using a different aggregation period (daily vs monthly)
- More historical data may improve model quality
- Non-linear models may be more appropriate

### Predictions are negative
- The service automatically clamps predictions to 0 or higher
- This may indicate the model is extrapolating beyond reasonable bounds
- Consider limiting the forecast period or using more training data

## License

This module is part of the Brewlytics cafe management system.
