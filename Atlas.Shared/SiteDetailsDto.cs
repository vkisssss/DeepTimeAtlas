namespace Atlas.Shared;

/// <summary>Everything the page of one site shows.</summary>
public record SiteDetailsDto(
    int Id,
    string Name,
    string Location,
    double Latitude,
    double Longitude,
    string Age,
    double AgeStartMa,
    double AgeEndMa,
    int SpeciesId,
    string? ImageUrl,
    string? AlternativeTaxonomy,
    IReadOnlyList<ArtifactDto> Artifacts,
    IReadOnlyList<SourceDto> Sources);
