using System;
using System.Collections.Generic;
using Microsoft.EntityFrameworkCore;

namespace IT15.TempModels;

public partial class TempDbContext : DbContext
{
    public TempDbContext()
    {
    }

    public TempDbContext(DbContextOptions<TempDbContext> options)
        : base(options)
    {
    }

    public virtual DbSet<Aiprediction> Aipredictions { get; set; }

    public virtual DbSet<AuditLog> AuditLogs { get; set; }

    public virtual DbSet<Branch> Branches { get; set; }

    public virtual DbSet<BranchHealthForecast> BranchHealthForecasts { get; set; }

    public virtual DbSet<BranchHealthSummary> BranchHealthSummaries { get; set; }

    public virtual DbSet<Cafe> Cafes { get; set; }

    public virtual DbSet<EmailVerification> EmailVerifications { get; set; }

    public virtual DbSet<Expense> Expenses { get; set; }

    public virtual DbSet<FinancialTransaction> FinancialTransactions { get; set; }

    public virtual DbSet<InventoryItem> InventoryItems { get; set; }

    public virtual DbSet<Order> Orders { get; set; }

    public virtual DbSet<OrderItem> OrderItems { get; set; }

    public virtual DbSet<Product> Products { get; set; }

    public virtual DbSet<ProductRecipe> ProductRecipes { get; set; }

    public virtual DbSet<ProductRecipeTemplate> ProductRecipeTemplates { get; set; }

    public virtual DbSet<Receipt> Receipts { get; set; }

    public virtual DbSet<Report> Reports { get; set; }

    public virtual DbSet<SalesSummary> SalesSummaries { get; set; }

    public virtual DbSet<StockIn> StockIns { get; set; }

    public virtual DbSet<StockInItem> StockInItems { get; set; }

    public virtual DbSet<StockMovement> StockMovements { get; set; }

    public virtual DbSet<StockOut> StockOuts { get; set; }

    public virtual DbSet<StockOutItem> StockOutItems { get; set; }

    public virtual DbSet<Subscription> Subscriptions { get; set; }

    public virtual DbSet<SubscriptionPlan> SubscriptionPlans { get; set; }

    public virtual DbSet<Supplier> Suppliers { get; set; }

    public virtual DbSet<SupplierOrder> SupplierOrders { get; set; }

    public virtual DbSet<SupplierOrderItem> SupplierOrderItems { get; set; }

    public virtual DbSet<User> Users { get; set; }

    protected override void OnConfiguring(DbContextOptionsBuilder optionsBuilder)
        => optionsBuilder.UseSqlServer("Name=ConnectionStrings:DefaultConnection");

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Aiprediction>(entity =>
        {
            entity.HasKey(e => e.PredictionId);

            entity.ToTable("AIPredictions");

            entity.HasIndex(e => e.BranchId, "IX_AIPredictions_BranchId");

            entity.HasIndex(e => e.CafeId, "IX_AIPredictions_CafeId");

            entity.Property(e => e.RiskScore).HasColumnType("decimal(18, 2)");

            entity.HasOne(d => d.Branch).WithMany(p => p.Aipredictions)
                .HasForeignKey(d => d.BranchId)
                .OnDelete(DeleteBehavior.ClientSetNull);

            entity.HasOne(d => d.Cafe).WithMany(p => p.Aipredictions)
                .HasForeignKey(d => d.CafeId)
                .OnDelete(DeleteBehavior.ClientSetNull);
        });

        modelBuilder.Entity<AuditLog>(entity =>
        {
            entity.HasKey(e => e.AuditId);

            entity.HasIndex(e => e.UserId, "IX_AuditLogs_UserId");

            entity.HasOne(d => d.User).WithMany(p => p.AuditLogs)
                .HasForeignKey(d => d.UserId)
                .OnDelete(DeleteBehavior.ClientSetNull);
        });

        modelBuilder.Entity<Branch>(entity =>
        {
            entity.HasIndex(e => e.CafeId, "IX_Branches_CafeId");

            entity.HasIndex(e => e.ManagerId, "IX_Branches_ManagerId");

            entity.HasOne(d => d.Cafe).WithMany(p => p.Branches).HasForeignKey(d => d.CafeId);

            entity.HasOne(d => d.Manager).WithMany(p => p.Branches)
                .HasForeignKey(d => d.ManagerId)
                .OnDelete(DeleteBehavior.SetNull);
        });

