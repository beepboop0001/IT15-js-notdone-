using IT15.Auth;
using IT15.Data;
using IT15.DTOs;
using IT15.Services;
using Microsoft.AspNetCore.Mvc;

namespace IT15.Controllers.Api
{
    [Route("api/[controller]")]
    [ApiController]
    public class AuditLogsController : ControllerBase
    {
        private readonly AuditLogService _auditLog;

        public AuditLogsController(AuditLogService auditLog)
        {
            _auditLog = auditLog;
        }

        /// <summary>
        /// Get audit logs for the current user only.
        /// Users can only see their own audit logs - no cross-user viewing.
        /// </summary>
        [HttpGet]
        [RequireRole("SuperAdmin", "Owner", "Manager", "Accountant", "Cashier")]
        public async Task<ActionResult<List<AuditLogResponseDto>>> GetMyAuditLogs(
            [FromQuery] string? action = null,
            [FromQuery] string? tableAffected = null,
            [FromQuery] DateTime? startDate = null,
            [FromQuery] DateTime? endDate = null,
            [FromQuery] int skip = 0,
            [FromQuery] int take = 100)
        {
            var cur = HttpContext.GetCurrentUser()!;

            var logs = await _auditLog.GetFilteredAuditLogsAsync(
                cur.UserId,
                action,
                tableAffected,
                startDate,
                endDate,
                skip,
                take
            );

            var result = logs.Select(log => new AuditLogResponseDto
            {
                AuditId = log.AuditId,
                UserId = log.UserId,
                Action = log.Action,
                TableAffected = log.TableAffected,
                RecordId = log.RecordId,
                Description = log.Description,
                IpAddress = log.IpAddress,
                CreatedAt = log.CreatedAt
            }).ToList();

            return Ok(result);
        }

        /// <summary>
        /// Get audit log statistics for the current user.
        /// </summary>
        [HttpGet("stats")]
        [RequireRole("SuperAdmin", "Owner", "Manager", "Accountant", "Cashier")]
        public async Task<ActionResult> GetMyAuditStats()
        {
            var cur = HttpContext.GetCurrentUser()!;

            var logs = await _auditLog.GetUserAuditLogsAsync(cur.UserId, 0, 1000);

            var stats = new
            {
                totalLogs = logs.Count,
                authenticationLogs = logs.Count(l => l.TableAffected == "Authentication"),
                systemChangeLogs = logs.Count(l => l.TableAffected != "Authentication"),
                loginAttempts = logs.Count(l => l.Action == "Login Success" || l.Action == "Login Failed"),
                successfulLogins = logs.Count(l => l.Action == "Login Success"),
                failedLogins = logs.Count(l => l.Action == "Login Failed"),
                lastLogin = logs.FirstOrDefault(l => l.Action == "Login Success")?.CreatedAt,
                recentActions = logs.Take(10).Select(l => new
                {
                    action = l.Action,
                    description = l.Description,
                    createdAt = l.CreatedAt
                }).ToList()
            };

            return Ok(stats);
        }
    }
}
