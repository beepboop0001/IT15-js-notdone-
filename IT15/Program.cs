using IT15.Auth;
using Microsoft.EntityFrameworkCore;
using System.Text.Json.Serialization;

var builder = WebApplication.CreateBuilder(args);

// Services
builder.Services.AddControllersWithViews()
    .AddJsonOptions(options =>
    {
        options.JsonSerializerOptions.ReferenceHandler = ReferenceHandler.IgnoreCycles;
        options.JsonSerializerOptions.DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull;
    });

// Add DbContext with SQL Server
builder.Services.AddDbContext<IT15.Data.CafeDbContext>(options =>
    options.UseSqlServer(builder.Configuration.GetConnectionString("DefaultConnection")));

// Register AuditLogService
builder.Services.AddScoped<IT15.Services.AuditLogService>();

// Register Email Notification Service
builder.Services.AddScoped<IT15.Services.EmailNotificationService>();

// Register Sales Forecast Service
builder.Services.AddScoped<IT15.Services.SalesForecastService>();

// CORS for frontend dev
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowFrontend", policy =>
    {
        policy.WithOrigins(
                "http://localhost:5173",
                "http://localhost:3000",
                "https://localhost:5173",
                "https://localhost:3000",
                "https://localhost:7012"
            )
            .AllowAnyHeader()
            .AllowAnyMethod()
            .AllowCredentials();
    });
});

var app = builder.Build();

// Seed initial subscription plans and platform SuperAdmin (skipped if SQL Server is unreachable)
try
{
    using (var scope = app.Services.CreateScope())
    {
        var db = scope.ServiceProvider.GetRequiredService<IT15.Data.CafeDbContext>();
        if (!db.SubscriptionPlans.Any())
        {
            db.SubscriptionPlans.AddRange(new[]
            {
                new IT15.Models.SubscriptionPlan
                {
                    PlanName = "Starter",
                    Price = 499.00M,
                    DurationDays = 30,
                    Features = "[\"Up to 3 branch\",\"7 employees\",\"Basic POS\",\"Inventory tracking\"]",
                    MaxEmployees = 7,
                    MaxBranches = 3
                },
                new IT15.Models.SubscriptionPlan
                {
                    PlanName = "Professional",
                    Price = 799.00M,
                    DurationDays = 30,
                    Features = "[\"Up to 5 branches\",\"25 employees\",\"Advanced POS\",\"Inventory & recipes\",\"Sales analytics\",\"Staff management\",\"AI Prediction\"]",
                    MaxEmployees = 25,
                    MaxBranches = 5
                },
                new IT15.Models.SubscriptionPlan
                {
                    PlanName = "Enterprise",
                    Price = 1299.00M,
                    DurationDays = 30,
                    Features = "[\"30 branches\",\"150 employees\",\"Full-featured POS\",\"Complete inventory\",\"Advanced analytics\",\"AI predictions\",\"Priority support\"]",
                    MaxEmployees = 150,
                    MaxBranches = 30
                }
            });
            db.SaveChanges();
        }

        // Seed default Platform Admin account with weak password (must change on first login)
        const string defaultAdminUsername = "platform.admin";
        if (!db.Users.Any(u => u.Username == defaultAdminUsername && u.Role == "SuperAdmin"))
        {
            db.Users.Add(new IT15.Models.Users
            {
                CafeId = null,
                BranchId = null,
                Name = "Platform Administrator",
                Role = "SuperAdmin",
                Username = defaultAdminUsername,
                Password = IT15.Services.PasswordHasher.HashPassword("admin123"),
                Email = "admin@brewlytics.platform",
                IsActive = true,
                MustChangePassword = true, // Force password change on first login
                CreatedAt = DateTime.UtcNow
            });
            db.SaveChanges();
        }
    }
}
catch (Exception ex) when (ex is Microsoft.Data.SqlClient.SqlException || ex.InnerException is Microsoft.Data.SqlClient.SqlException)
{
    var log = app.Services.GetRequiredService<Microsoft.Extensions.Logging.ILoggerFactory>()
        .CreateLogger("Startup");
    log.LogWarning(ex, "Database seed skipped (cannot connect). Fix SQL Server and DefaultConnection, then restart the API.");
}

// Error handling
if (app.Environment.IsDevelopment())
{
    // In development, show detailed errors for debugging
    app.UseDeveloperExceptionPage();
}
else
{
    // In production, use custom error handler that doesn't expose details
    app.UseExceptionHandler("/Home/Error");
    app.UseHsts();
}

// Global exception handler for API endpoints
app.Use(async (context, next) =>
{
    try
    {
        await next();
    }
    catch (Exception ex)
    {
        // Log the error (in production, use proper logging service)
        var logger = context.RequestServices.GetRequiredService<ILoggerFactory>()
            .CreateLogger("GlobalExceptionHandler");
        logger.LogError(ex, "Unhandled exception occurred");

        // Return generic error message without exposing details
        context.Response.StatusCode = 500;
        context.Response.ContentType = "application/json";
        await context.Response.WriteAsJsonAsync(new
        {
            error = "An unexpected error occurred. Please try again later."
        });
    }
});

app.UseHttpsRedirection();

// IMPORTANT for SPA assets
app.UseStaticFiles();

app.UseRouting();

// CORS must be applied AFTER UseRouting() and BEFORE auth
app.UseCors("AllowFrontend");

// Tenant resolution middleware — resolves current user from X-User-Id header
app.UseMiddleware<TenantMiddleware>();

app.UseAuthorization();

app.MapControllers();

// SPA fallback - serves index.html for all non-API routes
app.MapFallbackToFile("index.html");

app.Run();