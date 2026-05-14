using System.Data.Entity;

namespace IT15.Models
{
    public class ApplicationDbContext : DbContext
    {
        public ApplicationDbContext() : base("DefaultConnection")
        {
        }

        // Core Tenant Structure
        public DbSet<Cafe> Cafes { get; set; }
        public DbSet<Branch> Branches { get; set; }

        // User Management
        public DbSet<Users> Users { get; set; }

        // Subscription System
        public DbSet<SubscriptionPlan> SubscriptionPlans { get; set; }
        public DbSet<Subscription> Subscriptions { get; set; }

        // Product System
        public DbSet<Product> Products { get; set; }

        // POS Orders
        public DbSet<Orders> Orders { get; set; }
        public DbSet<OrderItem> OrderItems { get; set; }
        public DbSet<Receipt> Receipts { get; set; }

        // Inventory System
        public DbSet<InventoryItem> InventoryItems { get; set; }
        public DbSet<StockMovement> StockMovements { get; set; }
        public DbSet<ProductRecipe> ProductRecipes { get; set; }

        // Supplier System
        public DbSet<Supplier> Suppliers { get; set; }
        public DbSet<SupplierOrder> SupplierOrders { get; set; }
        public DbSet<SupplierOrderItem> SupplierOrderItems { get; set; }

        // Finance System
        public DbSet<Expense> Expenses { get; set; }
        public DbSet<FinancialTransaction> FinancialTransactions { get; set; }

        // Analytics
        public DbSet<SalesSummary> SalesSummaries { get; set; }
        public DbSet<AIPrediction> AIPredictions { get; set; }
        public DbSet<Report> Reports { get; set; }

        // Security
        public DbSet<AuditLog> AuditLogs { get; set; }

