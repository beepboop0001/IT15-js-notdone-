using IT15.Auth;
using IT15.Data;
using IT15.DTOs;
using IT15.Models;
using IT15.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;

namespace IT15.Controllers.Api
{
    [Route("api/[controller]")]
    [ApiController]
    public class AuthController : ControllerBase
    {
        private readonly CafeDbContext _db;
        private readonly IConfiguration _config;
        private readonly AuditLogService _auditLog;

        public AuthController(CafeDbContext db, IConfiguration config, AuditLogService auditLog)
        {
            _db = db;
            _config = config;
            _auditLog = auditLog;
        }

        /// <summary>
        /// Simple login — validates username/password and returns user info.
        /// Also validates that the user's role matches the requested role section.
        /// Implements account lockout after 5 failed attempts (1 minute lockout).
        /// In production, this would return a JWT token.
        /// </summary>
        [HttpPost("login")]
        public async Task<ActionResult<LoginResponseDto>> Login(LoginRequestDto dto)
        {
            var ipAddress = HttpContext.Connection.RemoteIpAddress?.ToString() ?? "Unknown";

            try
            {
                var user = await _db.Users
                    .Include(u => u.Cafe)
                    .Include(u => u.Branch)
                    .FirstOrDefaultAsync(u => u.Username == dto.Username);

                // Check if account is locked
                if (user != null && user.LockedUntil.HasValue && user.LockedUntil.Value > DateTime.UtcNow)
                {
                    var remainingSeconds = (int)(user.LockedUntil.Value - DateTime.UtcNow).TotalSeconds;
                    await _auditLog.LogAuthenticationAsync(
                        user.UserId,
                        "Login Blocked",
                        $"Login attempt while account is locked. {remainingSeconds}s remaining.",
                        ipAddress,
                        dto.Username
                    );
                    return Unauthorized(new { error = $"Account is temporarily locked. Please try again in {remainingSeconds} seconds." });
                }

                // User not found
                if (user == null)
                {
                    await _auditLog.LogAuthenticationAsync(
                        null,
                        "Login Failed",
                        "Invalid username",
                        ipAddress,
                        dto.Username
                    );
                    return Unauthorized(new { error = "Invalid username or password." });
                }

                // Check if account is inactive
                if (!user.IsActive)
                {
                    await _auditLog.LogAuthenticationAsync(
                        user.UserId,
                        "Login Failed",
                        "Account is inactive",
                        ipAddress,
                        dto.Username
                    );
                    return Unauthorized(new { error = "Account is inactive. Contact support." });
                }

                // Check password using BCrypt verification
                if (!PasswordHasher.VerifyPassword(dto.Password, user.Password))
                {
                    // Increment failed login attempts
                    user.FailedLoginAttempts++;
                    user.LastFailedLoginAt = DateTime.UtcNow;

                    // Lock account after 5 failed attempts
                    if (user.FailedLoginAttempts >= 5)
                    {
                        user.LockedUntil = DateTime.UtcNow.AddMinutes(1);
                        await _db.SaveChangesAsync();

                        await _auditLog.LogAuthenticationAsync(
                            user.UserId,
                            "Account Locked",
                            $"Account locked due to {user.FailedLoginAttempts} failed login attempts",
                            ipAddress,
                            dto.Username
                        );

                        return Unauthorized(new { error = "Too many failed login attempts. Account locked for 1 minute." });
                    }

                    await _db.SaveChangesAsync();

                    await _auditLog.LogAuthenticationAsync(
                        user.UserId,
                        "Login Failed",
                        $"Invalid password. Attempt {user.FailedLoginAttempts} of 5",
                        ipAddress,
                        dto.Username
                    );

                    return Unauthorized(new { error = "Invalid username or password." });
                }

                // Validate role if provided (for role-specific login sections)
                if (!string.IsNullOrEmpty(dto.Role))
                {
                    if (!user.Role.Equals(dto.Role, StringComparison.OrdinalIgnoreCase))
                    {
                        await _auditLog.LogAuthenticationAsync(
                            user.UserId,
                            "Login Failed",
                            $"Attempted to log in as {dto.Role} but user role is {user.Role}",
                            ipAddress,
                            dto.Username
                        );
                        return Unauthorized(new { error = $"This account is not authorized to log in as {dto.Role}. Please use the correct login section for your role." });
                    }
                }

                // Successful login - reset failed attempts and unlock
                user.FailedLoginAttempts = 0;
                user.LastFailedLoginAt = null;
                user.LockedUntil = null;
                await _db.SaveChangesAsync();

                // Log successful login
                await _auditLog.LogAuthenticationAsync(
                    user.UserId,
                    "Login Success",
                    $"User logged in as {user.Role}",
                    ipAddress,
                    dto.Username
                );

                return Ok(new LoginResponseDto
                {
                    UserId = user.UserId,
                    Name = user.Name,
                    Role = user.Role,
                    CafeId = user.CafeId,
                    BranchId = user.BranchId,
                    CafeName = user.Cafe?.Name,
                    BranchName = user.Branch?.Name,
                    MustChangePassword = user.MustChangePassword
                });
            }
            catch (Exception ex) when (ex is SqlException || ex.InnerException is SqlException)
            {
                // Log the error for debugging (in production, use proper logging)
                Console.WriteLine($"Database connection error: {ex.Message}");
                
                return StatusCode(503, new
                {
                    error = "Service temporarily unavailable. Please try again later."
                });
            }
            catch (Exception ex)
            {
                // Log unexpected errors for debugging
                Console.WriteLine($"Login error: {ex.Message}");
                
                return StatusCode(500, new
                {
                    error = "An error occurred. Please try again."
                });
            }
        }

