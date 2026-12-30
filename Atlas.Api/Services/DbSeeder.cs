using Atlas.Api.Data;
using Atlas.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using System.Text.Json;
using System.Text.RegularExpressions;

namespace Atlas.Api.Services
{
    /// <summary>
    /// Brings the database in line with the JSON files in the data folder. Rows are matched by Id.
    /// Rows that are missing from the JSON are left alone. Only the links between sites and
    /// sources are removed, so that a wrong citation can be taken off a site.
    /// </summary>
    public static class DbSeeder
    {
        private static readonly JsonSerializerOptions JsonOptions = new() { PropertyNameCaseInsensitive = true };

        private static readonly string[] ViewKinds = ["Site", "Nearby", "Replica"];

        private record SiteArtifacts(int SiteId, List<Artifact> Artifacts);

        private record SourceEntry(
            int Id, string Authors, int Year, string Title, string Publication, string? Doi, string? Url, List<int> SiteIds);

        public static async Task SeedAsync(AtlasDbContext context, IWebHostEnvironment env)
        {
            var species = await ReadAsync<Species>(env, "species.json");
            var sites = await ReadAsync<Site>(env, "sites.json");
            var artifacts = Flatten(await ReadAsync<SiteArtifacts>(env, "artifacts.json"));
            var sourceEntries = await ReadAsync<SourceEntry>(env, "sources.json");

            Validate(species, sites, artifacts);
            ValidateSources(sourceEntries, sites);

            var sources = sourceEntries.ConvertAll(ToSource);
            var links = sourceEntries
                .SelectMany(e => e.SiteIds, (e, siteId) => new SiteSource { SiteId = siteId, SourceId = e.Id })
                .ToList();

            await UpsertAsync(context, species, s => s.Id);
            await UpsertAsync(context, sites, s => s.Id);
            await UpsertAsync(context, artifacts, a => a.Id);
            await UpsertAsync(context, sources, s => s.Id);
            await SyncLinksAsync(context, links);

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

        private static Source ToSource(SourceEntry entry) => new()
        {
            Id = entry.Id,
            Authors = entry.Authors,
            Year = entry.Year,
            Title = entry.Title,
            Publication = entry.Publication,
            Doi = entry.Doi,
            Url = entry.Url
        };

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

            var invalidView = sites.Find(s => !HasValidView(s));
            if (invalidView != null)
            {
                throw new InvalidOperationException(
                    $"Site {invalidView.Id} needs a Google Maps ViewUrl, a ViewCaption, a ViewCredit and a ViewKind "
                    + $"({string.Join(", ", ViewKinds)}), or none of them.");
            }

            var siteIds = sites.Select(s => s.Id).ToHashSet();
            var unknownSite = artifacts.Find(a => !siteIds.Contains(a.SiteId));
            if (unknownSite != null)
            {
                throw new InvalidOperationException(
                    $"Artifact '{unknownSite.Name}' references unknown SiteId {unknownSite.SiteId}.");
            }
        }

        private static bool HasValidView(Site site)
        {
            string?[] fields = [site.ViewUrl, site.ViewCaption, site.ViewCredit, site.ViewKind];
            if (fields.All(f => f == null)) return true;

            return fields.All(f => !string.IsNullOrWhiteSpace(f))
                && site.ViewUrl!.StartsWith("https://www.google.com/maps/", StringComparison.Ordinal)
                && ViewKinds.Contains(site.ViewKind);
        }

        private static void ValidateSources(List<SourceEntry> sources, List<Site> sites)
        {
            EnsureValidIds(sources.Select(s => s.Id), "sources.json");

            var siteIds = sites.Select(s => s.Id).ToHashSet();
            var dois = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

            foreach (var source in sources)
            {
                var error = FindError(source);
                if (error != null) throw new InvalidOperationException($"Source {source.Id} {error}.");
            }

            string? FindError(SourceEntry source)
            {
                if (string.IsNullOrWhiteSpace(source.Authors)
                    || string.IsNullOrWhiteSpace(source.Title)
                    || string.IsNullOrWhiteSpace(source.Publication)
                    || source.Year <= 0)
                    return "needs Authors, Year, Title and Publication";

                if (source.Doi == null && source.Url == null) return "needs a Doi or a Url";
                if (source.Doi != null && !Regex.IsMatch(source.Doi, @"^10\.\d{4,9}/\S+$"))
                    return $"has an invalid Doi '{source.Doi}'";
                if (source.Doi != null && !dois.Add(source.Doi)) return $"repeats Doi {source.Doi}";
                if (source.Url != null && !IsWebAddress(source.Url)) return $"has an invalid Url '{source.Url}'";

                if (source.SiteIds is not { Count: > 0 }) return "needs at least one entry in SiteIds";
                if (source.SiteIds.Distinct().Count() != source.SiteIds.Count) return "lists the same site twice";

                var unknown = source.SiteIds.FindAll(id => !siteIds.Contains(id));
                return unknown.Count > 0 ? $"references unknown SiteId {unknown[0]}" : null;
            }
        }

        private static bool IsWebAddress(string url) =>
            Uri.TryCreate(url, UriKind.Absolute, out var uri)
            && (uri.Scheme == Uri.UriSchemeHttp || uri.Scheme == Uri.UriSchemeHttps);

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

        private static async Task SyncLinksAsync(AtlasDbContext context, List<SiteSource> links)
        {
            var wanted = links.ToDictionary(l => (l.SiteId, l.SourceId));
            var existing = await context.SiteSources.ToListAsync();

            context.RemoveRange(existing.Where(l => !wanted.ContainsKey((l.SiteId, l.SourceId))));
            existing.ForEach(l => wanted.Remove((l.SiteId, l.SourceId)));
            context.AddRange(wanted.Values);
        }

        // Explicit Ids do not advance the identity sequences.
        private static Task AdvanceIdentitySequencesAsync(AtlasDbContext context) =>
            context.Database.ExecuteSqlRawAsync("""
                SELECT setval(pg_get_serial_sequence('"Species"', 'Id'), (SELECT max("Id") FROM "Species"));
                SELECT setval(pg_get_serial_sequence('"Site"', 'Id'), (SELECT max("Id") FROM "Site"));
                SELECT setval(pg_get_serial_sequence('"Artifacts"', 'Id'), (SELECT max("Id") FROM "Artifacts"));
                SELECT setval(pg_get_serial_sequence('"Sources"', 'Id'), (SELECT max("Id") FROM "Sources"));
                """);
    }
}