        protected override void OnModelCreating(DbModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            // ===================================================
            // Cafe -> Branch: Keep CASCADE (the only cascade root)
            // ===================================================
            modelBuilder.Entity<Branch>()
                .HasRequired(b => b.Cafe)
                .WithMany(c => c.Branches)
                .HasForeignKey(b => b.CafeId)
                .WillCascadeOnDelete(true);

            // ===================================================
            // Cafe direct children: RESTRICT to avoid multiple
            // cascade paths through Cafe -> Branch -> X
            // ===================================================

            // Cafe -> Users (Users also references Branch)
            modelBuilder.Entity<Users>()
                .HasOptional(u => u.Cafe)
                .WithMany(c => c.Users)
                .HasForeignKey(u => u.CafeId)
                .WillCascadeOnDelete(false);

            // Cafe -> Subscriptions
            modelBuilder.Entity<Subscription>()
                .HasRequired(s => s.Cafe)
                .WithMany(c => c.Subscriptions)
                .HasForeignKey(s => s.CafeId)
                .WillCascadeOnDelete(false);

            // Cafe -> AIPredictions
            modelBuilder.Entity<AIPrediction>()
                .HasRequired(ai => ai.Cafe)
                .WithMany(c => c.AIPredictions)
                .HasForeignKey(ai => ai.CafeId)
                .WillCascadeOnDelete(false);

            // Cafe -> Reports
            modelBuilder.Entity<Report>()
                .HasRequired(r => r.Cafe)
                .WithMany(c => c.Reports)
                .HasForeignKey(r => r.CafeId)
                .WillCascadeOnDelete(false);

            // ===================================================
            // Branch direct children: RESTRICT to avoid multiple
            // cascade paths from Cafe -> Branch -> X
            // ===================================================

            // Branch -> Users
            modelBuilder.Entity<Users>()
                .HasOptional(u => u.Branch)
                .WithMany(b => b.Users)
                .HasForeignKey(u => u.BranchId)
                .WillCascadeOnDelete(false);

            // Branch -> Products
            modelBuilder.Entity<Product>()
                .HasRequired(p => p.Branch)
                .WithMany(b => b.Products)
                .HasForeignKey(p => p.BranchId)
                .WillCascadeOnDelete(false);

            // Branch -> Orders
            modelBuilder.Entity<Orders>()
                .HasRequired(o => o.Branch)
                .WithMany(b => b.Orders)
                .HasForeignKey(o => o.BranchId)
                .WillCascadeOnDelete(false);

            // Branch -> InventoryItems
            modelBuilder.Entity<InventoryItem>()
                .HasRequired(ii => ii.Branch)
                .WithMany(b => b.InventoryItems)
                .HasForeignKey(ii => ii.BranchId)
                .WillCascadeOnDelete(false);

            // Branch -> StockMovements
            modelBuilder.Entity<StockMovement>()
                .HasRequired(sm => sm.Branch)
                .WithMany(b => b.StockMovements)
                .HasForeignKey(sm => sm.BranchId)
                .WillCascadeOnDelete(false);

            // Branch -> SupplierOrders
            modelBuilder.Entity<SupplierOrder>()
                .HasRequired(so => so.Branch)
                .WithMany(b => b.SupplierOrders)
                .HasForeignKey(so => so.BranchId)
                .WillCascadeOnDelete(false);

            // Branch -> Expenses
            modelBuilder.Entity<Expense>()
                .HasRequired(e => e.Branch)
                .WithMany(b => b.Expenses)
                .HasForeignKey(e => e.BranchId)
                .WillCascadeOnDelete(false);

            // Branch -> FinancialTransactions
            modelBuilder.Entity<FinancialTransaction>()
                .HasRequired(ft => ft.Branch)
                .WithMany(b => b.FinancialTransactions)
                .HasForeignKey(ft => ft.BranchId)
                .WillCascadeOnDelete(false);

            // Branch -> SalesSummaries
            modelBuilder.Entity<SalesSummary>()
                .HasRequired(ss => ss.Branch)
                .WithMany(b => b.SalesSummaries)
                .HasForeignKey(ss => ss.BranchId)
                .WillCascadeOnDelete(false);

            // Branch -> AIPredictions
            modelBuilder.Entity<AIPrediction>()
                .HasRequired(ai => ai.Branch)
                .WithMany(b => b.AIPredictions)
                .HasForeignKey(ai => ai.BranchId)
                .WillCascadeOnDelete(false);

            // Branch -> Reports
            modelBuilder.Entity<Report>()
                .HasRequired(r => r.Branch)
                .WithMany(b => b.Reports)
                .HasForeignKey(r => r.BranchId)
                .WillCascadeOnDelete(false);

            // ===================================================
            // Users children: RESTRICT because Users is reachable
            // via Cafe -> Branch -> Users (cascade chain)
            // ===================================================

            // Users -> Orders
            modelBuilder.Entity<Orders>()
                .HasRequired(o => o.User)
                .WithMany(u => u.Orders)
                .HasForeignKey(o => o.UserId)
                .WillCascadeOnDelete(false);

            // Users -> StockMovements (RecordedBy)
            modelBuilder.Entity<StockMovement>()
                .HasRequired(sm => sm.User)
                .WithMany(u => u.StockMovements)
                .HasForeignKey(sm => sm.RecordedBy)
                .WillCascadeOnDelete(false);

            // Users -> Expenses (RecordedBy)
            modelBuilder.Entity<Expense>()
                .HasRequired(e => e.User)
                .WithMany(u => u.Expenses)
                .HasForeignKey(e => e.RecordedBy)
                .WillCascadeOnDelete(false);

            // Users -> Reports (GeneratedBy)
            modelBuilder.Entity<Report>()
                .HasRequired(r => r.User)
                .WithMany(u => u.Reports)
                .HasForeignKey(r => r.GeneratedBy)
                .WillCascadeOnDelete(false);

            // Users -> AuditLogs
            modelBuilder.Entity<AuditLog>()
                .HasRequired(al => al.User)
                .WithMany(u => u.AuditLogs)
                .HasForeignKey(al => al.UserId)
                .WillCascadeOnDelete(false);

            // ===================================================
            // Other child relationships
            // ===================================================

            // SubscriptionPlan -> Subscriptions
            modelBuilder.Entity<Subscription>()
                .HasRequired(s => s.SubscriptionPlan)
                .WithMany(sp => sp.Subscriptions)
                .HasForeignKey(s => s.PlanId)
                .WillCascadeOnDelete(false);

            // Orders -> FinancialTransactions (optional FK)
            modelBuilder.Entity<FinancialTransaction>()
                .HasOptional(ft => ft.Order)
                .WithMany(o => o.FinancialTransactions)
                .HasForeignKey(ft => ft.OrderId)
                .WillCascadeOnDelete(false);

            // Orders -> OrderItems
            modelBuilder.Entity<OrderItem>()
                .HasRequired(oi => oi.Order)
                .WithMany(o => o.OrderItems)
                .HasForeignKey(oi => oi.OrderId)
                .WillCascadeOnDelete(true);

            // Product -> OrderItems
            modelBuilder.Entity<OrderItem>()
                .HasRequired(oi => oi.Product)
                .WithMany(p => p.OrderItems)
                .HasForeignKey(oi => oi.ProductId)
                .WillCascadeOnDelete(false);

            // Orders -> Receipts
            modelBuilder.Entity<Receipt>()
                .HasRequired(r => r.Order)
                .WithMany()
                .HasForeignKey(r => r.OrderId)
                .WillCascadeOnDelete(true);

            // InventoryItem -> StockMovements
            modelBuilder.Entity<StockMovement>()
                .HasRequired(sm => sm.InventoryItem)
                .WithMany(ii => ii.StockMovements)
                .HasForeignKey(sm => sm.ItemId)
                .WillCascadeOnDelete(false);

            // Product -> ProductRecipes
            modelBuilder.Entity<ProductRecipe>()
                .HasRequired(pr => pr.Product)
                .WithMany(p => p.ProductRecipes)
                .HasForeignKey(pr => pr.ProductId)
                .WillCascadeOnDelete(false);

            // InventoryItem -> ProductRecipes
            modelBuilder.Entity<ProductRecipe>()
                .HasRequired(pr => pr.InventoryItem)
                .WithMany(ii => ii.ProductRecipes)
                .HasForeignKey(pr => pr.ItemId)
                .WillCascadeOnDelete(false);

            // Supplier -> SupplierOrders
            modelBuilder.Entity<SupplierOrder>()
                .HasRequired(so => so.Supplier)
                .WithMany(s => s.SupplierOrders)
                .HasForeignKey(so => so.SupplierId)
                .WillCascadeOnDelete(false);

            // SupplierOrder -> SupplierOrderItems
            modelBuilder.Entity<SupplierOrderItem>()
                .HasRequired(soi => soi.SupplierOrder)
                .WithMany(so => so.SupplierOrderItems)
                .HasForeignKey(soi => soi.SupplierOrderId)
                .WillCascadeOnDelete(true);

            // InventoryItem -> SupplierOrderItems
            modelBuilder.Entity<SupplierOrderItem>()
                .HasRequired(soi => soi.InventoryItem)
                .WithMany(ii => ii.SupplierOrderItems)
                .HasForeignKey(soi => soi.ItemId)
                .WillCascadeOnDelete(false);
        }
    }
}
