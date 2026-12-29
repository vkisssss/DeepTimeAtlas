namespace Atlas.Shared;

/// <param name="Publication">Journal with volume and pages, or the publisher of a book.</param>
/// <param name="Doi">Without the https://doi.org/ prefix. If it is null, <paramref name="Url"/> is set.</param>
public record SourceDto(
    int Id,
    string Authors,
    int Year,
    string Title,
    string Publication,
    string? Doi,
    string? Url);
