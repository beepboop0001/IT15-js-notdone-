using IT15.Auth;
using IT15.Data;
using IT15.DTOs;
using IT15.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace IT15.Controllers.Api
{
    [Route("api/[controller]")]
    [ApiController]
    public class ReceiptsController : ControllerBase
    {
        private readonly CafeDbContext _db;
        public ReceiptsController(CafeDbContext db) => _db = db;

        [HttpGet]
        [RequireRole("SuperAdmin", "Owner", "Manager", "Cashier")]
        public async Task<ActionResult<IEnumerable<ReceiptResponseDto>>> GetAll()
        {
            var items = await _db.Receipts
                .AsNoTracking()
                .Select(r => new Receipt
                {
                    ReceiptId = r.ReceiptId,
                    OrderId = r.OrderId,
                    ReceiptNumber = r.ReceiptNumber,
                    IssuedAt = r.IssuedAt
                })
                .ToListAsync();
            return Ok(items.Select(Map));
        }

        [HttpGet("{id}")]
        [RequireRole("SuperAdmin", "Owner", "Manager", "Cashier")]
        public async Task<ActionResult<ReceiptResponseDto>> Get(int id)
        {
            var e = await _db.Receipts.FindAsync(id);
            if (e == null) return NotFound();
            return Ok(Map(e));
        }

        [HttpPost]
        [RequireRole("SuperAdmin", "Owner", "Manager", "Cashier")]
        public async Task<ActionResult<ReceiptResponseDto>> Create(ReceiptCreateDto dto)
        {
            var e = new Receipt { OrderId = dto.OrderId, ReceiptNumber = dto.ReceiptNumber, IssuedAt = DateTime.UtcNow };
            _db.Receipts.Add(e);
            await _db.SaveChangesAsync();
            return CreatedAtAction(nameof(Get), new { id = e.ReceiptId }, Map(e));
        }

        [HttpPut("{id}")]
        [RequireRole("SuperAdmin", "Owner", "Manager")]
        public async Task<IActionResult> Update(int id, ReceiptCreateDto dto)
        {
            var e = await _db.Receipts.FindAsync(id);
            if (e == null) return NotFound();
            e.OrderId = dto.OrderId; e.ReceiptNumber = dto.ReceiptNumber;
            await _db.SaveChangesAsync();
            return NoContent();
        }

        [HttpDelete("{id}")]
        [RequireRole("SuperAdmin", "Owner")]
        public async Task<IActionResult> Delete(int id)
        {
            var e = await _db.Receipts.FindAsync(id);
            if (e == null) return NotFound();
            _db.Receipts.Remove(e);
            await _db.SaveChangesAsync();
            return NoContent();
        }

        private static ReceiptResponseDto Map(Receipt e) => new()
        {
            ReceiptId = e.ReceiptId, OrderId = e.OrderId,
            ReceiptNumber = e.ReceiptNumber, IssuedAt = e.IssuedAt
        };
    }
}
