using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace IT15.Migrations
{
    /// <inheritdoc />
    public partial class AddBranchHealthForecastTables : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "BranchHealthForecasts",
                columns: table => new
                {
                    ForecastId = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    BranchId = table.Column<int>(type: "int", nullable: false),
                    ForecastDate = table.Column<DateTime>(type: "datetime2", nullable: false),
                    PredictedProfit = table.Column<decimal>(type: "decimal(18,2)", nullable: false),
                    HealthStatus = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    GeneratedAt = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_BranchHealthForecasts", x => x.ForecastId);
                    table.ForeignKey(
                        name: "FK_BranchHealthForecasts_Branches_BranchId",
                        column: x => x.BranchId,
                        principalTable: "Branches",
                        principalColumn: "BranchId",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "BranchHealthSummaries",
                columns: table => new
                {
                    SummaryId = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    BranchId = table.Column<int>(type: "int", nullable: false),
                    BaselineProfit = table.Column<decimal>(type: "decimal(18,2)", nullable: false),
                    AvgForecastProfit = table.Column<decimal>(type: "decimal(18,2)", nullable: false),
                    HealthyDays = table.Column<int>(type: "int", nullable: false),
                    AlmostUnhealthyDays = table.Column<int>(type: "int", nullable: false),
                    UnhealthyDays = table.Column<int>(type: "int", nullable: false),
                    OverallStatus = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    Trend = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    Alert = table.Column<bool>(type: "bit", nullable: false),
                    GeneratedAt = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_BranchHealthSummaries", x => x.SummaryId);
                    table.ForeignKey(
                        name: "FK_BranchHealthSummaries_Branches_BranchId",
                        column: x => x.BranchId,
                        principalTable: "Branches",
                        principalColumn: "BranchId",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_BranchHealthForecasts_BranchId",
                table: "BranchHealthForecasts",
                column: "BranchId");

            migrationBuilder.CreateIndex(
                name: "IX_BranchHealthSummaries_BranchId",
                table: "BranchHealthSummaries",
                column: "BranchId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "BranchHealthForecasts");

            migrationBuilder.DropTable(
                name: "BranchHealthSummaries");
        }
    }
}
