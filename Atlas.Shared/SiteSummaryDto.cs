namespace Atlas.Shared;

/// <summary>What the map and the search need. The note and the artifacts are in <see cref="SiteDetailsDto"/>.</summary>
/// <param name="Age">The age range as readable text.</param>
/// <param name="AgeStartMa">The older end of the range, in millions of years ago.</param>
/// <param name="AgeEndMa">The younger end of the range, in millions of years ago.</param>
/// <param name="ViewUrl">A panorama on Google Maps, if there is one.</param>
/// <param name="ViewKind">What the panorama shows: Site, Nearby or Replica.</param>
public record SiteSummaryDto(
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
    string? ViewUrl,
    string? ViewKind);
