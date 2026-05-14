using Microsoft.EntityFrameworkCore;
using IT15.Models;

namespace IT15.Data
{
    public class CafeDbContext : DbContext
    {
        public CafeDbContext(DbContextOptions<CafeDbContext> options)
            : base(options)
        {
        }

        // Core Tenant Structure
        public DbSet<Cafe> Cafes { get; set; }
        public DbSet<Branch> Branches { get; set; }

        // User Management & Related
        public DbSet<Users> Users { get; set; }
        public DbSet<Orders> Orders { get; set; }
        public DbSet<FinancialTransaction> FinancialTransactions { get; set; }
        public DbSet<AuditLog> AuditLogs { get; set; }

        // Inventory System & Related
        public DbSet<InventoryItem> InventoryItems { get; set; }
        public DbSet<StockMovement> StockMovements { get; set; }
        public DbSet<StockIn> StockIns { get; set; }
        public DbSet<StockInItem> StockInItems { get; set; }
        public DbSet<StockOut> StockOuts { get; set; }
        public DbSet<StockOutItem> StockOutItems { get; set; }

        // Analytics
        public DbSet<SalesSummary> SalesSummaries { get; set; }
        public DbSet<AIPrediction> AIPredictions { get; set; }
        public DbSet<BranchHealthForecast> BranchHealthForecasts { get; set; }
        public DbSet<BranchHealthSummary> BranchHealthSummaries { get; set; }
        public DbSet<SubscriptionPlan> SubscriptionPlans { get; set; }

        // Supporting Entities
        public DbSet<Subscription> Subscriptions { get; set; }
        public DbSet<Product> Products { get; set; }
        public DbSet<ProductRecipe> ProductRecipes { get; set; }
        public DbSet<ProductRecipeTemplate> ProductRecipeTemplates { get; set; }
        public DbSet<OrderItem> OrderItems { get; set; }
        public DbSet<Receipt> Receipts { get; set; }
        public DbSet<Supplier> Suppliers { get; set; }
        public DbSet<SupplierOrder> SupplierOrders { get; set; }
        public DbSet<SupplierOrderItem> SupplierOrderItems { get; set; }
        public DbSet<Expense> Expenses { get; set; }
        public DbSet<Report> Reports { get; set; }
        public DbSet<EmailVerification> EmailVerifications { get; set; }

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            // Configure key mappings for backward compatibility with database
            modelBuilder.Entity<Cafe>().HasKey(x => x.CafeId);
            modelBuilder.Entity<Branch>().HasKey(x => x.BranchId);
            modelBuilder.Entity<Users>().HasKey(x => x.UserId);
            modelBuilder.Entity<SubscriptionPlan>().HasKey(x => x.PlanId);
            modelBuilder.Entity<Subscription>().HasKey(x => x.SubscriptionId);
            modelBuilder.Entity<Product>().HasKey(x => x.ProductId);
            modelBuilder.Entity<ProductRecipe>().HasKey(x => x.RecipeId);
            modelBuilder.Entity<ProductRecipeTemplate>().HasKey(x => x.TemplateId);
            modelBuilder.Entity<Orders>().HasKey(x => x.OrderId);
            modelBuilder.Entity<OrderItem>().HasKey(x => x.OrderItemId);
            modelBuilder.Entity<Receipt>().HasKey(x => x.ReceiptId);
            modelBuilder.Entity<InventoryItem>().HasKey(x => x.ItemId);
            modelBuilder.Entity<StockMovement>().HasKey(x => x.MovementId);
            modelBuilder.Entity<ProductRecipe>().HasKey(x => x.RecipeId);
            modelBuilder.Entity<Supplier>().HasKey(x => x.SupplierId);
            modelBuilder.Entity<SupplierOrder>().HasKey(x => x.SupplierOrderId);
            modelBuilder.Entity<SupplierOrderItem>().HasKey(x => x.SupplierOrderItemId);
            modelBuilder.Entity<Expense>().HasKey(x => x.ExpenseId);
            modelBuilder.Entity<FinancialTransaction>().HasKey(x => x.TransactionId);
            modelBuilder.Entity<SalesSummary>().HasKey(x => x.SalesId);
            modelBuilder.Entity<AIPrediction>().HasKey(x => x.PredictionId);
            modelBuilder.Entity<Report>().HasKey(x => x.ReportId);
            modelBuilder.Entity<AuditLog>().HasKey(x => x.AuditId);
            modelBuilder.Entity<EmailVerification>().HasKey(x => x.VerificationId);
            modelBuilder.Entity<StockIn>().HasKey(x => x.StockInId);
            modelBuilder.Entity<StockInItem>().HasKey(x => x.StockInItemId);
            modelBuilder.Entity<StockOut>().HasKey(x => x.StockOutId);
            modelBuilder.Entity<StockOutItem>().HasKey(x => x.StockOutItemId);
            modelBuilder.Entity<BranchHealthForecast>().HasKey(x => x.ForecastId);
            modelBuilder.Entity<BranchHealthSummary>().HasKey(x => x.SummaryId);

