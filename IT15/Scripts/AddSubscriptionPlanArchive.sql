-- Run this script against your Brewlytics database (e.g. cafe_DB) in SSMS or sqlcmd.
-- Adds soft-archive columns for subscription plans (matches EF6 migration AddPlanArchive).
--
-- Prefer EF Core from the project folder: dotnet ef database update
-- (applies the same change via Data/EfCoreMigrations/InitialBaseline).

IF NOT EXISTS (
    SELECT 1 FROM sys.columns
    WHERE object_id = OBJECT_ID(N'dbo.SubscriptionPlans') AND name = N'IsArchived'
)
BEGIN
    ALTER TABLE dbo.SubscriptionPlans ADD IsArchived BIT NOT NULL CONSTRAINT DF_SubscriptionPlans_IsArchived DEFAULT (0);
END
GO

IF NOT EXISTS (
    SELECT 1 FROM sys.columns
    WHERE object_id = OBJECT_ID(N'dbo.SubscriptionPlans') AND name = N'ArchivedAt'
)
BEGIN
    ALTER TABLE dbo.SubscriptionPlans ADD ArchivedAt DATETIME NULL;
END
GO
