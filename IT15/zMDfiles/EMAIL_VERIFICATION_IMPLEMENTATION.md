# Email Verification & Auto-Approval Implementation

## Overview
Implemented a new registration flow with email verification and automatic account approval.

## Changes Made

### 1. Backend Changes

#### New Model: `EmailVerification`
- **File**: `Models/EmailVerification.cs`
- Stores verification codes with expiration
- Fields: Email, VerificationCode, IsVerified, CreatedAt, ExpiresAt, VerifiedAt

#### Auth Controller Updates
- **File**: `Controllers/Api/AuthController.cs`
- **New Endpoints**:
  - `POST /api/auth/send-verification` - Sends 6-digit code to email
  - `POST /api/auth/verify-email` - Verifies the code
- Email sending is currently logged to console (for development)
- Production: Configure SMTP settings in appsettings.json

#### Cafes Controller Updates
- **File**: `Controllers/Api/CafesController.cs`
- **Modified**: `POST /api/cafes/request`
  - Now requires pre-verified email
  - Creates cafe with `Status = "Active"` (was "Pending")
  - Creates owner user with `IsActive = true` (was false)
  - Creates subscription with `Status = "Active"` and sets StartDate/EndDate
  - No admin approval needed

#### DTOs
- **File**: `DTOs/UserDtos.cs`
- Added `SendVerificationDto` and `VerifyEmailDto`

#### Database Migration
- **File**: `Data/EfCoreMigrations/20260508085851_AddEmailVerificationTable.cs`
- Creates `EmailVerifications` table
- Applied successfully

### 2. Frontend Changes

#### New Route: Email Verification
- **File**: `frontend/src/routes/verify-email.tsx`
- Two-step process:
  1. Enter email → sends verification code
  2. Enter 6-digit code → verifies and redirects to registration
- Features: Resend code, change email

#### Updated Registration Page
- **File**: `frontend/src/routes/register.tsx`
- Removed email input field (uses verified email from query params)
- Displays verified email at top of form
- Redirects to `/verify-email` if no verified email
- Success message updated: "Account Created!" (was "Registration Submitted!")
- No longer mentions "pending approval"

#### Updated Platform Subscriptions Page
- **File**: `frontend/src/routes/platform.subscriptions.tsx`
- Added "Edit Dates" button for each subscription
- New dialog to edit StartDate and EndDate
- Dates are now functional and editable
- Shows "Not set" if dates are null

#### Updated Login Page
- **File**: `frontend/src/routes/login.tsx`
- "Create cafe account" link now points to `/verify-email` (was `/register`)

### 3. Database Schema
```sql
CREATE TABLE EmailVerifications (
    VerificationId INT PRIMARY KEY IDENTITY(1,1),
    Email NVARCHAR(MAX) NOT NULL,
    VerificationCode NVARCHAR(MAX) NOT NULL,
    IsVerified BIT NOT NULL DEFAULT 0,
    CreatedAt DATETIME2 NOT NULL,
    ExpiresAt DATETIME2 NOT NULL,
    VerifiedAt DATETIME2 NULL
)
```

## New Registration Flow

### User Journey
1. User visits `/verify-email`
2. Enters email address
3. Receives 6-digit verification code (currently logged to console)
4. Enters code to verify
5. Redirected to `/register` with verified email
6. Completes cafe registration (no email field)
7. Account is **immediately active** - can sign in right away
8. No admin approval needed

### Old Flow (for comparison)
1. User visits `/register`
2. Fills out form including email
3. Submits registration
4. Account status: **Pending**
5. Waits for Super Admin approval
6. Admin approves → account becomes active

## Configuration for Production

### Email Service Setup
Edit `Controllers/Api/AuthController.cs` and uncomment the SMTP code in `SendVerificationEmail()`.

Add to `appsettings.json`:
```json
{
  "Email": {
    "SmtpHost": "smtp.gmail.com",
    "SmtpPort": "587",
    "SmtpUser": "your-email@gmail.com",
    "SmtpPass": "your-app-password",
    "FromEmail": "noreply@brewlytics.com"
  }
}
```

Alternatively, integrate with:
- SendGrid
- AWS SES
- Mailgun
- Twilio SendGrid

## Testing

### Development Testing
1. Start the backend: `dotnet run`
2. Start the frontend: `cd frontend && npm run dev`
3. Navigate to `http://localhost:5173/verify-email`
4. Enter any email
5. Check console output for verification code
6. Enter the code
7. Complete registration
8. Sign in immediately

### Verification Code
- 6 digits (100000-999999)
- Expires in 15 minutes
- Can be resent
- One-time use only

## Platform Admin Features

### Subscription Management
- View all subscriptions at `/platform/subscriptions`
- Edit subscription dates using "Edit Dates" button
- Change subscription plans
- Dates are now functional (StartDate and EndDate)
- No more "Pending" status for new registrations

## Security Considerations

1. **Email Verification**: Ensures real email addresses
2. **Code Expiration**: 15-minute window
3. **One-time Use**: Codes can't be reused
4. **Rate Limiting**: Consider adding rate limiting to prevent abuse
5. **Password Hashing**: TODO - Currently passwords are stored in plain text

## Future Enhancements

1. Add rate limiting to verification endpoints
2. Implement password hashing (bcrypt/Argon2)
3. Add email templates with branding
4. Add "Forgot Password" flow
5. Add email change verification for existing users
6. Add SMS verification as alternative
7. Add CAPTCHA to prevent bot registrations

## Files Modified

### Backend
- `Models/EmailVerification.cs` (new)
- `Controllers/Api/AuthController.cs`
- `Controllers/Api/CafesController.cs`
- `DTOs/UserDtos.cs`
- `Data/CafeDbContext.cs`
- `Data/EfCoreMigrations/20260508085851_AddEmailVerificationTable.cs` (new)

### Frontend
- `frontend/src/routes/verify-email.tsx` (new)
- `frontend/src/routes/register.tsx`
- `frontend/src/routes/platform.subscriptions.tsx`
- `frontend/src/routes/login.tsx`

## Notes

- Email sending is currently logged to console for development
- Configure SMTP or email service for production
- Passwords are still stored in plain text (add hashing in production)
- Consider adding rate limiting to prevent abuse
- Verification codes expire after 15 minutes
