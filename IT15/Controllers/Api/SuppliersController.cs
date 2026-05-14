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
    public class SuppliersController : ControllerBase
    {
        private readonly CafeDbContext _db;
        public SuppliersController(CafeDbContext db) => _db = db;

        [HttpGet]
        [RequireRole("SuperAdmin", "Owner", "Manager")]
        public async Task<ActionResult<IEnumerable<SupplierResponseDto>>> GetAll()
        {
            var items = await _db.Suppliers
                .AsNoTracking()
                .Select(s => new Supplier
                {
                    SupplierId = s.SupplierId,
                    Name = s.Name,
                    PhoneNumber = s.PhoneNumber,
                    Email = s.Email,
                    Address = s.Address,
                    PaymentTerms = s.PaymentTerms,
                    Status = s.Status,
                    CreatedDate = s.CreatedDate,
                    Contact = s.Contact
                })
                .ToListAsync();
            return Ok(items.Select(Map));
        }

        [HttpGet("{id}")]
        [RequireRole("SuperAdmin", "Owner", "Manager")]
        public async Task<ActionResult<SupplierResponseDto>> Get(int id)
        {
            var e = await _db.Suppliers.FindAsync(id);
            if (e == null) return NotFound();
            return Ok(Map(e));
        }

        [HttpPost]
        [RequireRole("SuperAdmin", "Owner", "Manager")]
        public async Task<ActionResult<SupplierResponseDto>> Create(SupplierCreateDto dto)
        {
            var e = new Supplier
            {
                Name = dto.Name,
                PhoneNumber = dto.PhoneNumber,
                Email = dto.Email,
                Address = dto.Address,
                PaymentTerms = dto.PaymentTerms,
                Status = dto.Status ?? "Active",
                CreatedDate = DateTime.UtcNow,
                Contact = dto.PhoneNumber // For backward compatibility
            };
            _db.Suppliers.Add(e);
            await _db.SaveChangesAsync();
            return CreatedAtAction(nameof(Get), new { id = e.SupplierId }, Map(e));
        }

        [HttpPut("{id}")]
        [RequireRole("SuperAdmin", "Owner", "Manager")]
        public async Task<IActionResult> Update(int id, SupplierCreateDto dto)
        {
            var e = await _db.Suppliers.FindAsync(id);
            if (e == null) return NotFound();
            
            e.Name = dto.Name;
            e.PhoneNumber = dto.PhoneNumber;
            e.Email = dto.Email;
            e.Address = dto.Address;
            e.PaymentTerms = dto.PaymentTerms;
            e.Status = dto.Status;
            e.Contact = dto.PhoneNumber; // For backward compatibility
            
            await _db.SaveChangesAsync();
            return NoContent();
        }

        [HttpDelete("{id}")]
        [RequireRole("SuperAdmin", "Owner")]
        public async Task<IActionResult> Delete(int id)
        {
            var e = await _db.Suppliers.FindAsync(id);
            if (e == null) return NotFound();
            _db.Suppliers.Remove(e);
            try { await _db.SaveChangesAsync(); }
            catch (DbUpdateException) { return Conflict("Cannot delete: related records exist."); }
            return NoContent();
        }

        private static SupplierResponseDto Map(Supplier e) => new()
        {
            SupplierId = e.SupplierId,
            Name = e.Name,
            PhoneNumber = e.PhoneNumber,
            Email = e.Email,
            Address = e.Address,
            PaymentTerms = e.PaymentTerms,
            Status = e.Status,
            CreatedDate = e.CreatedDate,
            Contact = e.Contact
        };
    }
}
