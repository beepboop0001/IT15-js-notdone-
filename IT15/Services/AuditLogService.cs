using IT15.Data;
using IT15.Models;
using Microsoft.EntityFrameworkCore;

namespace IT15.Services
{
    /// <summary>
    /// Service for creating audit log entries.
    /// Tracks both authentication events and system changes.
    /// </summary>
    public class AuditLogService
    {
        private readonly CafeDbContext _db;

        public AuditLogService(CafeDbContext db)
        {
            _db = db;
        }

        /// <summary>
        /// Log authentication events (login, failed login, logout, password change)
        /// </summary>
        public async Task LogAuthenticationAsync(
            int? userId,
            string action,
            string description,
            string ipAddress,
            string? username = null)
        {
            var log = new AuditLog
            {
                UserId = userId ?? 0, // 0 for failed login attempts where user doesn't exist
                Action = action,
                TableAffected = "Authentication",
                RecordId = userId ?? 0,
                Description = username != null ? $"{description} (Username: {username})" : description,
                IpAddress = ipAddress,
                CreatedAt = DateTime.UtcNow
            };

            _db.AuditLogs.Add(log);
            await _db.SaveChangesAsync();
        }

        /// <summary>
        /// Log system changes (CRUD operations)
        /// </summary>
        public async Task LogSystemChangeAsync(
            int userId,
            string action,
            string tableAffected,
            int recordId,
            string description,
            string ipAddress)
        {
            var log = new AuditLog
            {
                UserId = userId,
                Action = action,
                TableAffected = tableAffected,
                RecordId = recordId,
                Description = description,
                IpAddress = ipAddress,
                CreatedAt = DateTime.UtcNow
            };

            _db.AuditLogs.Add(log);
            await _db.SaveChangesAsync();
        }

        /// <summary>
        /// Get audit logs for a specific user (only their own logs)
        /// </summary>
        public async Task<List<AuditLog>> GetUserAuditLogsAsync(int userId, int skip = 0, int take = 100)
        {
            return await _db.AuditLogs
                .Where(a => a.UserId == userId)
                .OrderByDescending(a => a.CreatedAt)
                .Skip(skip)
                .Take(take)
                .ToListAsync();
        }

        /// <summary>
        /// Get audit logs with filtering
        /// </summary>
        public async Task<List<AuditLog>> GetFilteredAuditLogsAsync(
            int userId,
            string? action = null,
            string? tableAffected = null,
            DateTime? startDate = null,
            DateTime? endDate = null,
            int skip = 0,
            int take = 100)
        {
            var query = _db.AuditLogs.Where(a => a.UserId == userId);

            if (!string.IsNullOrEmpty(action))
                query = query.Where(a => a.Action == action);

            if (!string.IsNullOrEmpty(tableAffected))
                query = query.Where(a => a.TableAffected == tableAffected);

            if (startDate.HasValue)
                query = query.Where(a => a.CreatedAt >= startDate.Value);

            if (endDate.HasValue)
                query = query.Where(a => a.CreatedAt <= endDate.Value);

            return await query
                .OrderByDescending(a => a.CreatedAt)
                .Skip(skip)
                .Take(take)
                .ToListAsync();
        }
    }
}
