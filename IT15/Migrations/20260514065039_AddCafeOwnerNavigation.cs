using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace IT15.Migrations
{
    /// <inheritdoc />
    public partial class AddCafeOwnerNavigation : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "OwnerId",
                table: "Cafes",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "OwnerUserId",
                table: "Cafes",
                type: "int",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_Cafes_OwnerUserId",
                table: "Cafes",
                column: "OwnerUserId");

            migrationBuilder.AddForeignKey(
                name: "FK_Cafes_Users_OwnerUserId",
                table: "Cafes",
                column: "OwnerUserId",
                principalTable: "Users",
                principalColumn: "UserId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Cafes_Users_OwnerUserId",
                table: "Cafes");

            migrationBuilder.DropIndex(
                name: "IX_Cafes_OwnerUserId",
                table: "Cafes");

            migrationBuilder.DropColumn(
                name: "OwnerId",
                table: "Cafes");

            migrationBuilder.DropColumn(
                name: "OwnerUserId",
                table: "Cafes");
        }
    }
}