            // ===================================================
            // Layer 1: Cafe -> Branch (only true cascade in the DB)
            // ===================================================
            modelBuilder.Entity<Cafe>()
                .HasMany(c => c.Branches)
                .WithOne(b => b.Cafe)
                .HasForeignKey(b => b.CafeId)
                .OnDelete(DeleteBehavior.Cascade);

            // ===================================================
            // Layer 2: Cafe direct children — RESTRICT to avoid
            // multiple cascade paths through Cafe -> Branch -> X
            // ===================================================

            // Cafe -> Users (Users also references Branch)
            modelBuilder.Entity<Users>()
                .HasOne(u => u.Cafe)
                .WithMany(c => c.Users)
                .HasForeignKey(u => u.CafeId)
                .OnDelete(DeleteBehavior.Restrict);

            // Cafe -> Subscriptions
            modelBuilder.Entity<Subscription>()
                .HasOne(s => s.Cafe)
                .WithMany(c => c.Subscriptions)
                .HasForeignKey(s => s.CafeId)
                .OnDelete(DeleteBehavior.Restrict);

            // Cafe -> AIPredictions (AIPredictions also references Branch)
            modelBuilder.Entity<AIPrediction>()
                .HasOne(ai => ai.Cafe)
                .WithMany(c => c.AIPredictions)
                .HasForeignKey(ai => ai.CafeId)
                .OnDelete(DeleteBehavior.Restrict);

            // Cafe -> Reports (Reports also references Branch and Users)
            modelBuilder.Entity<Report>()
                .HasOne(r => r.Cafe)
                .WithMany(c => c.Reports)
                .HasForeignKey(r => r.CafeId)
                .OnDelete(DeleteBehavior.Restrict);

            // ===================================================
            // Layer 2: Branch direct children — RESTRICT to avoid
            // multiple cascade paths from Cafe -> Branch -> X
            // ===================================================

            // Branch -> Users (general branch membership)
            modelBuilder.Entity<Users>()
                .HasOne(u => u.Branch)
                .WithMany(b => b.Users)
                .HasForeignKey(u => u.BranchId)
                .OnDelete(DeleteBehavior.SetNull);

            // Branch -> Manager (dedicated manager FK)
            modelBuilder.Entity<Branch>()
                .HasOne(b => b.Manager)
                .WithMany(u => u.ManagedBranches)
                .HasForeignKey(b => b.ManagerId)
                .OnDelete(DeleteBehavior.SetNull);

            // Branch -> Products
            modelBuilder.Entity<Product>()
                .HasOne(p => p.Branch)
                .WithMany(b => b.Products)
                .HasForeignKey(p => p.BranchId)
                .OnDelete(DeleteBehavior.Restrict);

            // Cafe -> Products (for cafe-level product templates)
            modelBuilder.Entity<Product>()
                .HasOne(p => p.Cafe)
                .WithMany(c => c.Products)
                .HasForeignKey(p => p.CafeId)
                .OnDelete(DeleteBehavior.Restrict);

            // Branch -> Orders
            modelBuilder.Entity<Orders>()
                .HasOne(o => o.Branch)
                .WithMany(b => b.Orders)
                .HasForeignKey(o => o.BranchId)
                .OnDelete(DeleteBehavior.Restrict);

