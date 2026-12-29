using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Atlas.Api.Migrations
{
    /// <inheritdoc />
    public partial class AddSiteSpeciesForeignKey : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateIndex(
                name: "IX_Site_SpeciesId",
                table: "Site",
                column: "SpeciesId");

            migrationBuilder.AddForeignKey(
                name: "FK_Site_Species_SpeciesId",
                table: "Site",
                column: "SpeciesId",
                principalTable: "Species",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Site_Species_SpeciesId",
                table: "Site");

            migrationBuilder.DropIndex(
                name: "IX_Site_SpeciesId",
                table: "Site");
        }
    }
}
