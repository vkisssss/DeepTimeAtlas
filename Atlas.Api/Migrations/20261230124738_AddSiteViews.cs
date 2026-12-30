using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Atlas.Api.Migrations
{
    /// <inheritdoc />
    public partial class AddSiteViews : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "HasExactLocation",
                table: "Site",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<string>(
                name: "ViewCaption",
                table: "Site",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ViewCredit",
                table: "Site",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ViewKind",
                table: "Site",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ViewUrl",
                table: "Site",
                type: "text",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "HasExactLocation",
                table: "Site");

            migrationBuilder.DropColumn(
                name: "ViewCaption",
                table: "Site");

            migrationBuilder.DropColumn(
                name: "ViewCredit",
                table: "Site");

            migrationBuilder.DropColumn(
                name: "ViewKind",
                table: "Site");

            migrationBuilder.DropColumn(
                name: "ViewUrl",
                table: "Site");
        }
    }
}
