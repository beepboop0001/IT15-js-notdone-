# Brewlytics - Cafe Analytics & Management System

A comprehensive cafe management system built with ASP.NET Core and React, featuring inventory management, POS, analytics, and multi-tenant support.

## Features

### 🏢 Multi-Tenant Architecture
- Cafe-level management with multiple branches
- Role-based access control (SuperAdmin, Owner, Manager, Cashier, Accountant)
- Branch-specific data isolation

### 📦 Inventory Management
- **Inventory Items** - Master ingredient list with cost tracking
- **Suppliers** - Supplier management with contact details
- **Supplier Orders** - Purchase order system
- **Stock In** - Record inventory received with batch tracking
- **Stock Out** - Manual adjustments (damage, expired, waste, corrections)
- **Automatic Inventory Deduction** - POS sales automatically reduce inventory via recipes

### 🛒 Point of Sale (POS)
- Product catalog with recipe templates
- Recipe mapping to inventory items
- Automatic inventory deduction on sales
- Low stock warnings
- Receipt generation

### 📊 Analytics & Reports
- Sales summaries
- Financial transactions
- Expense tracking
- AI predictions
- Branch performance reports

### 💰 Finance Management
- Transaction tracking
- Expense management
- Revenue monitoring
- Financial dashboard

### 👥 User Management
- Employee management
- Role-based permissions
- User deactivation tracking
- Audit logs

### 🔐 Authentication & Security
- JWT-based authentication
- Email verification
- Role-based authorization
- Tenant isolation

### 💳 Subscription Management
- Multiple subscription plans
- PayMongo integration
- Subscription status tracking
- Plan features management

## Tech Stack

### Backend
- **Framework:** ASP.NET Core 8.0
- **Database:** SQL Server with Entity Framework Core
- **Authentication:** JWT tokens
- **API:** RESTful API with role-based authorization

### Frontend
- **Framework:** React 18 with TypeScript
- **Routing:** TanStack Router
- **UI:** Tailwind CSS + shadcn/ui components
- **State Management:** Zustand
- **Charts:** Recharts
- **Build Tool:** Vite

## Project Structure

```
IT15/
├── Controllers/Api/          # API controllers
├── Models/                   # Database models
├── DTOs/                     # Data transfer objects
├── Data/                     # DbContext and migrations
├── Auth/                     # Authentication middleware
├── frontend/                 # React frontend
│   ├── src/
│   │   ├── components/      # Reusable components
│   │   ├── routes/          # Page components
│   │   └── lib/             # Utilities and API client
│   └── public/
└── wwwroot/                 # Built frontend assets
```

## Getting Started

### Prerequisites
- .NET 8.0 SDK
- Node.js 18+ and npm
- SQL Server

### Backend Setup

1. Update connection string in `appsettings.json`
2. Run migrations:
   ```bash
   dotnet ef database update
   ```
3. Run the backend:
   ```bash
   dotnet run
   ```

### Frontend Setup

1. Navigate to frontend directory:
   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Build for production:
   ```bash
   npm run build
   ```

The built frontend will be served by the ASP.NET Core backend from `wwwroot/`.

## API Endpoints

### Authentication
- `POST /api/auth/login` - User login
- `POST /api/auth/register` - User registration
- `POST /api/auth/verify-email` - Email verification

### Inventory
- `GET/POST/PUT/DELETE /api/inventoryitems` - Inventory items
- `GET/POST/PUT/DELETE /api/suppliers` - Suppliers
- `GET/POST/PUT/DELETE /api/supplierorders` - Purchase orders
- `GET/POST/DELETE /api/stockins` - Stock in records
- `GET/POST/DELETE /api/stockouts` - Stock out records

### POS
- `GET/POST /api/orders` - Orders
- `GET/POST /api/orderitems` - Order items
- `GET /api/receipts` - Receipts

### Products
- `GET/POST/PUT/DELETE /api/products` - Products
- `GET/POST/PUT/DELETE /api/productrecipes` - Recipe mappings

### Finance
- `GET/POST /api/expenses` - Expenses
- `GET /api/financialtransactions` - Transactions

### Admin
- `GET/POST/PUT/DELETE /api/users` - User management
- `GET/POST/PUT/DELETE /api/branches` - Branch management
- `GET/POST/PUT/DELETE /api/cafes` - Cafe management

## Key Features Implementation

### Inventory Quantity Protection
Inventory quantities can ONLY be changed through:
- Stock In (receiving inventory)
- Stock Out (manual adjustments)
- POS Sales (automatic deduction via recipes)

Direct editing of inventory quantities is prevented at both frontend and backend levels.

### Product Template System
- Cafe Owners create product templates with recipe templates
- Recipe templates use generic ingredient names
- Managers map recipe templates to actual inventory items
- Products automatically available to all branches

### Automatic Inventory Integration
- POS sales automatically deduct inventory based on recipes
- Stock In automatically increases inventory
- Stock Out automatically decreases inventory
- All changes create stock movement records for audit trail

## Database Schema

Key tables:
- `Cafes` - Tenant organizations
- `Branches` - Physical locations
- `Users` - System users with roles
- `InventoryItems` - Master ingredient list
- `Products` - Product catalog
- `ProductRecipeTemplates` - Generic recipes
- `ProductRecipes` - Mapped recipes
- `Orders` - POS orders
- `StockIns` - Inventory received
- `StockOuts` - Inventory removed
- `StockMovements` - Audit trail
- `Subscriptions` - Subscription management

## Environment Variables

Create `appsettings.Development.json`:
```json
{
  "ConnectionStrings": {
    "DefaultConnection": "Server=localhost;Database=BrewlyticsDB;Trusted_Connection=True;TrustServerCertificate=True"
  },
  "Jwt": {
    "Key": "your-secret-key-here",
    "Issuer": "Brewlytics",
    "Audience": "BrewlyticsUsers"
  }
}
```

## Contributing

This is a school project (IT15). Contributions are welcome!

## License

This project is for educational purposes.

## Authors

- IT15 Team

## Acknowledgments

- Built with ASP.NET Core and React
- UI components from shadcn/ui
- Icons from Lucide React
