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
    public class UsersController : ControllerBase
    {
        private readonly CafeDbContext _db;
        public UsersController(CafeDbContext db) => _db = db;

        private static readonly string[] ValidRoles = { "SuperAdmin", "Owner", "Manager", "Cashier", "Accountant" };

        /// <summary>Get all users. SuperAdmin sees all; Owner sees own cafe; Manager sees own branch.</summary>
        [HttpGet]
        [RequireRole("SuperAdmin", "Owner", "Manager")]
        public async Task<ActionResult<IEnumerable<UserResponseDto>>> GetAll()
        {
            var cur = HttpContext.GetCurrentUser()!;
            var q = _db.Users.AsNoTracking().AsQueryable();

            if (cur.Role == "Owner")
                q = q.Where(u => u.CafeId == cur.CafeId);
            else if (cur.Role == "Manager")
                q = q.Where(u => u.CafeId == cur.CafeId && u.BranchId == cur.BranchId);

            var items = await q.ToListAsync();
            return Ok(items.Select(MapUser));
        }

        [HttpGet("{id}")]
        [RequireRole("SuperAdmin", "Owner", "Manager")]
        public async Task<ActionResult<UserResponseDto>> Get(int id)
        {
            var cur = HttpContext.GetCurrentUser()!;
            var e = await _db.Users.FindAsync(id);
            if (e == null) return NotFound();
            if (cur.Role == "Owner" && e.CafeId != cur.CafeId) return Forbid();
            if (cur.Role == "Manager" && (e.CafeId != cur.CafeId || e.BranchId != cur.BranchId)) return Forbid();
            return Ok(MapUser(e));
        }

        /// <summary>Check employee limit for a cafe's active subscription.</summary>
        [HttpGet("employee-limit")]
        [RequireRole("Owner", "Manager")]
        public async Task<ActionResult<EmployeeLimitDto>> GetEmployeeLimit()
        {
            var cur = HttpContext.GetCurrentUser()!;
            if (cur.CafeId == null) return BadRequest(new { error = "User not associated with a cafe." });

            var activeSub = await _db.Subscriptions
                .Include(s => s.SubscriptionPlan)
                .FirstOrDefaultAsync(s => s.CafeId == cur.CafeId && s.Status == "Active");

            if (activeSub == null)
                return BadRequest(new { error = "No active subscription found." });

            var currentCount = await _db.Users.CountAsync(u => u.CafeId == cur.CafeId && u.Role != "Owner" && u.IsActive);
            return Ok(new EmployeeLimitDto
            {
                CurrentEmployees = currentCount,
                MaxEmployees = activeSub.SubscriptionPlan.MaxEmployees
            });
        }

        /// <summary>Owner creates a Manager (must assign to a branch).</summary>
        [HttpPost("manager")]
        [RequireRole("Owner")]
        public async Task<ActionResult<UserResponseDto>> CreateManager(CreateManagerDto dto)
        {
            var cur = HttpContext.GetCurrentUser()!;
            if (cur.CafeId == null) return BadRequest(new { error = "Owner not associated with a cafe." });

            // Check employee limit
            var limitCheck = await CheckEmployeeLimit(cur.CafeId.Value);
            if (limitCheck != null) return limitCheck;

            // Verify branch belongs to this cafe
            var branch = await _db.Branches.FindAsync(dto.BranchId);
            if (branch == null || branch.CafeId != cur.CafeId)
                return BadRequest(new { error = "Branch not found or does not belong to your cafe." });

            if (await _db.Users.AnyAsync(u => u.Username == dto.Username))
                return Conflict(new { error = "Username already taken." });

            var mgr = new Users
            {
                CafeId = cur.CafeId, BranchId = dto.BranchId,
                Name = dto.Name, Role = "Manager",
                Username = dto.Username, Password = PasswordHasher.HashPassword(dto.Password),
                FirstName = dto.FirstName, LastName = dto.LastName,
                Age = dto.Age, Sex = dto.Sex, Address = dto.Address,
                Email = dto.Email, Phone = dto.Phone,
                IsActive = true, CreatedBy = cur.UserId,
                MustChangePassword = true, // Force password change on first login
                CreatedAt = DateTime.UtcNow
            };
            _db.Users.Add(mgr);
            await _db.SaveChangesAsync();

            // Update branch manager reference
            branch.ManagerId = mgr.UserId;
            branch.ManagerName = mgr.Name;
            await _db.SaveChangesAsync();

            return CreatedAtAction(nameof(Get), new { id = mgr.UserId }, MapUser(mgr));
        }

        /// <summary>Manager creates a Cashier for their assigned branch.</summary>
        [HttpPost("cashier")]
        [RequireRole("Manager")]
        public async Task<ActionResult<UserResponseDto>> CreateCashier(CreateCashierDto dto)
        {
            var cur = HttpContext.GetCurrentUser()!;
            if (cur.CafeId == null || cur.BranchId == null)
                return BadRequest(new { error = "Manager not assigned to a cafe/branch." });

            var limitCheck = await CheckEmployeeLimit(cur.CafeId.Value);
            if (limitCheck != null) return limitCheck;

            if (await _db.Users.AnyAsync(u => u.Username == dto.Username))
                return Conflict(new { error = "Username already taken." });

            var cashier = new Users
            {
                CafeId = cur.CafeId, BranchId = cur.BranchId,
                Name = dto.Name, Role = "Cashier",
                Username = dto.Username, Password = PasswordHasher.HashPassword(dto.Password),
                FirstName = dto.FirstName, LastName = dto.LastName,
                Age = dto.Age, Sex = dto.Sex, Address = dto.Address,
                Email = dto.Email, Phone = dto.Phone,
                IsActive = true, CreatedBy = cur.UserId,
                MustChangePassword = true, // Force password change on first login
                CreatedAt = DateTime.UtcNow
            };
            _db.Users.Add(cashier);
            await _db.SaveChangesAsync();
            return CreatedAtAction(nameof(Get), new { id = cashier.UserId }, MapUser(cashier));
        }

        /// <summary>Owner creates an Accountant (cafe-wide access, no branch assignment).</summary>
        [HttpPost("accountant")]
        [RequireRole("Owner")]
        public async Task<ActionResult<UserResponseDto>> CreateAccountant(CreateAccountantDto dto)
        {
            var cur = HttpContext.GetCurrentUser()!;
            if (cur.CafeId == null) return BadRequest(new { error = "Owner not associated with a cafe." });

            var limitCheck = await CheckEmployeeLimit(cur.CafeId.Value);
            if (limitCheck != null) return limitCheck;

            if (await _db.Users.AnyAsync(u => u.Username == dto.Username))
                return Conflict(new { error = "Username already taken." });

            var acct = new Users
            {
                CafeId = cur.CafeId, BranchId = null,
                Name = dto.Name, Role = "Accountant",
                Username = dto.Username, Password = PasswordHasher.HashPassword(dto.Password),
                FirstName = dto.FirstName, LastName = dto.LastName,
                Age = dto.Age, Sex = dto.Sex, Address = dto.Address,
                Email = dto.Email, Phone = dto.Phone,
                IsActive = true, CreatedBy = cur.UserId,
                MustChangePassword = true, // Force password change on first login
                CreatedAt = DateTime.UtcNow
            };
            _db.Users.Add(acct);
            await _db.SaveChangesAsync();
            return CreatedAtAction(nameof(Get), new { id = acct.UserId }, MapUser(acct));
        }

        /// <summary>Generic create — SuperAdmin only.</summary>
        [HttpPost]
        [RequireRole("SuperAdmin", "Owner")]
        public async Task<ActionResult<UserResponseDto>> Create(UserCreateDto dto)
        {
            var cur = HttpContext.GetCurrentUser()!;
            
            if (!ValidRoles.Contains(dto.Role))
                return BadRequest(new { error = $"Invalid role. Valid roles: {string.Join(", ", ValidRoles)}" });

            if (await _db.Users.AnyAsync(u => u.Username == dto.Username))
                return Conflict(new { error = "Username already taken." });

            // Owner can only create for their cafe
            if (cur.Role == "Owner" && dto.CafeId != cur.CafeId)
                return Forbid();

            // If creating a Manager, verify branch exists and belongs to cafe
            if (dto.Role == "Manager" && dto.BranchId.HasValue)
            {
                var branch = await _db.Branches.FindAsync(dto.BranchId.Value);
                if (branch == null || (cur.Role == "Owner" && branch.CafeId != cur.CafeId))
                    return BadRequest(new { error = "Branch not found or does not belong to your cafe." });
            }

            var e = new Users
            {
                CafeId = dto.CafeId, BranchId = dto.BranchId,
                Name = dto.Name, Role = dto.Role,
                Username = dto.Username, Password = PasswordHasher.HashPassword(dto.Password),
                FirstName = dto.FirstName, LastName = dto.LastName,
                Age = dto.Age, Sex = dto.Sex, Address = dto.Address,
                Email = dto.Email, Phone = dto.Phone,
                IsActive = true, CreatedBy = cur.UserId, CreatedAt = DateTime.UtcNow
            };
            _db.Users.Add(e);
            await _db.SaveChangesAsync();

            // If Manager, update branch's ManagerId
            if (dto.Role == "Manager" && dto.BranchId.HasValue)
            {
                var branch = await _db.Branches.FindAsync(dto.BranchId.Value);
                if (branch != null)
                {
                    branch.ManagerId = e.UserId;
                    branch.ManagerName = e.Name;
                    await _db.SaveChangesAsync();
                }
            }

            // Audit log
            _db.AuditLogs.Add(new AuditLog
            {
                UserId = cur.UserId,
                Action = "CREATE",
                TableAffected = "Users",
                RecordId = e.UserId,
                Description = $"Created {dto.Role} account: {dto.Name} ({dto.Username})",
                IpAddress = HttpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown",
                CreatedAt = DateTime.UtcNow
            });
            await _db.SaveChangesAsync();

            return CreatedAtAction(nameof(Get), new { id = e.UserId }, MapUser(e));
        }

        [HttpPut("{id}")]
        [RequireRole("SuperAdmin", "Owner")]
        public async Task<IActionResult> Update(int id, UserCreateDto dto)
        {
            var cur = HttpContext.GetCurrentUser()!;
            var e = await _db.Users.FindAsync(id);
            if (e == null) return NotFound();
            if (cur.Role == "Owner" && e.CafeId != cur.CafeId) return Forbid();

            var wasActive = e.IsActive;
            var oldBranchId = e.BranchId;
            
            e.Name = dto.Name;
            e.FirstName = dto.FirstName;
            e.LastName = dto.LastName;
            e.Age = dto.Age;
            e.Sex = dto.Sex;
            e.Address = dto.Address;
            e.Email = dto.Email;
            e.Phone = dto.Phone;
            if (!string.IsNullOrEmpty(dto.Password)) e.Password = PasswordHasher.HashPassword(dto.Password);
            
            // Owner can update BranchId (for reassignment)
            if (cur.Role == "Owner")
            {
                // Verify new branch belongs to owner's cafe
                if (dto.BranchId.HasValue)
                {
                    var branch = await _db.Branches.FindAsync(dto.BranchId.Value);
                    if (branch == null || branch.CafeId != cur.CafeId)
                        return BadRequest(new { error = "Branch not found or does not belong to your cafe." });
                }
                e.BranchId = dto.BranchId;
            }
            
            // Role and CafeId changes only by SuperAdmin
            if (cur.Role == "SuperAdmin")
            {
                e.CafeId = dto.CafeId;
                e.BranchId = dto.BranchId;
                e.Role = dto.Role;
                e.Username = dto.Username;
            }
            
            await _db.SaveChangesAsync();

            // Audit log for deactivation/activation
            if (wasActive != e.IsActive)
            {
                _db.AuditLogs.Add(new AuditLog
                {
                    UserId = cur.UserId,
                    Action = e.IsActive ? "ACTIVATE" : "DEACTIVATE",
                    TableAffected = "Users",
                    RecordId = e.UserId,
                    Description = $"{(e.IsActive ? "Activated" : "Deactivated")} user: {e.Name} ({e.Username})",
                    IpAddress = HttpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown",
                    CreatedAt = DateTime.UtcNow
                });
                await _db.SaveChangesAsync();
            }

            // Audit log for branch reassignment
            if (oldBranchId != e.BranchId)
            {
                var oldBranch = oldBranchId.HasValue ? await _db.Branches.FindAsync(oldBranchId.Value) : null;
                var newBranch = e.BranchId.HasValue ? await _db.Branches.FindAsync(e.BranchId.Value) : null;
                
                _db.AuditLogs.Add(new AuditLog
                {
                    UserId = cur.UserId,
                    Action = "REASSIGN",
                    TableAffected = "Users",
                    RecordId = e.UserId,
                    Description = $"Reassigned {e.Name} from {oldBranch?.Name ?? "None"} to {newBranch?.Name ?? "None"}",
                    IpAddress = HttpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown",
                    CreatedAt = DateTime.UtcNow
                });
                await _db.SaveChangesAsync();
            }

            return NoContent();
        }

        [HttpDelete("{id}")]
        [RequireRole("SuperAdmin", "Owner")]
        public async Task<IActionResult> Delete(int id)
        {
            var cur = HttpContext.GetCurrentUser()!;
            var e = await _db.Users.FindAsync(id);
            if (e == null) return NotFound();
            if (cur.Role == "Owner" && e.CafeId != cur.CafeId) return Forbid();
            _db.Users.Remove(e);
            try { await _db.SaveChangesAsync(); }
            catch (DbUpdateException) { return Conflict("Cannot delete: related records exist."); }
            return NoContent();
        }

        private async Task<ActionResult?> CheckEmployeeLimit(int cafeId)
        {
            var sub = await _db.Subscriptions.Include(s => s.SubscriptionPlan)
                .FirstOrDefaultAsync(s => s.CafeId == cafeId && s.Status == "Active");
            if (sub == null) return BadRequest(new { error = "No active subscription." });
            var count = await _db.Users.CountAsync(u => u.CafeId == cafeId && u.Role != "Owner" && u.IsActive);
            if (count >= sub.SubscriptionPlan.MaxEmployees)
                return new ObjectResult(new { error = "Employee limit reached for your subscription plan." }) { StatusCode = 403 };
            return null;
        }

        /// <summary>
        /// Deactivate a user with reason and date tracking.
        /// </summary>
        [HttpPut("{id}/deactivate")]
        [RequireRole("Owner", "Manager")]
        public async Task<ActionResult> DeactivateUser(int id, [FromBody] DeactivateUserDto dto)
        {
            var cur = HttpContext.GetCurrentUser()!;
            var user = await _db.Users.FindAsync(id);
            
            if (user == null) return NotFound();
            if (cur.Role == "Owner" && user.CafeId != cur.CafeId) return Forbid();
            if (cur.Role == "Manager" && (user.CafeId != cur.CafeId || user.BranchId != cur.BranchId)) return Forbid();
            
            user.IsActive = false;
            user.DeactivatedAt = DateTime.UtcNow;
            user.DeactivationReason = dto.Reason;

            // If deactivating a Manager, clear the branch's ManagerId
            if (user.Role == "Manager" && user.BranchId.HasValue)
            {
                var branch = await _db.Branches.FindAsync(user.BranchId.Value);
                if (branch != null && branch.ManagerId == user.UserId)
                {
                    branch.ManagerId = null;
                    branch.ManagerName = null;
                }
            }
            
            await _db.SaveChangesAsync();
            return Ok(new { message = "User deactivated successfully." });
        }

        /// <summary>
        /// Reactivate a user (clears deactivation info).
        /// </summary>
        [HttpPut("{id}/activate")]
        [RequireRole("Owner", "Manager")]
        public async Task<ActionResult> ActivateUser(int id)
        {
            var cur = HttpContext.GetCurrentUser()!;
            var user = await _db.Users.FindAsync(id);
            
            if (user == null) return NotFound();
            if (cur.Role == "Owner" && user.CafeId != cur.CafeId) return Forbid();
            if (cur.Role == "Manager" && (user.CafeId != cur.CafeId || user.BranchId != cur.BranchId)) return Forbid();
            
            user.IsActive = true;
            user.DeactivatedAt = null;
            user.DeactivationReason = null;

            // If reactivating a Manager, restore the branch's ManagerId
            if (user.Role == "Manager" && user.BranchId.HasValue)
            {
                var branch = await _db.Branches.FindAsync(user.BranchId.Value);
                if (branch != null)
                {
                    branch.ManagerId = user.UserId;
                    branch.ManagerName = user.Name;
                }
            }
            
            await _db.SaveChangesAsync();
            return Ok(new { message = "User activated successfully." });
        }

        private static UserResponseDto MapUser(Users e) => new()
        {
            UserId = e.UserId, CafeId = e.CafeId, BranchId = e.BranchId,
            Name = e.Name, Role = e.Role, Username = e.Username,
            FirstName = e.FirstName, LastName = e.LastName,
            Age = e.Age, Sex = e.Sex, Address = e.Address,
            Email = e.Email, Phone = e.Phone, IsActive = e.IsActive,
            DeactivatedAt = e.DeactivatedAt, DeactivationReason = e.DeactivationReason,
            CreatedBy = e.CreatedBy, CreatedAt = e.CreatedAt
        };
    }
}