        /// <summary>
        /// Returns the current authenticated user's profile.
        /// </summary>
        [HttpGet("me")]
        public ActionResult<LoginResponseDto> Me()
        {
            var user = HttpContext.GetCurrentUser();
            if (user == null) return Unauthorized();

            return Ok(new LoginResponseDto
            {
                UserId = user.UserId,
                Name = user.Name,
                Role = user.Role,
                CafeId = user.CafeId,
                BranchId = user.BranchId,
                CafeName = user.Cafe?.Name,
                BranchName = user.Branch?.Name
            });
        }

        /// <summary>
        /// Logout endpoint - logs the logout event
        /// </summary>
        [HttpPost("logout")]
        public async Task<ActionResult> Logout()
        {
            var user = HttpContext.GetCurrentUser();
            if (user == null) return Unauthorized();

            var ipAddress = HttpContext.Connection.RemoteIpAddress?.ToString() ?? "Unknown";

            await _auditLog.LogAuthenticationAsync(
                user.UserId,
                "Logout",
                "User logged out",
                ipAddress
            );

            return Ok(new { message = "Logged out successfully." });
        }

        /// <summary>
        /// Send verification code to email for registration.
        /// </summary>
        [HttpPost("send-verification")]
        public async Task<ActionResult> SendVerificationCode([FromBody] SendVerificationDto dto)
        {
            // Check if email already exists
            var emailExists = await _db.Users.AnyAsync(u => u.Email == dto.Email || u.Username == dto.Email);
            if (emailExists)
                return Conflict(new { error = "This email is already registered." });

            // Generate 6-digit code
            var code = new Random().Next(100000, 999999).ToString();

            // Delete any existing verification for this email
            var existing = await _db.EmailVerifications
                .Where(v => v.Email == dto.Email)
                .ToListAsync();
            _db.EmailVerifications.RemoveRange(existing);

            // Create new verification record
            var verification = new EmailVerification
            {
                Email = dto.Email,
                VerificationCode = code,
                CreatedAt = DateTime.UtcNow,
                ExpiresAt = DateTime.UtcNow.AddMinutes(15),
                IsVerified = false
            };
            _db.EmailVerifications.Add(verification);
            await _db.SaveChangesAsync();

            // Send email (in production, use a real email service)
            try
            {
                await SendVerificationEmail(dto.Email, code);
            }
            catch (Exception ex)
            {
                // For development, just log and continue
                Console.WriteLine($"Email send failed: {ex.Message}");
                // Return success anyway for development
            }

            return Ok(new { message = "Verification code sent to your email.", verificationId = verification.VerificationId });
        }

