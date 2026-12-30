using System.Linq.Expressions;
using Atlas.Domain.Entities;
using Atlas.Shared;

namespace Atlas.Api.Mapping;

/// <summary>EF Core translates these to SQL, so a query reads only the columns it returns.</summary>
public static class DtoProjections
{
    public static readonly Expression<Func<Species, SpeciesDto>> ToSpecies = s =>
        new SpeciesDto(s.Id, s.Slug, s.Name, s.Description, s.ColorHex);

    public static readonly Expression<Func<Artifact, ArtifactDto>> ToArtifact = a =>
        new ArtifactDto(a.Id, a.SiteId, a.Name, a.Industry, a.Material, a.Age, a.Description, a.ImageUrl);

    public static readonly Expression<Func<Source, SourceDto>> ToSource = s =>
        new SourceDto(s.Id, s.Authors, s.Year, s.Title, s.Publication, s.Doi, s.Url);

    public static readonly Expression<Func<Site, SiteSummaryDto>> ToSiteSummary = s =>
        new SiteSummaryDto(
            s.Id, s.Name, s.Location, s.Latitude, s.Longitude,
            s.Age, s.AgeStartMa, s.AgeEndMa, s.SpeciesId, s.ImageUrl, s.ViewUrl, s.ViewKind);

    public static readonly Expression<Func<Site, SiteDetailsDto>> ToSiteDetails = s =>
        new SiteDetailsDto(
            s.Id, s.Name, s.Location, s.Latitude, s.Longitude, s.HasExactLocation,
            s.Age, s.AgeStartMa, s.AgeEndMa, s.SpeciesId, s.ImageUrl,
            s.ViewUrl, s.ViewCaption, s.ViewCredit, s.ViewKind, s.AlternativeTaxonomy,
            s.Artifacts.AsQueryable().OrderBy(a => a.Id).Select(ToArtifact).ToList(),
            s.Sources.AsQueryable().OrderBy(x => x.Year).ThenBy(x => x.Authors).Select(ToSource).ToList());
}
