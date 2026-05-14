using IT15.Auth;
using IT15.Data;
using IT15.DTOs;
using IT15.Models;
using IT15.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace IT15.Controllers.Api
{
    [Route("api/[controller]")]
    [ApiController]
    public class AIPredictionsController : ControllerBase
    {
        private readonly CafeDbContext _db;
        private readonly SalesForecastService _forecastService;
        
        public AIPredictionsController(CafeDbContext db, SalesForecastService forecastService)
        {
            _db = db;
            _forecastService = forecastService;
        }

        [HttpGet]
        [RequireRole("SuperAdmin", "Owner", "Accountant")]
        public async Task<ActionResult<IEnumerable<AIPredictionResponseDto>>> GetAll()
        {
            var cur = HttpContext.GetCurrentUser()!;
            var q = _db.AIPredictions.AsNoTracking().AsQueryable();
            if (cur.Role != "SuperAdmin") q = q.Where(a => a.CafeId == cur.CafeId);
            var items = await q.ToListAsync();
            return Ok(items.Select(Map));
        }

        [HttpGet("{id}")]
        [RequireRole("SuperAdmin", "Owner", "Accountant")]
        public async Task<ActionResult<AIPredictionResponseDto>> Get(int id)
        {
            var cur = HttpContext.GetCurrentUser()!;
            var e = await _db.AIPredictions.FindAsync(id);
            if (e == null) return NotFound();
            if (cur.Role != "SuperAdmin" && e.CafeId != cur.CafeId) return Forbid();
            return Ok(Map(e));
        }

        [HttpPost]
        [RequireRole("SuperAdmin")]
        public async Task<ActionResult<AIPredictionResponseDto>> Create(AIPredictionCreateDto dto)
        {
            var e = new AIPrediction
            {
                CafeId = dto.CafeId, BranchId = dto.BranchId,
                ResultData = dto.ResultData, RiskScore = dto.RiskScore, GeneratedAt = DateTime.UtcNow
            };
            _db.AIPredictions.Add(e);
            await _db.SaveChangesAsync();
            return CreatedAtAction(nameof(Get), new { id = e.PredictionId }, Map(e));
        }

        [HttpPut("{id}")]
        [RequireRole("SuperAdmin")]
        public async Task<IActionResult> Update(int id, AIPredictionCreateDto dto)
        {
            var e = await _db.AIPredictions.FindAsync(id);
            if (e == null) return NotFound();
            e.CafeId = dto.CafeId; e.BranchId = dto.BranchId;
            e.ResultData = dto.ResultData; e.RiskScore = dto.RiskScore;
            await _db.SaveChangesAsync();
            return NoContent();
        }

        [HttpDelete("{id}")]
        [RequireRole("SuperAdmin")]
        public async Task<IActionResult> Delete(int id)
        {
            var e = await _db.AIPredictions.FindAsync(id);
            if (e == null) return NotFound();
            _db.AIPredictions.Remove(e);
            await _db.SaveChangesAsync();
            return NoContent();
        }

        /// <summary>
        /// Generate sales forecast using ML.NET Linear Regression
        /// </summary>
        /// <param name="branchId">Optional: Filter by specific branch</param>
        /// <param name="periods">Number of periods to forecast (default: 30)</param>
        /// <param name="aggregation">Aggregation period: "Daily" or "Monthly" (default: "Daily")</param>
        [HttpGet("forecast")]
        [RequireRole("SuperAdmin", "Owner", "Accountant")]
        public async Task<ActionResult<SalesForecastResponseDto>> GetSalesForecast(
            [FromQuery] int? branchId = null,
            [FromQuery] int periods = 30,
            [FromQuery] string aggregation = "Daily")
        {
            try
            {
                var currentUser = HttpContext.GetCurrentUser()!;
                
                // Validate aggregation parameter
                if (aggregation != "Daily" && aggregation != "Monthly")
                {
                    return BadRequest(new { error = "Aggregation must be 'Daily' or 'Monthly'" });
                }

                // Validate periods
                if (periods < 1 || periods > 365)
                {
                    return BadRequest(new { error = "Periods must be between 1 and 365" });
                }

                // Determine cafeId based on user role
                int? cafeId = currentUser.Role == "SuperAdmin" ? null : currentUser.CafeId;

                // If branchId is provided, verify user has access
                if (branchId.HasValue && currentUser.Role != "SuperAdmin")
                {
                    var branch = await _db.Branches.FindAsync(branchId.Value);
                    if (branch == null || branch.CafeId != currentUser.CafeId)
                    {
                        return Forbid();
                    }
                }

                // Generate forecast
                var forecast = await _forecastService.GenerateForecastAsync(
                    cafeId: cafeId,
                    branchId: branchId,
                    periodsToForecast: periods,
                    aggregationPeriod: aggregation);

                // Map to DTO
                var response = new SalesForecastResponseDto
                {
                    HistoricalData = forecast.HistoricalData.Select(h => new HistoricalDataPointDto
                    {
                        Date = h.Date,
                        ActualSales = h.Sales
                    }).ToList(),
                    Forecasts = forecast.Forecasts.Select(f => new ForecastResultDto
                    {
                        PeriodIndex = f.PeriodIndex,
                        Date = f.Date,
                        PredictedSales = f.PredictedSales
                    }).ToList(),
                    AggregationPeriod = forecast.AggregationPeriod,
                    TrainingDataStart = forecast.TrainingDataStart,
                    TrainingDataEnd = forecast.TrainingDataEnd,
                    TrainingDataPoints = forecast.TrainingDataPoints,
                    ModelQuality = forecast.ModelQuality,
                    GeneratedAt = forecast.GeneratedAt
                };

                return Ok(response);
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(new { error = ex.Message });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = "An error occurred while generating the forecast", details = ex.Message });
            }
        }

        private static AIPredictionResponseDto Map(AIPrediction e) => new()
        {
            PredictionId = e.PredictionId, CafeId = e.CafeId, BranchId = e.BranchId,
            ResultData = e.ResultData, RiskScore = e.RiskScore, GeneratedAt = e.GeneratedAt
        };
    }
}