        /// <summary>
        /// Verify the email code.
        /// </summary>
        [HttpPost("verify-email")]
        public async Task<ActionResult> VerifyEmail([FromBody] VerifyEmailDto dto)
        {
            var verification = await _db.EmailVerifications
                .FirstOrDefaultAsync(v => v.Email == dto.Email && v.VerificationCode == dto.Code);

            if (verification == null)
                return BadRequest(new { error = "Invalid verification code." });

            if (verification.ExpiresAt < DateTime.UtcNow)
                return BadRequest(new { error = "Verification code has expired. Please request a new one." });

            if (verification.IsVerified)
                return BadRequest(new { error = "This code has already been used." });

            verification.IsVerified = true;
            verification.VerifiedAt = DateTime.UtcNow;
            await _db.SaveChangesAsync();

            return Ok(new { message = "Email verified successfully.", email = verification.Email });
        }

        /// <summary>
        /// DEVELOPMENT ONLY: Get the latest verification code for an email.
        /// Remove this endpoint in production!
        /// </summary>
        [HttpGet("dev/verification-code/{email}")]
        public async Task<ActionResult> GetVerificationCode(string email)
        {
            var verification = await _db.EmailVerifications
                .Where(v => v.Email == email)
                .OrderByDescending(v => v.CreatedAt)
                .FirstOrDefaultAsync();

            if (verification == null)
                return NotFound(new { error = "No verification code found for this email." });

            return Ok(new 
            { 
                email = verification.Email,
                code = verification.VerificationCode,
                expiresAt = verification.ExpiresAt,
                isExpired = verification.ExpiresAt < DateTime.UtcNow,
                isVerified = verification.IsVerified
            });
        }

        /// <summary>
        /// Send password reset verification code to email.
        /// </summary>
        [HttpPost("send-password-reset")]
        public async Task<ActionResult> SendPasswordReset([FromBody] SendVerificationDto dto)
        {
            // Check if user exists with this email
            var user = await _db.Users.FirstOrDefaultAsync(u => u.Email == dto.Email);
            if (user == null)
                return NotFound(new { error = "No account found with this email address." });

            // Only allow Owner role to reset via email
            if (user.Role != "Owner")
                return BadRequest(new { error = "Password reset via email is only available for Cafe Owners. Please contact your supervisor." });

            // Generate 6-digit code
            var code = new Random().Next(100000, 999999).ToString();

            // Delete any existing verification for this email
            var existing = await _db.EmailVerifications
                .Where(v => v.Email == dto.Email)
                .ToListAsync();
            _db.EmailVerifications.RemoveRange(existing);

            // Create new verification record
            var verification = new EmailVerification
            {
                Email = dto.Email,
                VerificationCode = code,
                CreatedAt = DateTime.UtcNow,
                ExpiresAt = DateTime.UtcNow.AddMinutes(15),
                IsVerified = false
            };
            _db.EmailVerifications.Add(verification);
            await _db.SaveChangesAsync();

            // Send email
            try
            {
                await SendPasswordResetEmail(dto.Email, code, user.Name);
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Email send failed: {ex.Message}");
            }

            return Ok(new { message = "Password reset code sent to your email." });
        }

        /// <summary>
        /// Reset password using verification code.
        /// </summary>
        [HttpPost("reset-password")]
        public async Task<ActionResult> ResetPassword([FromBody] ResetPasswordDto dto)
        {
            var ipAddress = HttpContext.Connection.RemoteIpAddress?.ToString() ?? "Unknown";

            var verification = await _db.EmailVerifications
                .FirstOrDefaultAsync(v => v.Email == dto.Email && v.VerificationCode == dto.Code);

            if (verification == null)
                return BadRequest(new { error = "Invalid verification code." });

            if (verification.ExpiresAt < DateTime.UtcNow)
                return BadRequest(new { error = "Verification code has expired. Please request a new one." });

            if (verification.IsVerified)
                return BadRequest(new { error = "This code has already been used." });

            // Find user and update password
            var user = await _db.Users.FirstOrDefaultAsync(u => u.Email == dto.Email);
            if (user == null)
                return NotFound(new { error = "User not found." });

            user.Password = dto.NewPassword;
            verification.IsVerified = true;
            verification.VerifiedAt = DateTime.UtcNow;
            
            await _db.SaveChangesAsync();

            // Log password reset
            await _auditLog.LogAuthenticationAsync(
                user.UserId,
                "Password Reset",
                "User reset their password via email verification",
                ipAddress
            );

            return Ok(new { message = "Password reset successfully." });
        }

