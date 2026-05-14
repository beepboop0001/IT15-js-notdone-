using IT15.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.ML;
using Microsoft.ML.Data;

namespace IT15.Services
{
    /// <summary>
    /// Input data for training the sales forecasting model
    /// </summary>
    public class SalesData
    {
        [LoadColumn(0)]
        public float TimeIndex { get; set; }

        [LoadColumn(1)]
        public float Sales { get; set; }
    }

    /// <summary>
    /// Output prediction from the model
    /// </summary>
    public class SalesPrediction
    {
        [ColumnName("Score")]
        public float PredictedSales { get; set; }
    }

    /// <summary>
    /// Forecast result for a single period
    /// </summary>
    public class ForecastResult
    {
        public int PeriodIndex { get; set; }
        public DateTime Date { get; set; }
        public decimal PredictedSales { get; set; }
    }

    /// <summary>
    /// Complete forecast response with metadata
    /// </summary>
    public class SalesForecastResponse
    {
        public List<(DateTime Date, decimal Sales)> HistoricalData { get; set; } = new();
        public List<ForecastResult> Forecasts { get; set; } = new();
        public string AggregationPeriod { get; set; } = "Daily";
        public DateTime TrainingDataStart { get; set; }
        public DateTime TrainingDataEnd { get; set; }
        public int TrainingDataPoints { get; set; }
        public double ModelQuality { get; set; }
        public DateTime GeneratedAt { get; set; }
    }

    public class SalesForecastService
    {
        private readonly CafeDbContext _db;
        private readonly MLContext _mlContext;

        public SalesForecastService(CafeDbContext db)
        {
            _db = db;
            _mlContext = new MLContext(seed: 0);
        }

        /// <summary>
        /// Generate sales forecast for the next N periods
        /// </summary>
        /// <param name="cafeId">Cafe ID to filter data (null for all)</param>
        /// <param name="branchId">Branch ID to filter data (null for all branches in cafe)</param>
        /// <param name="periodsToForecast">Number of periods to forecast (default 30)</param>
        /// <param name="aggregationPeriod">Period type: "Daily" or "Monthly" (default "Daily")</param>
        public async Task<SalesForecastResponse> GenerateForecastAsync(
            int? cafeId = null,
            int? branchId = null,
            int periodsToForecast = 30,
            string aggregationPeriod = "Daily")
        {
            // Step 1: Load and aggregate historical sales data
            var historicalData = await LoadHistoricalSalesDataAsync(cafeId, branchId, aggregationPeriod);

            if (historicalData.Count < 2)
            {
                throw new InvalidOperationException("Insufficient historical data for forecasting. At least 2 data points are required.");
            }

            // Step 2: Convert to ML.NET format with TimeIndex
            var trainingData = ConvertToTrainingData(historicalData);

            // Step 3: Train the linear regression model
            var model = TrainModel(trainingData, out double rSquared);

            // Step 4: Generate predictions for the next N periods
            var forecasts = GeneratePredictions(model, trainingData.Count, periodsToForecast, historicalData, aggregationPeriod);

            // Step 5: Return forecast response
            return new SalesForecastResponse
            {
                HistoricalData = historicalData,
                Forecasts = forecasts,
                AggregationPeriod = aggregationPeriod,
                TrainingDataStart = historicalData.First().Date,
                TrainingDataEnd = historicalData.Last().Date,
                TrainingDataPoints = historicalData.Count,
                ModelQuality = rSquared,
                GeneratedAt = DateTime.UtcNow
            };
        }

