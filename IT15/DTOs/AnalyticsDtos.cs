namespace IT15.DTOs
{
    // ── SalesSummary ──
    public class SalesSummaryResponseDto
    {
        public int SalesId { get; set; }
        public int BranchId { get; set; }
        public int TotalOrders { get; set; }
        public decimal TotalSales { get; set; }
        public DateTime SummaryDate { get; set; }
    }

    public class SalesSummaryCreateDto
    {
        public int BranchId { get; set; }
        public int TotalOrders { get; set; }
        public decimal TotalSales { get; set; }
        public DateTime SummaryDate { get; set; }
    }

    // ── Sales Forecast ──
    public class ForecastResultDto
    {
        public int PeriodIndex { get; set; }
        public DateTime Date { get; set; }
        public decimal PredictedSales { get; set; }
    }

    public class HistoricalDataPointDto
    {
        public DateTime Date { get; set; }
        public decimal ActualSales { get; set; }
    }

    public class SalesForecastResponseDto
    {
        public List<HistoricalDataPointDto> HistoricalData { get; set; } = new();
        public List<ForecastResultDto> Forecasts { get; set; } = new();
        public string AggregationPeriod { get; set; } = "Daily";
        public DateTime TrainingDataStart { get; set; }
        public DateTime TrainingDataEnd { get; set; }
        public int TrainingDataPoints { get; set; }
        public double ModelQuality { get; set; }
        public DateTime GeneratedAt { get; set; }
    }

    // ── AIPrediction ──
    public class AIPredictionResponseDto
    {
        public int PredictionId { get; set; }
        public int CafeId { get; set; }
        public int BranchId { get; set; }
        public string ResultData { get; set; }
        public decimal RiskScore { get; set; }
        public DateTime GeneratedAt { get; set; }
    }

    public class AIPredictionCreateDto
    {
        public int CafeId { get; set; }
        public int BranchId { get; set; }
        public string ResultData { get; set; }
        public decimal RiskScore { get; set; }
    }

    // ── Report ──
    public class ReportResponseDto
    {
        public int ReportId { get; set; }
        public int CafeId { get; set; }
        public int BranchId { get; set; }
        public int GeneratedBy { get; set; }
        public string ReportType { get; set; }
        public DateTime GeneratedAt { get; set; }
    }

    public class ReportCreateDto
    {
        public int CafeId { get; set; }
        public int BranchId { get; set; }
        public int GeneratedBy { get; set; }
        public string ReportType { get; set; }
    }

    // ── BranchHealthForecast ──
    public class BranchHealthForecastResponseDto
    {
        public int ForecastId { get; set; }
        public int BranchId { get; set; }
        public string BranchName { get; set; }
        public DateTime ForecastDate { get; set; }
        public decimal PredictedProfit { get; set; }
        public string HealthStatus { get; set; }
        public DateTime GeneratedAt { get; set; }
    }

    public class BranchHealthForecastCreateDto
    {
        public int BranchId { get; set; }
        public DateTime ForecastDate { get; set; }
        public decimal PredictedProfit { get; set; }
        public string HealthStatus { get; set; }
    }

    // ── BranchHealthSummary ──
    public class BranchHealthSummaryResponseDto
    {
        public int SummaryId { get; set; }
        public int BranchId { get; set; }
        public string BranchName { get; set; }
        public decimal BaselineProfit { get; set; }
        public decimal AvgForecastProfit { get; set; }
        public int HealthyDays { get; set; }
        public int AlmostUnhealthyDays { get; set; }
        public int UnhealthyDays { get; set; }
        public string OverallStatus { get; set; }
        public string Trend { get; set; }
        public bool Alert { get; set; }
        public DateTime GeneratedAt { get; set; }
    }

    public class BranchHealthSummaryCreateDto
    {
        public int BranchId { get; set; }
        public decimal BaselineProfit { get; set; }
        public decimal AvgForecastProfit { get; set; }
        public int HealthyDays { get; set; }
        public int AlmostUnhealthyDays { get; set; }
        public int UnhealthyDays { get; set; }
        public string OverallStatus { get; set; }
        public string Trend { get; set; }
        public bool Alert { get; set; }
    }
}
