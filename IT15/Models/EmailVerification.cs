using System.ComponentModel.DataAnnotations;

namespace IT15.Models
{
    /// <summary>
    /// Stores email verification codes for registration flow.
    /// </summary>
    public class EmailVerification
    {
        [Key]
        public int VerificationId { get; set; }
        
        [Required]
        public string Email { get; set; }
        
        [Required]
        public string VerificationCode { get; set; }
        
        public bool IsVerified { get; set; } = false;
        
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        
        public DateTime ExpiresAt { get; set; }
        
        public DateTime? VerifiedAt { get; set; }
    }
}
