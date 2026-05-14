using System.Net;
using System.Net.Mail;
using IT15.Data;
using IT15.Models;
using Microsoft.EntityFrameworkCore;

namespace IT15.Services
{
    /// <summary>
    /// Email notification service for ML prediction alerts
    /// </summary>
    public class EmailNotificationService
    {
        private readonly CafeDbContext _db;
        private readonly ILogger<EmailNotificationService> _logger;
        private readonly IConfiguration _configuration;

        public EmailNotificationService(
            CafeDbContext db, 
            ILogger<EmailNotificationService> logger,
            IConfiguration configuration)
        {
            _db = db;
            _logger = logger;
            _configuration = configuration;
        }

        /// <summary>
        /// Send alert emails for unhealthy branches
        /// </summary>
        public async Task SendUnhealthyBranchAlertsAsync(int cafeId, List<BranchHealthSummary> summaries)
        {
            try
            {
                var unhealthySummaries = summaries.Where(s => s.Alert).ToList();
                if (!unhealthySummaries.Any())
                {
                    _logger.LogInformation($"No unhealthy branches found for CafeID {cafeId}");
                    return;
                }

                // Get cafe owner email
                var cafe = await _db.Cafes
                    .FirstOrDefaultAsync(c => c.CafeId == cafeId);

                if (cafe?.ContactEmail == null)
                {
                    _logger.LogWarning($"No owner email found for CafeID {cafeId}");
                    return;
                }

                // Get branch details
                var branchIds = unhealthySummaries.Select(s => s.BranchId).ToList();
                var branches = await _db.Branches
                    .Where(b => branchIds.Contains(b.BranchId))
                    .ToDictionaryAsync(b => b.BranchId, b => b.Name);

                // Build email content
                var subject = $"⚠️ Branch Health Alert - {cafe.Name}";
                var body = BuildAlertEmailBody(cafe.Name, unhealthySummaries, branches);

                // Send email
                await SendEmailAsync(cafe.ContactEmail, subject, body);

                _logger.LogInformation($"Alert email sent to {cafe.ContactEmail} for {unhealthySummaries.Count} unhealthy branches");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Failed to send alert emails for CafeID {cafeId}");
            }
        }

        /// <summary>
        /// Send daily summary report
        /// </summary>
        public async Task SendDailySummaryReportAsync(int cafeId, List<BranchHealthSummary> summaries)
        {
            try
            {
                var cafe = await _db.Cafes
                    .FirstOrDefaultAsync(c => c.CafeId == cafeId);

                if (cafe?.ContactEmail == null)
                {
                    _logger.LogWarning($"No owner email found for CafeID {cafeId}");
                    return;
                }

                // Get branch details
                var branchIds = summaries.Select(s => s.BranchId).ToList();
                var branches = await _db.Branches
                    .Where(b => branchIds.Contains(b.BranchId))
                    .ToDictionaryAsync(b => b.BranchId, b => b.Name);

                var subject = $"📊 Daily Branch Health Report - {cafe.Name}";
                var body = BuildDailySummaryEmailBody(cafe.Name, summaries, branches);

                await SendEmailAsync(cafe.ContactEmail, subject, body);

                _logger.LogInformation($"Daily summary email sent to {cafe.ContactEmail}");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Failed to send daily summary for CafeID {cafeId}");
            }
        }