        modelBuilder.Entity<BranchHealthForecast>(entity =>
        {
            entity.HasKey(e => e.ForecastId);

            entity.HasIndex(e => e.BranchId, "IX_BranchHealthForecasts_BranchId");

            entity.Property(e => e.PredictedProfit).HasColumnType("decimal(18, 2)");

            entity.HasOne(d => d.Branch).WithMany(p => p.BranchHealthForecasts)
                .HasForeignKey(d => d.BranchId)
                .OnDelete(DeleteBehavior.ClientSetNull);
        });

        modelBuilder.Entity<BranchHealthSummary>(entity =>
        {
            entity.HasKey(e => e.SummaryId);

            entity.HasIndex(e => e.BranchId, "IX_BranchHealthSummaries_BranchId");

            entity.Property(e => e.AvgForecastProfit).HasColumnType("decimal(18, 2)");
            entity.Property(e => e.BaselineProfit).HasColumnType("decimal(18, 2)");

            entity.HasOne(d => d.Branch).WithMany(p => p.BranchHealthSummaries)
                .HasForeignKey(d => d.BranchId)
                .OnDelete(DeleteBehavior.ClientSetNull);
        });

        modelBuilder.Entity<EmailVerification>(entity =>
        {
            entity.HasKey(e => e.VerificationId);
        });

        modelBuilder.Entity<Expense>(entity =>
        {
            entity.HasIndex(e => e.BranchId, "IX_Expenses_BranchId");

            entity.HasIndex(e => e.RecordedBy, "IX_Expenses_RecordedBy");

            entity.Property(e => e.Amount).HasColumnType("decimal(18, 2)");

            entity.HasOne(d => d.Branch).WithMany(p => p.Expenses)
                .HasForeignKey(d => d.BranchId)
                .OnDelete(DeleteBehavior.ClientSetNull);

            entity.HasOne(d => d.RecordedByNavigation).WithMany(p => p.Expenses)
                .HasForeignKey(d => d.RecordedBy)
                .OnDelete(DeleteBehavior.ClientSetNull);
        });

        modelBuilder.Entity<FinancialTransaction>(entity =>
        {
            entity.HasKey(e => e.TransactionId);

            entity.HasIndex(e => e.BranchId, "IX_FinancialTransactions_BranchId");

            entity.HasIndex(e => e.OrderId, "IX_FinancialTransactions_OrderId");

            entity.Property(e => e.Amount).HasColumnType("decimal(18, 2)");

            entity.HasOne(d => d.Branch).WithMany(p => p.FinancialTransactions)
                .HasForeignKey(d => d.BranchId)
                .OnDelete(DeleteBehavior.ClientSetNull);

            entity.HasOne(d => d.Order).WithMany(p => p.FinancialTransactions)
                .HasForeignKey(d => d.OrderId)
                .OnDelete(DeleteBehavior.SetNull);
        });

        modelBuilder.Entity<InventoryItem>(entity =>
        {
            entity.HasKey(e => e.ItemId);

            entity.HasIndex(e => e.BranchId, "IX_InventoryItems_BranchId");

            entity.Property(e => e.CostPerUnit).HasColumnType("decimal(18, 2)");
            entity.Property(e => e.Quantity).HasColumnType("decimal(18, 2)");
            entity.Property(e => e.Threshold).HasColumnType("decimal(18, 2)");

            entity.HasOne(d => d.Branch).WithMany(p => p.InventoryItems)
                .HasForeignKey(d => d.BranchId)
                .OnDelete(DeleteBehavior.ClientSetNull);
        });

        modelBuilder.Entity<Order>(entity =>
        {
            entity.HasIndex(e => e.BranchId, "IX_Orders_BranchId");

            entity.HasIndex(e => e.UserId, "IX_Orders_UserId");

            entity.Property(e => e.TotalAmount).HasColumnType("decimal(18, 2)");

            entity.HasOne(d => d.Branch).WithMany(p => p.Orders)
                .HasForeignKey(d => d.BranchId)
                .OnDelete(DeleteBehavior.ClientSetNull);

            entity.HasOne(d => d.User).WithMany(p => p.Orders)
                .HasForeignKey(d => d.UserId)
                .OnDelete(DeleteBehavior.ClientSetNull);
        });

