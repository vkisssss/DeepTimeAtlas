using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Atlas.Api.Migrations
{
    /// <summary>
    /// Data-only migration: site 49 described the same skull as site 36 and is no longer in sites.json.
    /// Does nothing on an empty database.
    /// </summary>
    public partial class RemoveDuplicateElandsfontein : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("""DELETE FROM "Site" WHERE "Id" = 49 AND "Name" = 'Elandsfontein';""");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            // Data cleanup only: the duplicate is intentionally not restored.
        }
    }
}