            // Branch -> InventoryItems
            modelBuilder.Entity<InventoryItem>()
                .HasOne(ii => ii.Branch)
                .WithMany(b => b.InventoryItems)
                .HasForeignKey(ii => ii.BranchId)
                .OnDelete(DeleteBehavior.Restrict);

            // Branch -> StockMovements
            modelBuilder.Entity<StockMovement>()
                .HasOne(sm => sm.Branch)
                .WithMany(b => b.StockMovements)
                .HasForeignKey(sm => sm.BranchId)
                .OnDelete(DeleteBehavior.Restrict);

            // Branch -> SupplierOrders
            modelBuilder.Entity<SupplierOrder>()
                .HasOne(so => so.Branch)
                .WithMany(b => b.SupplierOrders)
                .HasForeignKey(so => so.BranchId)
                .OnDelete(DeleteBehavior.Restrict);

            // Branch -> Expenses
            modelBuilder.Entity<Expense>()
                .HasOne(e => e.Branch)
                .WithMany(b => b.Expenses)
                .HasForeignKey(e => e.BranchId)
                .OnDelete(DeleteBehavior.Restrict);

            // Branch -> FinancialTransactions
            modelBuilder.Entity<FinancialTransaction>()
                .HasOne(ft => ft.Branch)
                .WithMany(b => b.FinancialTransactions)
                .HasForeignKey(ft => ft.BranchId)
                .OnDelete(DeleteBehavior.Restrict);

            // Branch -> SalesSummaries
            modelBuilder.Entity<SalesSummary>()
                .HasOne(ss => ss.Branch)
                .WithMany(b => b.SalesSummaries)
                .HasForeignKey(ss => ss.BranchId)
                .OnDelete(DeleteBehavior.Restrict);

            // Branch -> AIPredictions
            modelBuilder.Entity<AIPrediction>()
                .HasOne(ai => ai.Branch)
                .WithMany(b => b.AIPredictions)
                .HasForeignKey(ai => ai.BranchId)
                .OnDelete(DeleteBehavior.Restrict);

            // Branch -> Reports
            modelBuilder.Entity<Report>()
                .HasOne(r => r.Branch)
                .WithMany(b => b.Reports)
                .HasForeignKey(r => r.BranchId)
                .OnDelete(DeleteBehavior.Restrict);

            // ===================================================
            // Layer 3: Users children — RESTRICT because Users
            // is reachable via Cafe->Branch->Users (cascade chain)
            // ===================================================

            // Users -> Orders
            modelBuilder.Entity<Orders>()
                .HasOne(o => o.User)
                .WithMany(u => u.Orders)
                .HasForeignKey(o => o.UserId)
                .OnDelete(DeleteBehavior.Restrict);

            // Users -> StockMovements (RecordedBy)
            modelBuilder.Entity<StockMovement>()
                .HasOne(sm => sm.User)
                .WithMany(u => u.StockMovements)
                .HasForeignKey(sm => sm.RecordedBy)
                .OnDelete(DeleteBehavior.Restrict);

            // Users -> Expenses (RecordedBy)
            modelBuilder.Entity<Expense>()
                .HasOne(e => e.User)
                .WithMany(u => u.Expenses)
                .HasForeignKey(e => e.RecordedBy)
                .OnDelete(DeleteBehavior.Restrict);

            // Users -> Reports (GeneratedBy)
            modelBuilder.Entity<Report>()
                .HasOne(r => r.User)
                .WithMany(u => u.Reports)
                .HasForeignKey(r => r.GeneratedBy)
                .OnDelete(DeleteBehavior.Restrict);

            // Users -> AuditLogs
            modelBuilder.Entity<AuditLog>()
                .HasOne(al => al.User)
                .WithMany(u => u.AuditLogs)
                .HasForeignKey(al => al.UserId)
                .OnDelete(DeleteBehavior.Restrict);

            // Users -> CreatedBy (self-referencing for employee creation tracking)
            modelBuilder.Entity<Users>()
                .HasOne(u => u.Creator)
                .WithMany(u => u.CreatedUsers)
                .HasForeignKey(u => u.CreatedBy)
                .OnDelete(DeleteBehavior.NoAction);

