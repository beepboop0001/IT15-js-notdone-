using System.ComponentModel.DataAnnotations;

namespace IT15.Models
{
    public class AIPrediction
    {
        [Key]
        public int PredictionId { get; set; }
        public int CafeId { get; set; }
        public int BranchId { get; set; }

        public string ResultData { get; set; }
        public decimal RiskScore { get; set; }

        public DateTime GeneratedAt { get; set; }

        public virtual Cafe Cafe { get; set; }
        public virtual Branch Branch { get; set; }
    }
}