        /// <summary>
        /// Owner/Manager resets password for their employees.
        /// </summary>
        [HttpPost("reset-employee-password")]
        [RequireRole("Owner", "Manager")]
        public async Task<ActionResult> ResetEmployeePassword([FromBody] ResetEmployeePasswordDto dto)
        {
            var cur = HttpContext.GetCurrentUser()!;
            var ipAddress = HttpContext.Connection.RemoteIpAddress?.ToString() ?? "Unknown";
            var user = await _db.Users.FindAsync(dto.UserId);
            
            if (user == null)
                return NotFound(new { error = "User not found." });

            // Validate permissions
            if (cur.Role == "Owner")
            {
                // Owner can reset passwords for users in their cafe
                if (user.CafeId != cur.CafeId)
                    return Forbid();
                
                // Owner cannot reset other Owner passwords
                if (user.Role == "Owner")
                    return BadRequest(new { error = "Cannot reset password for another Owner." });
            }
            else if (cur.Role == "Manager")
            {
                // Manager can only reset passwords for Cashiers in their branch
                if (user.BranchId != cur.BranchId || user.Role != "Cashier")
                    return Forbid();
            }

            user.Password = dto.NewPassword;
            await _db.SaveChangesAsync();

            // Log password reset by admin
            await _auditLog.LogAuthenticationAsync(
                user.UserId,
                "Password Reset by Admin",
                $"Password reset by {cur.Role} {cur.Name} (ID: {cur.UserId})",
                ipAddress
            );

            // Also log in the admin's audit log
            await _auditLog.LogSystemChangeAsync(
                cur.UserId,
                "Reset Employee Password",
                "Users",
                user.UserId,
                $"Reset password for {user.Name} ({user.Role})",
                ipAddress
            );

            return Ok(new { message = "Password reset successfully." });
        }

        private async Task SendVerificationEmail(string email, string code)
        {
            // Log to console for debugging
            Console.WriteLine($"=== EMAIL VERIFICATION CODE ===");
            Console.WriteLine($"To: {email}");
            Console.WriteLine($"Code: {code}");
            Console.WriteLine($"===============================");

            // Send email via Resend API
            var resendApiKey = _config["Email:ResendApiKey"];
            var fromEmail = _config["Email:FromEmail"];
            var fromName = _config["Email:FromName"] ?? "Brewlytics";

            if (string.IsNullOrEmpty(resendApiKey))
            {
                Console.WriteLine("Resend API key not found. Skipping email send.");
                return;
            }

            try
            {
                using var httpClient = new HttpClient();
                httpClient.DefaultRequestHeaders.Add("Authorization", $"Bearer {resendApiKey}");

                var emailData = new
                {
                    from = $"{fromName} <{fromEmail}>",
                    to = new[] { email },
                    subject = "Your Brewlytics Verification Code",
                    text = $@"Hello,

Your verification code for Brewlytics is: {code}

This code will expire in 15 minutes.

If you didn't request this code, please ignore this email.

Best regards,
The Brewlytics Team"
                };

                var content = new StringContent(
                    System.Text.Json.JsonSerializer.Serialize(emailData),
                    System.Text.Encoding.UTF8,
                    "application/json"
                );

                var response = await httpClient.PostAsync("https://api.resend.com/emails", content);
                var responseBody = await response.Content.ReadAsStringAsync();

                if (response.IsSuccessStatusCode)
                {
                    Console.WriteLine($"✓ Email sent successfully to {email}");
                }
                else
                {
                    Console.WriteLine($"✗ Failed to send email: {response.StatusCode} - {responseBody}");
                }
            }
            catch (Exception ex)
            {
                Console.WriteLine($"✗ Failed to send email: {ex.Message}");
                // Don't throw - we still want the verification to work even if email fails
            }
        }