            // Subscription -> ApprovedBy (Users)
            modelBuilder.Entity<Subscription>()
                .HasOne(s => s.Approver)
                .WithMany(u => u.ApprovedSubscriptions)
                .HasForeignKey(s => s.ApprovedBy)
                .OnDelete(DeleteBehavior.NoAction);

            // ===================================================
            // Layer 4: Other child relationships — RESTRICT
            // ===================================================

            // SubscriptionPlan -> Subscriptions
            modelBuilder.Entity<Subscription>()
                .HasOne(s => s.SubscriptionPlan)
                .WithMany(sp => sp.Subscriptions)
                .HasForeignKey(s => s.PlanId)
                .OnDelete(DeleteBehavior.Restrict)
                .IsRequired();

            // Orders -> FinancialTransactions (optional FK)
            modelBuilder.Entity<FinancialTransaction>()
                .HasOne(ft => ft.Order)
                .WithMany(o => o.FinancialTransactions)
                .HasForeignKey(ft => ft.OrderId)
                .OnDelete(DeleteBehavior.SetNull);

            // Orders -> OrderItems
            modelBuilder.Entity<OrderItem>()
                .HasOne(oi => oi.Order)
                .WithMany(o => o.OrderItems)
                .HasForeignKey(oi => oi.OrderId)
                .OnDelete(DeleteBehavior.Cascade);

            // Product -> OrderItems
            modelBuilder.Entity<OrderItem>()
                .HasOne(oi => oi.Product)
                .WithMany(p => p.OrderItems)
                .HasForeignKey(oi => oi.ProductId)
                .OnDelete(DeleteBehavior.Restrict);

            // Orders -> Receipts
            modelBuilder.Entity<Receipt>()
                .HasOne(r => r.Order)
                .WithMany()
                .HasForeignKey(r => r.OrderId)
                .OnDelete(DeleteBehavior.Cascade);

            // InventoryItem -> StockMovements
            modelBuilder.Entity<StockMovement>()
                .HasOne(sm => sm.InventoryItem)
                .WithMany(ii => ii.StockMovements)
                .HasForeignKey(sm => sm.ItemId)
                .OnDelete(DeleteBehavior.Restrict);

            // Product -> ProductRecipes
            modelBuilder.Entity<ProductRecipe>()
                .HasOne(pr => pr.Product)
                .WithMany(p => p.ProductRecipes)
                .HasForeignKey(pr => pr.ProductId)
                .OnDelete(DeleteBehavior.Restrict);

            // Product -> ProductRecipeTemplates (cafe-level recipe templates)
            modelBuilder.Entity<ProductRecipeTemplate>()
                .HasOne(prt => prt.Product)
                .WithMany(p => p.RecipeTemplates)
                .HasForeignKey(prt => prt.ProductId)
                .OnDelete(DeleteBehavior.Cascade);

            // InventoryItem -> ProductRecipes
            modelBuilder.Entity<ProductRecipe>()
                .HasOne(pr => pr.InventoryItem)
                .WithMany(ii => ii.ProductRecipes)
                .HasForeignKey(pr => pr.ItemId)
                .OnDelete(DeleteBehavior.Restrict);

            // Supplier -> SupplierOrders
            modelBuilder.Entity<SupplierOrder>()
                .HasOne(so => so.Supplier)
                .WithMany(s => s.SupplierOrders)
                .HasForeignKey(so => so.SupplierId)
                .OnDelete(DeleteBehavior.Restrict);

            // Users -> SupplierOrders (CreatedBy)
            modelBuilder.Entity<SupplierOrder>()
                .HasOne(so => so.CreatedByUser)
                .WithMany()
                .HasForeignKey(so => so.CreatedBy)
                .OnDelete(DeleteBehavior.Restrict);

            // SupplierOrder -> SupplierOrderItems
            modelBuilder.Entity<SupplierOrderItem>()
                .HasOne(soi => soi.SupplierOrder)
                .WithMany(so => so.SupplierOrderItems)
                .HasForeignKey(soi => soi.SupplierOrderId)
                .OnDelete(DeleteBehavior.Cascade);

