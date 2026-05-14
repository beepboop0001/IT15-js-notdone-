# Employee Account Form Enhancement

## Overview
Enhanced the employee and accountant account creation forms to collect complete personal information as required by cafe owners for their employee records.

## Changes Made

### Backend Updates

#### 1. Database Schema (Models/Users.cs)
Added new fields to the Users model:
- `FirstName` (string, nullable)
- `LastName` (string, nullable)
- `Age` (int, nullable)
- `Sex` (string, nullable)
- `Address` (string, nullable)

#### 2. DTOs (DTOs/UserDtos.cs)
Updated all relevant DTOs to include the new fields:
- `UserResponseDto` - includes all new fields in responses
- `UserCreateDto` - accepts all new fields for creation
- `CreateManagerDto` - includes new fields for manager creation
- `CreateCashierDto` - includes new fields for cashier creation
- `CreateAccountantDto` - includes new fields for accountant creation

#### 3. Controller (Controllers/Api/UsersController.cs)
Updated all user creation and update methods to handle new fields:
- `CreateManager()` - stores personal information
- `CreateCashier()` - stores personal information
- `CreateAccountant()` - stores personal information
- `Create()` - generic creation with personal information
- `Update()` - updates personal information
- `MapUser()` - includes new fields in response mapping

#### 4. Database Migration
Created migration: `20260512113128_AddEmployeePersonalInformationAndFixSupplierOrders`
- Adds 5 new columns to Users table
- Fixed supplier order constraint issues with conditional SQL

### Frontend Updates

#### 1. Employee Form (frontend/src/routes/admin.employees.tsx)
Enhanced the EmployeeCreator component with:

**Personal Information Section:**
- First Name (required, text input)
- Last Name (required, text input)
- Age (required, 2 digits max, 18-99 validation)
- Sex (required, dropdown: Male/Female only)
- Address (required, text input)

**Contact Information Section:**
- Phone Number (required, exactly 11 digits, numeric only)
- Email Address (required, email validation)

**Account Credentials Section:**
- Username (required)
- Password (required, minimum 6 characters)

**Branch Assignment Section:**
- Branch selection (required for employees)

**Validation Rules:**
- Phone: Exactly 11 digits (Philippine format)
- Age: 2 digits, must be 18-99
- Sex: Dropdown selection only (Male/Female)
- All fields are required (no optional fields)
- Real-time character counting for phone number
- Input masking to prevent invalid characters

#### 2. Accountant Form (frontend/src/routes/admin.accountant.tsx)
Applied the same enhanced form structure:
- Same personal information fields
- Same contact information fields
- Same account credentials fields
- No branch assignment (accountants are cafe-wide)
- Same validation rules

### Form Features

**User Experience:**
- Organized into logical sections with headers
- 2-column grid layout for better space utilization
- Real-time validation feedback
- Character counters for limited fields (phone, age)
- Input masking prevents invalid data entry
- Scrollable dialog for smaller screens
- Clear placeholder examples
- Helper text for validation requirements

**Data Integrity:**
- Frontend validation before submission
- Backend validation in controller
- Type-safe DTOs
- Database constraints
- Proper error handling and user feedback

## API Changes

### Request Format (POST /users)
```json
{
  "cafeId": 1,
  "branchId": 2,
  "name": "Juan Dela Cruz",
  "firstName": "Juan",
  "lastName": "Dela Cruz",
  "age": 25,
  "sex": "Male",
  "address": "123 Main St, Barangay, City, Province",
  "phone": "09123456789",
  "email": "juan.delacruz@email.com",
  "username": "juan.delacruz",
  "password": "password123",
  "role": "Cashier"
}
```

### Response Format (UserResponseDto)
```json
{
  "userId": 1,
  "cafeId": 1,
  "branchId": 2,
  "name": "Juan Dela Cruz",
  "firstName": "Juan",
  "lastName": "Dela Cruz",
  "age": 25,
  "sex": "Male",
  "address": "123 Main St, Barangay, City, Province",
  "phone": "09123456789",
  "email": "juan.delacruz@email.com",
  "username": "juan.delacruz",
  "role": "Cashier",
  "isActive": true,
  "createdAt": "2026-05-12T11:30:00Z"
}
```

## Validation Rules

### Phone Number
- Must be exactly 11 digits
- Numeric characters only
- Philippine mobile format (e.g., 09123456789)
- Real-time character counting
- Input masking prevents non-numeric entry

### Age
- Must be 2 digits
- Range: 18-99 years
- Numeric only
- Required for employment eligibility

### Sex
- Dropdown selection only
- Options: Male, Female
- No free-text entry

### Name Fields
- First Name: Required, text
- Last Name: Required, text
- Full Name: Auto-generated from first + last name

### Address
- Required, text
- Expected format: Street, Barangay, City, Province

### Email
- Required
- Standard email validation
- Must be valid email format

### Username & Password
- Username: Required, unique
- Password: Required, minimum 6 characters

## Files Modified

### Backend
- `Models/Users.cs`
- `DTOs/UserDtos.cs`
- `Controllers/Api/UsersController.cs`
- `Data/EfCoreMigrations/20260512113128_AddEmployeePersonalInformationAndFixSupplierOrders.cs`

### Frontend
- `frontend/src/routes/admin.employees.tsx`
- `frontend/src/routes/admin.accountant.tsx`

## Testing Checklist

- [ ] Create new employee with all fields
- [ ] Verify phone number validation (11 digits)
- [ ] Verify age validation (18-99)
- [ ] Verify sex dropdown works
- [ ] Test form submission with valid data
- [ ] Test form validation with invalid data
- [ ] Verify data is saved to database
- [ ] Verify data is displayed correctly in employee list
- [ ] Create new accountant with all fields
- [ ] Verify accountant form has same validation
- [ ] Test existing employee update functionality
- [ ] Verify backward compatibility with existing users

## Notes

- All new fields are nullable in the database to maintain backward compatibility with existing user records
- Existing users without personal information will show null/empty values
- The `Name` field is still maintained for backward compatibility and is auto-generated from FirstName + LastName
- Frontend validation prevents submission of incomplete forms
- Backend validation provides additional security layer
- Migration includes fix for supplier order constraint issues

## Future Enhancements

Potential improvements for future iterations:
- Add profile photo upload
- Add emergency contact information
- Add employment start date
- Add position/job title field
- Add department/team assignment
- Add employee ID number
- Add government ID numbers (SSS, TIN, PhilHealth, Pag-IBIG)
- Add bank account information for payroll
- Add employee document attachments
- Add edit functionality for existing employee information