        private async Task SendPasswordResetEmail(string email, string code, string userName)
        {
            // Log to console for debugging
            Console.WriteLine($"=== PASSWORD RESET CODE ===");
            Console.WriteLine($"To: {email}");
            Console.WriteLine($"Code: {code}");
            Console.WriteLine($"===========================");

            // Send email via Resend API
            var resendApiKey = _config["Email:ResendApiKey"];
            var fromEmail = _config["Email:FromEmail"];
            var fromName = _config["Email:FromName"] ?? "Brewlytics";

            if (string.IsNullOrEmpty(resendApiKey))
            {
                Console.WriteLine("Resend API key not found. Skipping email send.");
                return;
            }

            try
            {
                using var httpClient = new HttpClient();
                httpClient.DefaultRequestHeaders.Add("Authorization", $"Bearer {resendApiKey}");

                var emailData = new
                {
                    from = $"{fromName} <{fromEmail}>",
                    to = new[] { email },
                    subject = "Reset Your Brewlytics Password",
                    text = $@"Hello {userName},

You requested to reset your Brewlytics password.

Your verification code is: {code}

This code will expire in 15 minutes.

If you didn't request this password reset, please ignore this email and your password will remain unchanged.

Best regards,
The Brewlytics Team"
                };

                var content = new StringContent(
                    System.Text.Json.JsonSerializer.Serialize(emailData),
                    System.Text.Encoding.UTF8,
                    "application/json"
                );

                var response = await httpClient.PostAsync("https://api.resend.com/emails", content);
                var responseBody = await response.Content.ReadAsStringAsync();

                if (response.IsSuccessStatusCode)
                {
                    Console.WriteLine($"✓ Password reset email sent successfully to {email}");
                }
                else
                {
                    Console.WriteLine($"✗ Failed to send email: {response.StatusCode} - {responseBody}");
                }
            }
            catch (Exception ex)
            {
                Console.WriteLine($"✗ Failed to send email: {ex.Message}");
                // Don't throw - we still want the verification to work even if email fails
            }
        }

        /// <summary>
        /// Change password for the current user.
        /// Requires strong password (uppercase, lowercase, number, special character).
        /// Clears MustChangePassword flag after successful change.
        /// </summary>
        [HttpPost("change-password")]
        [RequireRole("SuperAdmin", "Owner", "Manager", "Cashier", "Accountant")]
        public async Task<ActionResult> ChangePassword(ChangePasswordDto dto)
        {
            var currentUser = HttpContext.GetCurrentUser();
            if (currentUser == null)
                return Unauthorized(new { error = "User not authenticated." });

            var user = await _db.Users.FindAsync(currentUser.UserId);
            if (user == null)
                return NotFound(new { error = "User not found." });

            // Verify current password using BCrypt
            if (!PasswordHasher.VerifyPassword(dto.CurrentPassword, user.Password))
                return BadRequest(new { error = "Current password is incorrect." });

            // Validate new password is strong
            if (!PasswordValidator.IsStrongPassword(dto.NewPassword))
                return BadRequest(new { error = PasswordValidator.GetPasswordRequirementsMessage() });

            // Ensure new password is different from current
            if (dto.CurrentPassword == dto.NewPassword)
                return BadRequest(new { error = "New password must be different from current password." });

            // Hash and update password, clear MustChangePassword flag
            user.Password = PasswordHasher.HashPassword(dto.NewPassword);
            user.MustChangePassword = false;
            await _db.SaveChangesAsync();

            // Log password change
            var ipAddress = HttpContext.Connection.RemoteIpAddress?.ToString() ?? "Unknown";
            await _auditLog.LogAuthenticationAsync(
                user.UserId,
                "Password Changed",
                "User changed their password",
                ipAddress,
                user.Username
            );

            return Ok(new { message = "Password changed successfully." });
        }
    }
}
