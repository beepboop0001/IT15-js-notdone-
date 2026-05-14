using System.ComponentModel.DataAnnotations;

namespace IT15.Models
{
    public class BranchHealthSummary
    {
        [Key]
        public int SummaryId { get; set; }
        public int BranchId { get; set; }
        
        public decimal BaselineProfit { get; set; }
        public decimal AvgForecastProfit { get; set; }
        public int HealthyDays { get; set; }
        public int AlmostUnhealthyDays { get; set; }
        public int UnhealthyDays { get; set; }
        public string OverallStatus { get; set; } // "Healthy", "Almost Unhealthy", "Unhealthy"
        public string Trend { get; set; } // "Improving", "Declining", "Stable"
        public bool Alert { get; set; }
        
        public DateTime GeneratedAt { get; set; }

        public virtual Branch Branch { get; set; }
    }
}
