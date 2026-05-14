# Brewlytics Cloud Database Deployment Guide

## ✅ Database Successfully Deployed to MonsterASP

Your database has been successfully deployed to the cloud and is ready for production use!

---

## 🔐 Database Connection Details

- **Provider**: MonsterASP (SQL Server 2025)
- **Server**: `db52185.databaseasp.net`
- **Database**: `db52185`
- **Username**: `db52185`
- **Port**: `1433`
- **Status**: ✅ Connected and Operational

---

## 📁 Configuration Files

### Local Development (appsettings.json)
- Uses local SQL Server Express
- Connection: `Server=.\\SQLEXPRESS;Database=cafe_DB;...`
- **Safe to commit to Git**

### Production (appsettings.Production.json)
- Uses MonsterASP cloud database
- Connection: `Server=db52185.databaseasp.net;Database=db52185;...`
- **Already in .gitignore - DO NOT commit to Git**

---

## 🚀 How to Run Your Application

### Run with Local Database (Development)
```bash
dotnet run
```

### Run with Cloud Database (Production)
```bash
$env:ASPNETCORE_ENVIRONMENT="Production"
dotnet run
```

Or in PowerShell:
```powershell
$env:ASPNETCORE_ENVIRONMENT="Production"; dotnet run
```

---

## 🗄️ Database Management

### Run Migrations on Cloud Database
```bash
$env:ASPNETCORE_ENVIRONMENT="Production"
dotnet ef database update --context CafeDbContext
```

### Create New Migration
```bash
dotnet ef migrations add MigrationName --context CafeDbContext
```

### Access Database via Web Interface
- Go to: https://admin.monsterasp.net
- Navigate to: Databases → db52185 → WebMSSQL
- Use the web-based SQL management tool

---

## 📊 Initial Seed Data

Your cloud database has been seeded with:

### Subscription Plans
1. **Starter** - ₱499/month
   - 3 branches, 7 employees
   - Basic POS & Inventory

2. **Professional** - ₱799/month
   - 5 branches, 25 employees
   - Advanced POS, Analytics, AI Predictions

3. **Enterprise** - ₱1,299/month
   - 30 branches, 150 employees
   - Full features, Priority support

### Default Admin Account
- **Username**: `platform.admin`
- **Password**: `admin123`
- **Role**: SuperAdmin
- **Email**: `admin@brewlytics.platform`
- ⚠️ **Must change password on first login**

---

## 🔒 Security Best Practices

### ✅ Already Implemented
- [x] Production config excluded from Git (.gitignore)
- [x] Encrypted connection to database
- [x] Password hashing for user accounts
- [x] Force password change for default admin

### 📝 Recommended Next Steps
1. Change the default admin password immediately
2. Update the Resend API key in production config
3. Configure proper email settings for production
4. Set up SSL certificate for your domain
5. Configure CORS for your production frontend URL

---

## 🌐 Deploying the Full Application

### Option 1: Deploy to MonsterASP Web Hosting
1. Publish your application:
   ```bash
   dotnet publish -c Release
   ```
2. Upload the `bin/Release/net10.0/publish/` folder to MonsterASP
3. Configure the web server to use Production environment

### Option 2: Deploy to Azure/AWS
1. Update CORS policy in `Program.cs` with your production URL
2. Set environment variable: `ASPNETCORE_ENVIRONMENT=Production`
3. Deploy using your cloud provider's tools

---

## 🔧 Troubleshooting

### Cannot Connect to Database
- Verify MonsterASP database is active
- Check connection string in `appsettings.Production.json`
- Ensure firewall allows outbound connections to port 1433

### Migrations Not Applying
- Make sure you're using the Production environment
- Check that `CafeDbContext` is specified
- Verify database user has proper permissions

### Seed Data Not Created
- Run the application once in Production mode
- Check logs for any SQL errors
- Manually verify tables exist in WebMSSQL

---

## 📞 Support Resources

- **MonsterASP Support**: https://www.monsterasp.net/support
- **Database Management**: https://admin.monsterasp.net
- **Connection String Help**: https://www.connectionstrings.com/sql-server/

---

## ✨ Next Steps

1. ✅ Database deployed and configured
2. ✅ Migrations applied successfully
3. ✅ Seed data created
4. 🔄 Test the application with cloud database
5. 🔄 Deploy the web application to hosting
6. 🔄 Configure production domain and SSL
7. 🔄 Update CORS for production frontend URL

---

**Congratulations! Your database is now running in the cloud! 🎉**
