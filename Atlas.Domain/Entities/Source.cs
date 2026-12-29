namespace Atlas.Domain.Entities
{
    /// <summary>A publication. One publication can support several sites.</summary>
    public class Source
    {
        public int Id { get; set; }
        public string Authors { get; set; } = string.Empty;
        public int Year { get; set; }
        public string Title { get; set; } = string.Empty;

        // Journal with volume and pages, or the publisher of a book.
        public string Publication { get; set; } = string.Empty;

        // Without the https://doi.org/ prefix. Publications without a DOI need a Url.
        public string? Doi { get; set; }
        public string? Url { get; set; }
    }
}
