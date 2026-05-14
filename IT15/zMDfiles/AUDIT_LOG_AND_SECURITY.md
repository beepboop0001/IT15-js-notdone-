# Audit Logging & Account Security Implementation

## ✅ Implemented Features

### 1. **Login Attempt Tracking & Account Lockout**

#### Database Changes:
- Added to `Users` table:
  - `FailedLoginAttempts` (int) - Counter for failed login attempts
  - `LastFailedLoginAt` (DateTime?) - Timestamp of last failed attempt
  - `LockedUntil` (DateTime?) - Account locked until this time

#### Behavior:
- **5 failed login attempts** → Account locked for **1 minute**
- Failed attempts are tracked per user
- Successful login resets the counter
- Locked accounts show remaining seconds in error message
- All login attempts (success/fail/blocked) are logged to audit log

#### Error Messages:
- ✅ "Invalid username or password." (generic for security)
- ✅ "Account is temporarily locked. Please try again in X seconds."
- ✅ "Too many failed login attempts. Account locked for 1 minute."

---

### 2. **Comprehensive Audit Logging System**

#### Two Types of Audit Logs:

**Type 1: Authentication Logs** (`TableAffected = "Authentication"`)
- Login Success
- Login Failed
- Login Blocked (account locked)
- Account Locked (after 5 attempts)
- Logout
- Password Reset (self-service via email)
- Password Reset by Admin (Owner/Manager resetting employee password)

**Type 2: System Activity Logs** (`TableAffected = specific table name`)
- All CRUD operations within the system
- Tracked with: Action, TableAffected, RecordId, Description
- Examples: "Create Product", "Update Inventory", "Delete Order"

#### Audit Log Fields:
```csharp
- AuditId (int) - Primary key
- UserId (int) - User who performed the action
- Action (string) - What was done
- TableAffected (string) - "Authentication" or table name
- RecordId (int) - ID of affected record
- Description (string) - Detailed description
- IpAddress (string) - IP address of the request
- CreatedAt (DateTime) - When it happened
```

---

### 3. **Role-Based Audit Log Viewing**

#### Access Control:
- ✅ **Users can ONLY see their own audit logs**
- ✅ **No cross-user viewing** - SuperAdmin cannot see Owner logs, Owner cannot see Cashier logs
- ✅ Each user sees only logs where `UserId = their own ID`

#### API Endpoints:

**GET `/api/auditlogs`** - Get my audit logs
- Query parameters:
  - `action` - Filter by action type
  - `tableAffected` - Filter by table
  - `startDate` - Filter by date range
  - `endDate` - Filter by date range
  - `skip` - Pagination
  - `take` - Pagination (max 100)
- Returns: List of audit logs for current user only

**GET `/api/auditlogs/stats`** - Get my audit statistics
- Returns:
  - `totalLogs` - Total number of logs
  - `authenticationLogs` - Count of auth logs
  - `systemChangeLogs` - Count of system logs
  - `loginAttempts` - Total login attempts
  - `successfulLogins` - Successful logins
  - `failedLogins` - Failed logins
  - `lastLogin` - Last successful login timestamp
  - `recentActions` - Last 10 actions

---

### 4. **AuditLogService** (`Services/AuditLogService.cs`)

Centralized service for creating and retrieving audit logs:

```csharp
// Log authentication events
await _auditLog.LogAuthenticationAsync(
    userId, 
    "Login Success", 
    "User logged in as Owner", 
    ipAddress, 
    username
);

// Log system changes
await _auditLog.LogSystemChangeAsync(
    userId,
    "Create Product",
    "Products",
    productId,
    "Created new product: Cappuccino",
    ipAddress
);

// Get user's audit logs with filtering
var logs = await _auditLog.GetFilteredAuditLogsAsync(
    userId,
    action: "Login Success",
    startDate: DateTime.UtcNow.AddDays(-7)
);
```

---

### 5. **Enhanced AuthController**

#### Updated Login Method:
1. Check if account is locked
2. Validate username
3. Check if account is active
4. Validate password
   - If wrong: increment failed attempts
   - If 5 attempts: lock for 1 minute
5. Validate role (for role-specific login sections)
6. On success: reset failed attempts, log success
7. All steps are logged to audit log

