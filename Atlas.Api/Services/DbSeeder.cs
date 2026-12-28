using Atlas.Api.Data;
using Atlas.Domain;
using Atlas.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using System.Text.Json;

namespace Atlas.Api.Services
{
    public static class DbSeeder
    {
        public static async Task SeedAsync(AtlasDbContext context, IWebHostEnvironment env)
        {
            var options = new JsonSerializerOptions
            {
                PropertyNameCaseInsensitive = true
            };

            var speciesPath = GetFilePath(env, "species.json");
            if (File.Exists(speciesPath))
            {
                var json = await File.ReadAllTextAsync(speciesPath);
                var speciesList = JsonSerializer.Deserialize<List<Species>>(json, options);
                if (speciesList != null && speciesList.Count > 0)
                {
                    var existingSpecies = await context.Species.ToDictionaryAsync(s => s.Id);

                    foreach (var species in speciesList)
                    {
                        if (existingSpecies.TryGetValue(species.Id, out var existing))
                        {
                            existing.ColorHex = species.ColorHex;
                        }
                        else
                        {
                            await context.Species.AddAsync(species);
                        }
                    }

                    await context.SaveChangesAsync();
                }
            }

            var sitesPath = GetFilePath(env, "sites.json");
            if (File.Exists(sitesPath))
            {
                var json = await File.ReadAllTextAsync(sitesPath);
                var siteDtos = JsonSerializer.Deserialize<List<SiteJsonDto>>(json, options);

                if (siteDtos != null && siteDtos.Count > 0)
                {
                    var speciesIds = await context.Species
                        .Select(s => s.Id)
                        .ToListAsync();

                    var unknownSpecies = siteDtos.FirstOrDefault(s => !speciesIds.Contains(s.SpeciesId));
                    if (unknownSpecies != null)
                    {
                        throw new InvalidOperationException(
                            $"Site '{unknownSpecies.Name}' references unknown SpeciesId {unknownSpecies.SpeciesId}.");
                    }

                    var duplicateId = siteDtos.GroupBy(s => s.Id).FirstOrDefault(g => g.Count() > 1);
                    if (duplicateId != null)
                    {
                        throw new InvalidOperationException($"sites.json contains duplicate Id {duplicateId.Key}.");
                    }

                    var invalidAge = siteDtos.FirstOrDefault(s => s.AgeEndMa <= 0 || s.AgeStartMa < s.AgeEndMa);
                    if (invalidAge != null)
                    {
                        throw new InvalidOperationException(
                            $"Site {invalidAge.Id} needs AgeStartMa >= AgeEndMa > 0, in millions of years ago.");
                    }

                    var existingSites = await context.Site.ToListAsync();
                    var existingSiteIds = existingSites.Select(s => s.Id).ToHashSet();

                    // Bring already seeded sites in line with the JSON. Names are not unique, so prefer the entry with the same Id, then the same age.
                    foreach (var site in existingSites)
                    {
                        var dto = siteDtos.FirstOrDefault(s => s.Id == site.Id && s.Name == site.Name)
                            ?? siteDtos.FirstOrDefault(s => s.Name == site.Name && s.Age == site.Age)
                            ?? siteDtos.FirstOrDefault(s => s.Name == site.Name);

                        if (dto != null)
                        {
                            site.Latitude = dto.Latitude;
                            site.Longitude = dto.Longitude;
                            site.SpeciesId = dto.SpeciesId;
                            site.Age = dto.Age;
                            site.AgeStartMa = dto.AgeStartMa;
                            site.AgeEndMa = dto.AgeEndMa;
                            site.ImageUrl = dto.ImageUrl;
                            site.AlternativeTaxonomy = dto.AlternativeTaxonomy;
                        }
                    }

                    foreach (var dto in siteDtos.Where(s => !existingSiteIds.Contains(s.Id)))
                    {
                        var site = new Site
                        {
                            Id = dto.Id,
                            Name = dto.Name,
                            Location = dto.Location,
                            Age = dto.Age,
                            AgeStartMa = dto.AgeStartMa,
                            AgeEndMa = dto.AgeEndMa,
                            Latitude = dto.Latitude,
                            Longitude = dto.Longitude,
                            ImageUrl = dto.ImageUrl,
                            SpeciesId = dto.SpeciesId,
                            AlternativeTaxonomy = dto.AlternativeTaxonomy
                        };

                        await context.Site.AddAsync(site);
                    }

                    await context.SaveChangesAsync();

                    // Explicit Ids do not advance the identity sequence.
                    await context.Database.ExecuteSqlRawAsync(
                        """SELECT setval(pg_get_serial_sequence('"Site"', 'Id'), (SELECT max("Id") FROM "Site"))""");
                }
            }

            if (!await context.Artifacts.AnyAsync())
            {
                var artifactsPath = GetFilePath(env, "artifacts.json");
                if (File.Exists(artifactsPath))
                {
                    var json = await File.ReadAllTextAsync(artifactsPath);
                    var groups = JsonSerializer.Deserialize<List<SiteArtifactsGroupDto>>(json, options);

                    if (groups != null && groups.Count > 0)
                    {
                        var allSites = await context.Site.ToListAsync();

                        foreach (var group in groups)
                        {
                            var matchedSite = allSites.FirstOrDefault(s =>
                                s.Name.Equals(group.SiteName, StringComparison.OrdinalIgnoreCase));

                            if (matchedSite == null || group.Artifacts.Count == 0)
                                continue;

                            foreach (var item in group.Artifacts)
                            {
                                var artifact = new Artifact
                                {
                                    Name = item.Name,
                                    Industry = item.Industry,
                                    Material = item.Material,
                                    Age = item.Age,
                                    Description = item.Description,
                                    ImageUrl = item.ImageUrl,
                                    SiteId = matchedSite.Id
                                };

                                await context.Artifacts.AddAsync(artifact);
                            }
                        }

                        await context.SaveChangesAsync();
                    }
                }
            }
        }

        private static string GetFilePath(IWebHostEnvironment env, string fileName)
        {
            var path = Path.Combine(env.ContentRootPath, "..", "data", fileName);
            if (File.Exists(path))
            {
                return path;
            }

            return Path.Combine(env.ContentRootPath, "data", fileName);
        }
    }

    public class SiteJsonDto
    {
        public int Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public string Location { get; set; } = string.Empty;
        public string Age { get; set; } = string.Empty;
        public double AgeStartMa { get; set; }
        public double AgeEndMa { get; set; }
        public double Latitude { get; set; }
        public double Longitude { get; set; }
        public int SpeciesId { get; set; }
        public string? AlternativeTaxonomy { get; set; }
        public string? ImageUrl { get; set; }
    }

    public class SiteArtifactsGroupDto
    {
        public string SiteName { get; set; } = string.Empty;
        public List<ArtifactJsonDto> Artifacts { get; set; } = new();
    }

    public class ArtifactJsonDto
    {
        public string Name { get; set; } = string.Empty;
        public string Industry { get; set; } = string.Empty;
        public string Material { get; set; } = string.Empty;
        public string Age { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        public string? ImageUrl { get; set; }
    }
}