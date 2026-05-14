using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace IT15.Data.EfCoreMigrations;

/// <summary>
/// Removes the duplicate shadow foreign key column 'SubscriptionPlanPlanId' from the Subscriptions table.
/// The Subscription.PlanId column is the correct and only foreign key needed for the SubscriptionPlan relationship.
/// </summary>
public partial class RemoveSubscriptionPlanDuplicateForeignKey : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        // Drop the foreign key constraint for the duplicate column if it exists
        migrationBuilder.DropForeignKey(
            name: "FK_Subscriptions_SubscriptionPlans_SubscriptionPlanPlanId",
            table: "Subscriptions");

        // Drop the index for the duplicate column
        migrationBuilder.DropIndex(
            name: "IX_Subscriptions_SubscriptionPlanPlanId",
            table: "Subscriptions");

        // Drop the duplicate column
        migrationBuilder.DropColumn(
            name: "SubscriptionPlanPlanId",
            table: "Subscriptions");
    }

    protected override void Down(MigrationBuilder migrationBuilder)
    {
        // Add the column back
        migrationBuilder.AddColumn<int>(
            name: "SubscriptionPlanPlanId",
            table: "Subscriptions",
            type: "int",
            nullable: true);

        // Create the index
        migrationBuilder.CreateIndex(
            name: "IX_Subscriptions_SubscriptionPlanPlanId",
            table: "Subscriptions",
            column: "SubscriptionPlanPlanId");

        // Create the foreign key
        migrationBuilder.AddForeignKey(
            name: "FK_Subscriptions_SubscriptionPlans_SubscriptionPlanPlanId",
            table: "Subscriptions",
            column: "SubscriptionPlanPlanId",
            principalTable: "SubscriptionPlans",
            principalColumn: "PlanId");
    }
}