        modelBuilder.Entity<OrderItem>(entity =>
        {
            entity.HasIndex(e => e.OrderId, "IX_OrderItems_OrderId");

            entity.HasIndex(e => e.ProductId, "IX_OrderItems_ProductId");

            entity.Property(e => e.SubTotal).HasColumnType("decimal(18, 2)");
            entity.Property(e => e.UnitPrice).HasColumnType("decimal(18, 2)");

            entity.HasOne(d => d.Order).WithMany(p => p.OrderItems).HasForeignKey(d => d.OrderId);

            entity.HasOne(d => d.Product).WithMany(p => p.OrderItems)
                .HasForeignKey(d => d.ProductId)
                .OnDelete(DeleteBehavior.ClientSetNull);
        });

        modelBuilder.Entity<Product>(entity =>
        {
            entity.HasIndex(e => e.BranchId, "IX_Products_BranchId");

            entity.HasIndex(e => e.CafeId, "IX_Products_CafeId");

            entity.Property(e => e.Price).HasColumnType("decimal(18, 2)");

            entity.HasOne(d => d.Branch).WithMany(p => p.Products).HasForeignKey(d => d.BranchId);

            entity.HasOne(d => d.Cafe).WithMany(p => p.Products).HasForeignKey(d => d.CafeId);
        });

        modelBuilder.Entity<ProductRecipe>(entity =>
        {
            entity.HasKey(e => e.RecipeId);

            entity.HasIndex(e => e.ItemId, "IX_ProductRecipes_ItemId");

            entity.HasIndex(e => e.ProductId, "IX_ProductRecipes_ProductId");

            entity.Property(e => e.QuantityRequired).HasColumnType("decimal(18, 2)");

            entity.HasOne(d => d.Item).WithMany(p => p.ProductRecipes)
                .HasForeignKey(d => d.ItemId)
                .OnDelete(DeleteBehavior.ClientSetNull);

            entity.HasOne(d => d.Product).WithMany(p => p.ProductRecipes)
                .HasForeignKey(d => d.ProductId)
                .OnDelete(DeleteBehavior.ClientSetNull);
        });

        modelBuilder.Entity<ProductRecipeTemplate>(entity =>
        {
            entity.HasKey(e => e.TemplateId);

            entity.HasIndex(e => e.ProductId, "IX_ProductRecipeTemplates_ProductId");

            entity.Property(e => e.QuantityRequired).HasColumnType("decimal(18, 2)");

            entity.HasOne(d => d.Product).WithMany(p => p.ProductRecipeTemplates).HasForeignKey(d => d.ProductId);
        });

        modelBuilder.Entity<Receipt>(entity =>
        {
            entity.HasIndex(e => e.OrderId, "IX_Receipts_OrderId");

            entity.HasOne(d => d.Order).WithMany(p => p.Receipts).HasForeignKey(d => d.OrderId);
        });

        modelBuilder.Entity<Report>(entity =>
        {
            entity.HasIndex(e => e.BranchId, "IX_Reports_BranchId");

            entity.HasIndex(e => e.CafeId, "IX_Reports_CafeId");

            entity.HasIndex(e => e.GeneratedBy, "IX_Reports_GeneratedBy");

            entity.HasOne(d => d.Branch).WithMany(p => p.Reports)
                .HasForeignKey(d => d.BranchId)
                .OnDelete(DeleteBehavior.ClientSetNull);

            entity.HasOne(d => d.Cafe).WithMany(p => p.Reports)
                .HasForeignKey(d => d.CafeId)
                .OnDelete(DeleteBehavior.ClientSetNull);

            entity.HasOne(d => d.GeneratedByNavigation).WithMany(p => p.Reports)
                .HasForeignKey(d => d.GeneratedBy)
                .OnDelete(DeleteBehavior.ClientSetNull);
        });

        modelBuilder.Entity<SalesSummary>(entity =>
        {
            entity.HasKey(e => e.SalesId);

            entity.HasIndex(e => e.BranchId, "IX_SalesSummaries_BranchId");

            entity.Property(e => e.TotalSales).HasColumnType("decimal(18, 2)");

            entity.HasOne(d => d.Branch).WithMany(p => p.SalesSummaries)
                .HasForeignKey(d => d.BranchId)
                .OnDelete(DeleteBehavior.ClientSetNull);
        });

