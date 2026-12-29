using Microsoft.EntityFrameworkCore;
using Atlas.Domain.Entities;

namespace Atlas.Api.Data
{
    public class AtlasDbContext : DbContext
    {
        public AtlasDbContext(DbContextOptions<AtlasDbContext> options) : base(options)
        {
        }

        public DbSet<Artifact> Artifacts => Set<Artifact>();
        public DbSet<Species> Species => Set<Species>();
        public DbSet<Site> Sites => Set<Site>();

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            modelBuilder.Entity<Site>(site =>
            {
                site.ToTable("Site");
                site.HasOne<Species>()
                    .WithMany()
                    .HasForeignKey(s => s.SpeciesId)
                    .OnDelete(DeleteBehavior.Restrict);
            });
        }
    }
}
