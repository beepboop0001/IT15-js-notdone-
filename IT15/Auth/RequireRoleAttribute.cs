using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;

namespace IT15.Auth
{
    /// <summary>
    /// Lightweight role-based authorization attribute.
    /// Reads the current user from HttpContext.Items["CurrentUser"] (set by TenantMiddleware).
    /// Usage: [RequireRole("SuperAdmin", "Owner")]
    /// </summary>
    [AttributeUsage(AttributeTargets.Method | AttributeTargets.Class, AllowMultiple = false)]
    public class RequireRoleAttribute : Attribute, IAsyncActionFilter
    {
        private readonly string[] _allowedRoles;

        public RequireRoleAttribute(params string[] allowedRoles)
        {
            _allowedRoles = allowedRoles;
        }

        public async Task OnActionExecutionAsync(ActionExecutingContext context, ActionExecutionDelegate next)
        {
            var user = context.HttpContext.Items["CurrentUser"] as IT15.Models.Users;

            if (user == null)
            {
                context.Result = new UnauthorizedObjectResult(new { error = "Authentication required. Provide X-User-Id header." });
                return;
            }

            if (_allowedRoles.Length > 0 && !_allowedRoles.Contains(user.Role, StringComparer.OrdinalIgnoreCase))
            {
                context.Result = new ObjectResult(new { error = $"Access denied. Required role(s): {string.Join(", ", _allowedRoles)}" })
                {
                    StatusCode = 403
                };
                return;
            }

            await next();
        }
    }
}
