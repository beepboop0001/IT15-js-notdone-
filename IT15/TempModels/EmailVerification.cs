using System;
using System.Collections.Generic;

namespace IT15.TempModels;

public partial class EmailVerification
{
    public int VerificationId { get; set; }

    public string Email { get; set; } = null!;

    public string VerificationCode { get; set; } = null!;

    public bool IsVerified { get; set; }

    public DateTime CreatedAt { get; set; }

    public DateTime ExpiresAt { get; set; }

    public DateTime? VerifiedAt { get; set; }
}
