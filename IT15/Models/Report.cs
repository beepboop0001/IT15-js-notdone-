using System.ComponentModel.DataAnnotations;

namespace IT15.Models
{
    public class Report
    {
        [Key]
        public int ReportId { get; set; }
        public int CafeId { get; set; }
        public int BranchId { get; set; }
        public int GeneratedBy { get; set; }

        public string ReportType { get; set; }

        public DateTime GeneratedAt { get; set; }

        public virtual Cafe Cafe { get; set; }
        public virtual Branch Branch { get; set; }
        public virtual Users User { get; set; }
    }
}
