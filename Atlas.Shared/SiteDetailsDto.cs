namespace Atlas.Shared;

/// <summary>Everything the page of one site shows.</summary>
/// <param name="HasExactLocation">The coordinates are good enough for a close satellite view.</param>
/// <param name="ViewUrl">A panorama on Google Maps. If it is null, the other View fields are too.</param>
/// <param name="ViewKind">What the panorama shows: Site, Nearby or Replica.</param>
public record SiteDetailsDto(
    int Id,
    string Name,
    string Location,
    double Latitude,
    double Longitude,
    bool HasExactLocation,
    string Age,
    double AgeStartMa,
    double AgeEndMa,
    int SpeciesId,
    string? ImageUrl,
    string? ViewUrl,
    string? ViewCaption,
    string? ViewCredit,
    string? ViewKind,
    string? AlternativeTaxonomy,
    IReadOnlyList<ArtifactDto> Artifacts,
    IReadOnlyList<SourceDto> Sources);
