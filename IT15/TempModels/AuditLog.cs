using System;
using System.Collections.Generic;

namespace IT15.TempModels;

public partial class AuditLog
{
    public int AuditId { get; set; }

    public int UserId { get; set; }

    public string Action { get; set; } = null!;

    public string TableAffected { get; set; } = null!;

    public int RecordId { get; set; }

    public string Description { get; set; } = null!;

    public string IpAddress { get; set; } = null!;

    public DateTime CreatedAt { get; set; }

    public virtual User User { get; set; } = null!;
}
