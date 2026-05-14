using IT15.Data;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Text.Json;

namespace IT15.Controllers.Api
{
    [Route("api/[controller]")]
    [ApiController]
    public class PayMongoWebhookController : ControllerBase
    {
        private readonly CafeDbContext _db;

        public PayMongoWebhookController(CafeDbContext db)
        {
            _db = db;
        }

        [HttpPost]
        public async Task<IActionResult> HandleWebhook([FromBody] JsonElement payload)
        {
            try
            {
                var type = payload.GetProperty("data").GetProperty("attributes").GetProperty("type").GetString();

                if (type == "checkout_session.payment.paid")
                {
                    var attributes = payload.GetProperty("data").GetProperty("attributes").GetProperty("data").GetProperty("attributes");
                    
                    string? email = null;
                    if (attributes.TryGetProperty("billing", out var billing) && billing.TryGetProperty("email", out var emailProp))
                    {
                        email = emailProp.GetString();
                    }
                    else if (attributes.TryGetProperty("customer_email", out var custEmailProp))
                    {
                        email = custEmailProp.GetString();
                    }

                    if (!string.IsNullOrEmpty(email))
                    {
                        var user = await _db.Users
                            .Include(u => u.Cafe)
                            .ThenInclude(c => c.Subscriptions)
                            .FirstOrDefaultAsync(u => u.Email == email);

                        if (user?.Cafe != null)
                        {
                            user.Cafe.Status = "Active";

                            var subscription = user.Cafe.Subscriptions
                                .OrderByDescending(s => s.SubscriptionId)
                                .FirstOrDefault();

                            if (subscription != null)
                            {
                                subscription.Status = "Active";
                                subscription.StartDate = DateTime.UtcNow;
                                subscription.EndDate = DateTime.UtcNow.AddDays(30);
                            }

                            await _db.SaveChangesAsync();
                        }
                    }
                }

                return Ok();
            }
            catch
            {
                return Ok();
            }
        }
    }
}
