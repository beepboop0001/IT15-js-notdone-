using System.ComponentModel.DataAnnotations;

namespace IT15.Models
{
    public class AuditLog
    {
        [Key]
        public int AuditId { get; set; }
        public int UserId { get; set; }

        public string Action { get; set; }
        public string TableAffected { get; set; }
        public int RecordId { get; set; }
        public string Description { get; set; }
        public string IpAddress { get; set; }

        public DateTime CreatedAt { get; set; }

        public virtual Users User { get; set; }
    }
}