        private string BuildAlertEmailBody(string cafeName, List<BranchHealthSummary> summaries, Dictionary<int, string> branches)
        {
            var body = $@"
<!DOCTYPE html>
<html>
<head>
    <style>
        body {{ font-family: Arial, sans-serif; line-height: 1.6; color: #333; }}
        .header {{ background-color: #dc3545; color: white; padding: 20px; text-align: center; }}
        .content {{ padding: 20px; }}
        .branch-card {{ border: 1px solid #ddd; border-radius: 8px; padding: 15px; margin: 10px 0; background-color: #fff3cd; }}
        .status-unhealthy {{ color: #dc3545; font-weight: bold; }}
        .metric {{ margin: 5px 0; }}
        .footer {{ padding: 20px; text-align: center; color: #666; font-size: 12px; }}
    </style>
</head>
<body>
    <div class='header'>
        <h1>⚠️ Branch Health Alert</h1>
        <p>{cafeName}</p>
    </div>
    <div class='content'>
        <p>The following branches require immediate attention:</p>
";

            foreach (var summary in summaries)
            {
                var branchName = branches.GetValueOrDefault(summary.BranchId, $"Branch {summary.BranchId}");
                body += $@"
        <div class='branch-card'>
            <h3>{branchName}</h3>
            <p class='status-unhealthy'>Status: {summary.OverallStatus}</p>
            <div class='metric'>Trend: {summary.Trend}</div>
            <div class='metric'>Unhealthy Days (next 30): {summary.UnhealthyDays}</div>
            <div class='metric'>Average Forecast Profit: ₱{summary.AvgForecastProfit:N2}/day</div>
            <div class='metric'>Baseline Profit: ₱{summary.BaselineProfit:N2}/day</div>
            <div class='metric'>Performance: {(summary.AvgForecastProfit / summary.BaselineProfit * 100):F1}% of baseline</div>
        </div>
";
            }

            body += $@"
        <p style='margin-top: 20px;'><strong>Recommended Actions:</strong></p>
        <ul>
            <li>Review operational expenses and identify cost-cutting opportunities</li>
            <li>Analyze waste patterns and implement reduction strategies</li>
            <li>Check inventory management and supplier costs</li>
            <li>Review pricing strategy and menu optimization</li>
            <li>Monitor staff productivity and scheduling</li>
        </ul>
        <p>Login to your Brewlytics dashboard for detailed analytics and recommendations.</p>
    </div>
    <div class='footer'>
        <p>This is an automated alert from Brewlytics AI Prediction System</p>
        <p>Generated on {DateTime.Now:MMMM dd, yyyy 'at' hh:mm tt}</p>
    </div>
</body>
</html>
";
            return body;
        }

        private string BuildDailySummaryEmailBody(string cafeName, List<BranchHealthSummary> summaries, Dictionary<int, string> branches)
        {
            var healthyCount = summaries.Count(s => s.OverallStatus == "Healthy");
            var almostUnhealthyCount = summaries.Count(s => s.OverallStatus == "Almost Unhealthy");
            var unhealthyCount = summaries.Count(s => s.OverallStatus == "Unhealthy");

            var body = $@"
<!DOCTYPE html>
<html>
<head>
    <style>
        body {{ font-family: Arial, sans-serif; line-height: 1.6; color: #333; }}
        .header {{ background-color: #007bff; color: white; padding: 20px; text-align: center; }}
        .content {{ padding: 20px; }}
        .summary-stats {{ display: flex; justify-content: space-around; margin: 20px 0; }}
        .stat-card {{ text-align: center; padding: 15px; border-radius: 8px; flex: 1; margin: 0 10px; }}
        .stat-healthy {{ background-color: #d4edda; color: #155724; }}
        .stat-warning {{ background-color: #fff3cd; color: #856404; }}
        .stat-danger {{ background-color: #f8d7da; color: #721c24; }}
        .branch-list {{ margin: 20px 0; }}
        .branch-item {{ padding: 10px; border-bottom: 1px solid #ddd; }}
        .footer {{ padding: 20px; text-align: center; color: #666; font-size: 12px; }}
    </style>
</head>
<body>
    <div class='header'>
        <h1>📊 Daily Branch Health Report</h1>
        <p>{cafeName}</p>
    </div>
    <div class='content'>
        <h2>Overall Summary</h2>
        <div class='summary-stats'>
            <div class='stat-card stat-healthy'>
                <h3>{healthyCount}</h3>
                <p>Healthy Branches</p>
            </div>
            <div class='stat-card stat-warning'>
                <h3>{almostUnhealthyCount}</h3>
                <p>Almost Unhealthy</p>
            </div>
            <div class='stat-card stat-danger'>
                <h3>{unhealthyCount}</h3>
                <p>Unhealthy Branches</p>
            </div>
        </div>

        <h2>Branch Details</h2>
        <div class='branch-list'>
";

            foreach (var summary in summaries.OrderByDescending(s => s.AvgForecastProfit))
            {
                var branchName = branches.GetValueOrDefault(summary.BranchId, $"Branch {summary.BranchId}");
                var statusIcon = summary.OverallStatus == "Healthy" ? "✅" : 
                                summary.OverallStatus == "Almost Unhealthy" ? "⚠️" : "🚨";
                
                body += $@"
            <div class='branch-item'>
                <strong>{statusIcon} {branchName}</strong> - {summary.OverallStatus} ({summary.Trend})
                <br>
                <small>Avg Forecast: ₱{summary.AvgForecastProfit:N2}/day | Baseline: ₱{summary.BaselineProfit:N2}/day | Healthy Days: {summary.HealthyDays}/30</small>
            </div>
";
            }

            body += $@"
        </div>
        <p style='margin-top: 20px;'>View detailed analytics and forecasts in your Brewlytics dashboard.</p>
    </div>
    <div class='footer'>
        <p>This is an automated report from Brewlytics AI Prediction System</p>
        <p>Generated on {DateTime.Now:MMMM dd, yyyy 'at' hh:mm tt}</p>
    </div>
</body>
</html>
";
            return body;
        }

        private async Task SendEmailAsync(string toEmail, string subject, string htmlBody)
        {
            var smtpHost = _configuration["Email:SmtpHost"] ?? "smtp.gmail.com";
            var smtpPort = int.Parse(_configuration["Email:SmtpPort"] ?? "587");
            var smtpUsername = _configuration["Email:Username"];
            var smtpPassword = _configuration["Email:Password"];
            var fromEmail = _configuration["Email:FromEmail"] ?? smtpUsername;
            var fromName = _configuration["Email:FromName"] ?? "Brewlytics AI";

            if (string.IsNullOrEmpty(smtpUsername) || string.IsNullOrEmpty(smtpPassword))
            {
                _logger.LogWarning("Email credentials not configured. Skipping email send.");
                return;
            }

            using var client = new SmtpClient(smtpHost, smtpPort)
            {
                EnableSsl = true,
                Credentials = new NetworkCredential(smtpUsername, smtpPassword)
            };

            var message = new MailMessage
            {
                From = new MailAddress(fromEmail, fromName),
                Subject = subject,
                Body = htmlBody,
                IsBodyHtml = true
            };

            message.To.Add(toEmail);

            await client.SendMailAsync(message);
        }
    }
}