        /// <summary>
        /// Load historical sales data from database and aggregate by period
        /// </summary>
        private async Task<List<(DateTime Date, decimal Sales)>> LoadHistoricalSalesDataAsync(
            int? cafeId,
            int? branchId,
            string aggregationPeriod)
        {
            // Try to use SalesSummary first (pre-aggregated daily data)
            var salesSummaryQuery = _db.SalesSummaries.AsNoTracking().AsQueryable();

            // Apply filters
            if (branchId.HasValue)
            {
                salesSummaryQuery = salesSummaryQuery.Where(s => s.BranchId == branchId.Value);
            }
            else if (cafeId.HasValue)
            {
                salesSummaryQuery = salesSummaryQuery
                    .Include(s => s.Branch)
                    .Where(s => s.Branch.CafeId == cafeId.Value);
            }

            var salesSummaries = await salesSummaryQuery
                .OrderBy(s => s.SummaryDate)
                .Select(s => new { s.SummaryDate, s.TotalSales })
                .ToListAsync();

            List<(DateTime Date, decimal Sales)> aggregatedData;

            if (salesSummaries.Any())
            {
                // Use SalesSummary data
                if (aggregationPeriod == "Monthly")
                {
                    aggregatedData = salesSummaries
                        .GroupBy(s => new { s.SummaryDate.Year, s.SummaryDate.Month })
                        .Select(g => (
                            Date: new DateTime(g.Key.Year, g.Key.Month, 1),
                            Sales: g.Sum(s => s.TotalSales)
                        ))
                        .OrderBy(x => x.Date)
                        .ToList();
                }
                else
                {
                    aggregatedData = salesSummaries
                        .Select(s => (Date: s.SummaryDate.Date, Sales: s.TotalSales))
                        .ToList();
                }
            }
            else
            {
                // Fallback to Orders table
                var ordersQuery = _db.Orders.AsNoTracking().AsQueryable();

                if (branchId.HasValue)
                {
                    ordersQuery = ordersQuery.Where(o => o.BranchId == branchId.Value);
                }
                else if (cafeId.HasValue)
                {
                    ordersQuery = ordersQuery
                        .Include(o => o.Branch)
                        .Where(o => o.Branch.CafeId == cafeId.Value);
                }

                var orders = await ordersQuery
                    .OrderBy(o => o.OrderDate)
                    .Select(o => new { o.OrderDate, o.TotalAmount })
                    .ToListAsync();

                if (aggregationPeriod == "Monthly")
                {
                    aggregatedData = orders
                        .GroupBy(o => new { o.OrderDate.Year, o.OrderDate.Month })
                        .Select(g => (
                            Date: new DateTime(g.Key.Year, g.Key.Month, 1),
                            Sales: g.Sum(o => o.TotalAmount)
                        ))
                        .OrderBy(x => x.Date)
                        .ToList();
                }
                else
                {
                    aggregatedData = orders
                        .GroupBy(o => o.OrderDate.Date)
                        .Select(g => (
                            Date: g.Key,
                            Sales: g.Sum(o => o.TotalAmount)
                        ))
                        .OrderBy(x => x.Date)
                        .ToList();
                }
            }

            return aggregatedData;
        }

        /// <summary>
        /// Convert historical data to ML.NET training format
        /// </summary>
        private List<SalesData> ConvertToTrainingData(List<(DateTime Date, decimal Sales)> historicalData)
        {
            var trainingData = new List<SalesData>();

            for (int i = 0; i < historicalData.Count; i++)
            {
                trainingData.Add(new SalesData
                {
                    TimeIndex = i,
                    Sales = (float)historicalData[i].Sales
                });
            }

            return trainingData;
        }

        /// <summary>
        /// Train linear regression model
        /// </summary>
        private ITransformer TrainModel(List<SalesData> trainingData, out double rSquared)
        {
            // Load data into IDataView
            var dataView = _mlContext.Data.LoadFromEnumerable(trainingData);

            // Define the training pipeline
            var pipeline = _mlContext.Transforms.Concatenate("Features", nameof(SalesData.TimeIndex))
                .Append(_mlContext.Regression.Trainers.Sdca(
                    labelColumnName: nameof(SalesData.Sales),
                    featureColumnName: "Features",
                    maximumNumberOfIterations: 100));

            // Train the model
            var model = pipeline.Fit(dataView);

            // Evaluate model quality
            var predictions = model.Transform(dataView);
            var metrics = _mlContext.Regression.Evaluate(predictions, labelColumnName: nameof(SalesData.Sales));
            rSquared = metrics.RSquared;

            return model;
        }

        /// <summary>
        /// Generate predictions for future periods
        /// </summary>
        private List<ForecastResult> GeneratePredictions(
            ITransformer model,
            int lastTimeIndex,
            int periodsToForecast,
            List<(DateTime Date, decimal Sales)> historicalData,
            string aggregationPeriod)
        {
            var predictionEngine = _mlContext.Model.CreatePredictionEngine<SalesData, SalesPrediction>(model);
            var forecasts = new List<ForecastResult>();

            var lastDate = historicalData.Last().Date;

            for (int i = 1; i <= periodsToForecast; i++)
            {
                var futureTimeIndex = lastTimeIndex + i;
                var input = new SalesData { TimeIndex = futureTimeIndex };
                var prediction = predictionEngine.Predict(input);

                // Calculate future date
                DateTime futureDate;
                if (aggregationPeriod == "Monthly")
                {
                    futureDate = lastDate.AddMonths(i);
                }
                else
                {
                    futureDate = lastDate.AddDays(i);
                }

                forecasts.Add(new ForecastResult
                {
                    PeriodIndex = futureTimeIndex,
                    Date = futureDate,
                    PredictedSales = Math.Max(0, (decimal)prediction.PredictedSales) // Ensure non-negative
                });
            }

            return forecasts;
        }
    }
}
