using IT15.Data;
using Microsoft.EntityFrameworkCore;

namespace IT15.Auth
{
    /// <summary>
    /// Middleware that resolves the current user from the X-User-Id header
    /// and stores it in HttpContext.Items for downstream use.
    /// 
    /// This is a lightweight approach for development. In production,
    /// replace with JWT bearer token validation.
    /// 
    /// Sets:
    ///   HttpContext.Items["CurrentUser"]  → Users entity (or null)
    ///   HttpContext.Items["CurrentCafeId"] → int? CafeId of the user
    /// </summary>
    public class TenantMiddleware
    {
        private readonly RequestDelegate _next;

        public TenantMiddleware(RequestDelegate next)
        {
            _next = next;
        }

        public async Task InvokeAsync(HttpContext context, CafeDbContext db)
        {
            // Skip auth for login, registration, and public endpoints
            var path = context.Request.Path.Value?.ToLower() ?? "";
            var method = context.Request.Method;

            // Public endpoints that don't require authentication
            var isPublicEndpoint = 
                path.Contains("/api/auth/login") ||
                path.Contains("/api/auth/send-verification") ||
                path.Contains("/api/auth/verify-email") ||
                path.Contains("/api/auth/send-password-reset") ||
                path.Contains("/api/auth/reset-password") ||
                path.Contains("/api/auth/dev/verification-code") ||
                path.Contains("/api/cafes/request") ||
                (path.Contains("/api/subscriptionplans") && method == "GET");
            
            // Note: /api/auth/me and /api/auth/reset-employee-password require authentication

            if (isPublicEndpoint)
            {
                await _next(context);
                return;
            }

            if (context.Request.Headers.TryGetValue("X-User-Id", out var userIdHeader) &&
                int.TryParse(userIdHeader.FirstOrDefault(), out var userId))
            {
                var user = await db.Users
                    .AsNoTracking()
                    .Include(u => u.Cafe)
                    .Include(u => u.Branch)
                    .FirstOrDefaultAsync(u => u.UserId == userId && u.IsActive);

                if (user != null)
                {
                    context.Items["CurrentUser"] = user;
                    context.Items["CurrentCafeId"] = user.CafeId;
                }
            }

            await _next(context);
        }
    }

    /// <summary>
    /// Extension methods for controller access to current user context.
    /// </summary>
    public static class HttpContextUserExtensions
    {
        public static IT15.Models.Users? GetCurrentUser(this HttpContext context)
        {
            return context.Items["CurrentUser"] as IT15.Models.Users;
        }

        public static int? GetCurrentCafeId(this HttpContext context)
        {
            return context.Items["CurrentCafeId"] as int?;
        }
    }
}