        modelBuilder.Entity<StockIn>(entity =>
        {
            entity.HasIndex(e => e.BranchId, "IX_StockIns_BranchId");

            entity.HasIndex(e => e.ReceivedBy, "IX_StockIns_ReceivedBy");

            entity.HasIndex(e => e.SupplierId, "IX_StockIns_SupplierId");

            entity.HasIndex(e => e.SupplierOrderId, "IX_StockIns_SupplierOrderId");

            entity.HasOne(d => d.Branch).WithMany(p => p.StockIns)
                .HasForeignKey(d => d.BranchId)
                .OnDelete(DeleteBehavior.ClientSetNull);

            entity.HasOne(d => d.ReceivedByNavigation).WithMany(p => p.StockIns)
                .HasForeignKey(d => d.ReceivedBy)
                .OnDelete(DeleteBehavior.ClientSetNull);

            entity.HasOne(d => d.Supplier).WithMany(p => p.StockIns)
                .HasForeignKey(d => d.SupplierId)
                .OnDelete(DeleteBehavior.SetNull);

            entity.HasOne(d => d.SupplierOrder).WithMany(p => p.StockIns)
                .HasForeignKey(d => d.SupplierOrderId)
                .OnDelete(DeleteBehavior.SetNull);
        });

        modelBuilder.Entity<StockInItem>(entity =>
        {
            entity.HasIndex(e => e.ItemId, "IX_StockInItems_ItemId");

            entity.HasIndex(e => e.StockInId, "IX_StockInItems_StockInId");

            entity.Property(e => e.QuantityReceived).HasColumnType("decimal(18, 2)");
            entity.Property(e => e.UnitCost).HasColumnType("decimal(18, 2)");

            entity.HasOne(d => d.Item).WithMany(p => p.StockInItems)
                .HasForeignKey(d => d.ItemId)
                .OnDelete(DeleteBehavior.ClientSetNull);

            entity.HasOne(d => d.StockIn).WithMany(p => p.StockInItems).HasForeignKey(d => d.StockInId);
        });

        modelBuilder.Entity<StockMovement>(entity =>
        {
            entity.HasKey(e => e.MovementId);

            entity.HasIndex(e => e.BranchId, "IX_StockMovements_BranchId");

            entity.HasIndex(e => e.ItemId, "IX_StockMovements_ItemId");

            entity.HasIndex(e => e.RecordedBy, "IX_StockMovements_RecordedBy");

            entity.Property(e => e.Quantity).HasColumnType("decimal(18, 2)");

            entity.HasOne(d => d.Branch).WithMany(p => p.StockMovements)
                .HasForeignKey(d => d.BranchId)
                .OnDelete(DeleteBehavior.ClientSetNull);

            entity.HasOne(d => d.Item).WithMany(p => p.StockMovements)
                .HasForeignKey(d => d.ItemId)
                .OnDelete(DeleteBehavior.ClientSetNull);

            entity.HasOne(d => d.RecordedByNavigation).WithMany(p => p.StockMovements)
                .HasForeignKey(d => d.RecordedBy)
                .OnDelete(DeleteBehavior.ClientSetNull);
        });

        modelBuilder.Entity<StockOut>(entity =>
        {
            entity.HasIndex(e => e.BranchId, "IX_StockOuts_BranchId");

            entity.HasIndex(e => e.RecordedBy, "IX_StockOuts_RecordedBy");

            entity.HasOne(d => d.Branch).WithMany(p => p.StockOuts)
                .HasForeignKey(d => d.BranchId)
                .OnDelete(DeleteBehavior.ClientSetNull);

            entity.HasOne(d => d.RecordedByNavigation).WithMany(p => p.StockOuts)
                .HasForeignKey(d => d.RecordedBy)
                .OnDelete(DeleteBehavior.ClientSetNull);
        });

        modelBuilder.Entity<StockOutItem>(entity =>
        {
            entity.HasIndex(e => e.ItemId, "IX_StockOutItems_ItemId");

            entity.HasIndex(e => e.StockOutId, "IX_StockOutItems_StockOutId");

            entity.Property(e => e.QuantityRemoved).HasColumnType("decimal(18, 2)");

            entity.HasOne(d => d.Item).WithMany(p => p.StockOutItems)
                .HasForeignKey(d => d.ItemId)
                .OnDelete(DeleteBehavior.ClientSetNull);

            entity.HasOne(d => d.StockOut).WithMany(p => p.StockOutItems).HasForeignKey(d => d.StockOutId);
        });

