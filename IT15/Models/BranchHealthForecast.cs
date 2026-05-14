using System.ComponentModel.DataAnnotations;

namespace IT15.Models
{
    public class BranchHealthForecast
    {
        [Key]
        public int ForecastId { get; set; }
        public int BranchId { get; set; }
        
        public DateTime ForecastDate { get; set; }
        public decimal PredictedProfit { get; set; }
        public string HealthStatus { get; set; } // "Healthy", "Almost Unhealthy", "Unhealthy"
        
        public DateTime GeneratedAt { get; set; }

        public virtual Branch Branch { get; set; }
    }
}