            // SupplierOrder Status configuration
            modelBuilder.Entity<SupplierOrder>()
                .Property(so => so.Status)
                .IsRequired()
                .HasDefaultValue("Pending");

            // InventoryItem -> SupplierOrderItems
            modelBuilder.Entity<SupplierOrderItem>()
                .HasOne(soi => soi.InventoryItem)
                .WithMany(ii => ii.SupplierOrderItems)
                .HasForeignKey(soi => soi.ItemId)
                .OnDelete(DeleteBehavior.Restrict);

            // Branch -> StockIns
            modelBuilder.Entity<StockIn>()
                .HasOne(si => si.Branch)
                .WithMany(b => b.StockIns)
                .HasForeignKey(si => si.BranchId)
                .OnDelete(DeleteBehavior.Restrict);

            // Supplier -> StockIns (optional)
            modelBuilder.Entity<StockIn>()
                .HasOne(si => si.Supplier)
                .WithMany()
                .HasForeignKey(si => si.SupplierId)
                .OnDelete(DeleteBehavior.SetNull);

            // SupplierOrder -> StockIns (optional)
            modelBuilder.Entity<StockIn>()
                .HasOne(si => si.SupplierOrder)
                .WithMany()
                .HasForeignKey(si => si.SupplierOrderId)
                .OnDelete(DeleteBehavior.SetNull);

            // Users -> StockIns (ReceivedBy)
            modelBuilder.Entity<StockIn>()
                .HasOne(si => si.ReceivedByUser)
                .WithMany(u => u.StockIns)
                .HasForeignKey(si => si.ReceivedBy)
                .OnDelete(DeleteBehavior.Restrict);

            // StockIn -> StockInItems
            modelBuilder.Entity<StockInItem>()
                .HasOne(sii => sii.StockIn)
                .WithMany(si => si.StockInItems)
                .HasForeignKey(sii => sii.StockInId)
                .OnDelete(DeleteBehavior.Cascade);

            // InventoryItem -> StockInItems
            modelBuilder.Entity<StockInItem>()
                .HasOne(sii => sii.InventoryItem)
                .WithMany()
                .HasForeignKey(sii => sii.ItemId)
                .OnDelete(DeleteBehavior.Restrict);

            // Branch -> StockOuts
            modelBuilder.Entity<StockOut>()
                .HasOne(so => so.Branch)
                .WithMany(b => b.StockOuts)
                .HasForeignKey(so => so.BranchId)
                .OnDelete(DeleteBehavior.Restrict);

            // Users -> StockOuts (RecordedBy)
            modelBuilder.Entity<StockOut>()
                .HasOne(so => so.RecordedByUser)
                .WithMany(u => u.StockOuts)
                .HasForeignKey(so => so.RecordedBy)
                .OnDelete(DeleteBehavior.Restrict);

            // StockOut -> StockOutItems
            modelBuilder.Entity<StockOutItem>()
                .HasOne(soi => soi.StockOut)
                .WithMany(so => so.StockOutItems)
                .HasForeignKey(soi => soi.StockOutId)
                .OnDelete(DeleteBehavior.Cascade);

            // InventoryItem -> StockOutItems
            modelBuilder.Entity<StockOutItem>()
                .HasOne(soi => soi.InventoryItem)
                .WithMany()
                .HasForeignKey(soi => soi.ItemId)
                .OnDelete(DeleteBehavior.Restrict);

            // Branch -> BranchHealthForecasts
            modelBuilder.Entity<BranchHealthForecast>()
                .HasOne(bhf => bhf.Branch)
                .WithMany()
                .HasForeignKey(bhf => bhf.BranchId)
                .OnDelete(DeleteBehavior.Restrict);

            // Branch -> BranchHealthSummaries
            modelBuilder.Entity<BranchHealthSummary>()
                .HasOne(bhs => bhs.Branch)
                .WithMany()
                .HasForeignKey(bhs => bhs.BranchId)
                .OnDelete(DeleteBehavior.Restrict);
        }
    }
}
