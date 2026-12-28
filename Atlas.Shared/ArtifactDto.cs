namespace Atlas.Shared;

public record ArtifactDto(
    int Id,
    int SiteId,
    string Name,
    string Industry,
    string Material,
    string Age,
    string Description,
    string? ImageUrl);