        modelBuilder.Entity<Subscription>(entity =>
        {
            entity.HasIndex(e => e.ApprovedBy, "IX_Subscriptions_ApprovedBy");

            entity.HasIndex(e => e.CafeId, "IX_Subscriptions_CafeId");

            entity.HasIndex(e => e.PlanId, "IX_Subscriptions_PlanId");

            entity.HasOne(d => d.ApprovedByNavigation).WithMany(p => p.Subscriptions).HasForeignKey(d => d.ApprovedBy);

            entity.HasOne(d => d.Cafe).WithMany(p => p.Subscriptions)
                .HasForeignKey(d => d.CafeId)
                .OnDelete(DeleteBehavior.ClientSetNull);

            entity.HasOne(d => d.Plan).WithMany(p => p.Subscriptions)
                .HasForeignKey(d => d.PlanId)
                .OnDelete(DeleteBehavior.ClientSetNull);
        });

        modelBuilder.Entity<SubscriptionPlan>(entity =>
        {
            entity.HasKey(e => e.PlanId);

            entity.Property(e => e.Price).HasColumnType("decimal(18, 2)");
        });

        modelBuilder.Entity<SupplierOrder>(entity =>
        {
            entity.HasIndex(e => e.BranchId, "IX_SupplierOrders_BranchId");

            entity.HasIndex(e => e.CreatedBy, "IX_SupplierOrders_CreatedBy");

            entity.HasIndex(e => e.SupplierId, "IX_SupplierOrders_SupplierId");

            entity.Property(e => e.Status).HasDefaultValue("Pending");
            entity.Property(e => e.TotalAmount).HasColumnType("decimal(18, 2)");

            entity.HasOne(d => d.Branch).WithMany(p => p.SupplierOrders)
                .HasForeignKey(d => d.BranchId)
                .OnDelete(DeleteBehavior.ClientSetNull);

            entity.HasOne(d => d.CreatedByNavigation).WithMany(p => p.SupplierOrders)
                .HasForeignKey(d => d.CreatedBy)
                .OnDelete(DeleteBehavior.ClientSetNull);

            entity.HasOne(d => d.Supplier).WithMany(p => p.SupplierOrders)
                .HasForeignKey(d => d.SupplierId)
                .OnDelete(DeleteBehavior.ClientSetNull);
        });

        modelBuilder.Entity<SupplierOrderItem>(entity =>
        {
            entity.HasIndex(e => e.ItemId, "IX_SupplierOrderItems_ItemId");

            entity.HasIndex(e => e.SupplierOrderId, "IX_SupplierOrderItems_SupplierOrderId");

            entity.Property(e => e.Cost).HasColumnType("decimal(18, 2)");
            entity.Property(e => e.Quantity).HasColumnType("decimal(18, 2)");

            entity.HasOne(d => d.Item).WithMany(p => p.SupplierOrderItems)
                .HasForeignKey(d => d.ItemId)
                .OnDelete(DeleteBehavior.ClientSetNull);

            entity.HasOne(d => d.SupplierOrder).WithMany(p => p.SupplierOrderItems).HasForeignKey(d => d.SupplierOrderId);
        });

        modelBuilder.Entity<User>(entity =>
        {
            entity.HasIndex(e => e.BranchId, "IX_Users_BranchId");

            entity.HasIndex(e => e.CafeId, "IX_Users_CafeId");

            entity.HasIndex(e => e.CreatedBy, "IX_Users_CreatedBy");

            entity.HasOne(d => d.Branch).WithMany(p => p.Users)
                .HasForeignKey(d => d.BranchId)
                .OnDelete(DeleteBehavior.SetNull);

            entity.HasOne(d => d.Cafe).WithMany(p => p.Users).HasForeignKey(d => d.CafeId);

            entity.HasOne(d => d.CreatedByNavigation).WithMany(p => p.InverseCreatedByNavigation).HasForeignKey(d => d.CreatedBy);
        });

        OnModelCreatingPartial(modelBuilder);
    }

    partial void OnModelCreatingPartial(ModelBuilder modelBuilder);
}