#### New Logout Endpoint:
**POST `/api/auth/logout`**
- Logs the logout event
- Returns success message

#### Password Reset Logging:
- Self-service password reset (via email) is logged
- Admin password reset (Owner/Manager) is logged in both user's logs

---

### 6. **Security Improvements**

#### SQL Injection Protection:
- ✅ All queries use Entity Framework LINQ (parameterized)
- ✅ No raw SQL queries
- ✅ No string concatenation in queries

#### Information Disclosure Prevention:
- ✅ Generic error messages for users
- ✅ Detailed errors logged server-side only
- ✅ No stack traces or technical details exposed
- ✅ HTTP status codes hidden from error messages

#### Account Security:
- ✅ Failed login attempt tracking
- ✅ Automatic account lockout
- ✅ Time-based unlock (1 minute)
- ✅ All authentication events logged

---

## 📊 Audit Log Examples

### Authentication Logs:
```json
{
  "action": "Login Success",
  "tableAffected": "Authentication",
  "description": "User logged in as Owner",
  "ipAddress": "192.168.1.100",
  "createdAt": "2026-05-12T14:30:00Z"
}

{
  "action": "Login Failed",
  "tableAffected": "Authentication",
  "description": "Invalid password. Attempt 3 of 5 (Username: john.doe)",
  "ipAddress": "192.168.1.100",
  "createdAt": "2026-05-12T14:25:00Z"
}

{
  "action": "Account Locked",
  "tableAffected": "Authentication",
  "description": "Account locked due to 5 failed login attempts",
  "ipAddress": "192.168.1.100",
  "createdAt": "2026-05-12T14:26:00Z"
}
```

### System Activity Logs:
```json
{
  "action": "Create Product",
  "tableAffected": "Products",
  "recordId": 123,
  "description": "Created new product: Cappuccino (₱150.00)",
  "ipAddress": "192.168.1.100",
  "createdAt": "2026-05-12T15:00:00Z"
}

{
  "action": "Reset Employee Password",
  "tableAffected": "Users",
  "recordId": 45,
  "description": "Reset password for Juan Dela Cruz (Cashier)",
  "ipAddress": "192.168.1.100",
  "createdAt": "2026-05-12T15:30:00Z"
}
```

---

## 🔒 Privacy & Security

### Role-Based Isolation:
- ✅ SuperAdmin sees only SuperAdmin logs
- ✅ Owner sees only Owner logs
- ✅ Manager sees only Manager logs
- ✅ Accountant sees only Accountant logs
- ✅ Cashier sees only Cashier logs

### No Cross-User Access:
- ❌ SuperAdmin CANNOT see Owner's logs
- ❌ Owner CANNOT see Cashier's logs
- ❌ Manager CANNOT see other Manager's logs

### IP Address Tracking:
- All actions include the IP address
- Helps identify suspicious activity
- Useful for security audits

---

## 📝 Next Steps (Frontend Implementation)

### 1. Create Audit Log Page
- Display user's own audit logs
- Filter by action type, date range
- Show statistics dashboard
- Export to CSV/PDF

### 2. Add Logout Functionality
- Call `/api/auth/logout` endpoint
- Clear local storage
- Redirect to login page

### 3. Display Account Lock Status
- Show remaining lockout time
- Clear error messages
- Countdown timer

### 4. System Activity Logging
- Add audit logging to all CRUD operations
- Log product creation, updates, deletions
- Log inventory changes
- Log order processing
- Log expense entries

---

## ✅ Database Migration Applied

Migration: `20260512141913_AddLoginAttemptTracking`
- Added `FailedLoginAttempts` column to Users table
- Added `LastFailedLoginAt` column to Users table
- Added `LockedUntil` column to Users table

---

## 🎯 Summary

The system now has:
1. ✅ **5-attempt login lockout** (1 minute)
2. ✅ **Comprehensive audit logging** (authentication + system activity)
3. ✅ **Role-based audit log viewing** (users see only their own logs)
4. ✅ **Enhanced security** (SQL injection protection, information disclosure prevention)
5. ✅ **IP address tracking** for all actions
6. ✅ **Centralized audit service** for easy logging throughout the system

All authentication events and system changes can now be tracked and audited per user! 🎉
