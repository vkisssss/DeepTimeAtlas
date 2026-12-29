using Atlas.Api.Data;
using Atlas.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using System.Text.Json;

namespace Atlas.Api.Services
{
    /// <summary>
    /// Brings the database in line with the JSON files in the data folder. Rows are matched by Id.
    /// Rows that are missing from the JSON are left alone.
    /// </summary>
    public static class DbSeeder
    {
        private static readonly JsonSerializerOptions JsonOptions = new() { PropertyNameCaseInsensitive = true };

        private record SiteArtifacts(int SiteId, List<Artifact> Artifacts);

        public static async Task SeedAsync(AtlasDbContext context, IWebHostEnvironment env)
        {
            var species = await ReadAsync<Species>(env, "species.json");
            var sites = await ReadAsync<Site>(env, "sites.json");
            var artifacts = Flatten(await ReadAsync<SiteArtifacts>(env, "artifacts.json"));

            Validate(species, sites, artifacts);

            await UpsertAsync(context, species, s => s.Id);
            await UpsertAsync(context, sites, s => s.Id);
            await UpsertAsync(context, artifacts, a => a.Id);

            // One call, so the database gets either all changes or none.
            await context.SaveChangesAsync();
            await AdvanceIdentitySequencesAsync(context);
        }

        private static async Task<List<T>> ReadAsync<T>(IWebHostEnvironment env, string fileName)
        {
            await using var stream = File.OpenRead(Path.Combine(env.ContentRootPath, "data", fileName));
            return await JsonSerializer.DeserializeAsync<List<T>>(stream, JsonOptions)
                ?? throw new InvalidOperationException($"{fileName} is empty.");
        }

        private static List<Artifact> Flatten(List<SiteArtifacts> groups)
        {
            foreach (var group in groups)
            {
                group.Artifacts.ForEach(a => a.SiteId = group.SiteId);
            }

            return groups.SelectMany(g => g.Artifacts).ToList();
        }

        private static void Validate(List<Species> species, List<Site> sites, List<Artifact> artifacts)
        {
            EnsureValidIds(species.Select(s => s.Id), "species.json");
            EnsureValidIds(sites.Select(s => s.Id), "sites.json");
            EnsureValidIds(artifacts.Select(a => a.Id), "artifacts.json");

            var speciesIds = species.Select(s => s.Id).ToHashSet();
            var unknownSpecies = sites.Find(s => !speciesIds.Contains(s.SpeciesId));
            if (unknownSpecies != null)
            {
                throw new InvalidOperationException(
                    $"Site '{unknownSpecies.Name}' references unknown SpeciesId {unknownSpecies.SpeciesId}.");
            }

            var invalidAge = sites.Find(s => s.AgeEndMa <= 0 || s.AgeStartMa < s.AgeEndMa);
            if (invalidAge != null)
            {
                throw new InvalidOperationException(
                    $"Site {invalidAge.Id} needs AgeStartMa >= AgeEndMa > 0, in millions of years ago.");
            }

            var siteIds = sites.Select(s => s.Id).ToHashSet();
            var unknownSite = artifacts.Find(a => !siteIds.Contains(a.SiteId));
            if (unknownSite != null)
            {
                throw new InvalidOperationException(
                    $"Artifact '{unknownSite.Name}' references unknown SiteId {unknownSite.SiteId}.");
            }
        }

        private static void EnsureValidIds(IEnumerable<int> ids, string fileName)
        {
            var seen = new HashSet<int>();
            foreach (var id in ids)
            {
                // A missing Id is read as 0.
                if (id <= 0) throw new InvalidOperationException($"{fileName} contains an entry without a positive Id.");
                if (!seen.Add(id)) throw new InvalidOperationException($"{fileName} contains duplicate Id {id}.");
            }
        }

        private static async Task UpsertAsync<T>(AtlasDbContext context, List<T> items, Func<T, int> getId)
            where T : class
        {
            var existing = await context.Set<T>().ToDictionaryAsync(getId);

            foreach (var item in items)
            {
                if (existing.TryGetValue(getId(item), out var current))
                {
                    context.Entry(current).CurrentValues.SetValues(item);
                }
                else
                {
                    context.Add(item);
                }
            }
        }

        // Explicit Ids do not advance the identity sequences.
        private static Task AdvanceIdentitySequencesAsync(AtlasDbContext context) =>
            context.Database.ExecuteSqlRawAsync("""
                SELECT setval(pg_get_serial_sequence('"Species"', 'Id'), (SELECT max("Id") FROM "Species"));
                SELECT setval(pg_get_serial_sequence('"Site"', 'Id'), (SELECT max("Id") FROM "Site"));
                SELECT setval(pg_get_serial_sequence('"Artifacts"', 'Id'), (SELECT max("Id") FROM "Artifacts"));
                """);
    }
}
