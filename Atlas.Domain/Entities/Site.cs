namespace Atlas.Domain.Entities
{
    public class Site
    {
        public int Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public string Location { get; set; } = string.Empty;
        public double Latitude { get; set; }
        public double Longitude { get; set; }

        // Set only after a check against independent sources. Allows a close satellite view.
        public bool HasExactLocation { get; set; }

        public string Age { get; set; } = string.Empty;

        // Millions of years ago, so the start is the larger number. Age is the same range as readable text.
        public double AgeStartMa { get; set; }
        public double AgeEndMa { get; set; }

        public string? ImageUrl { get; set; }

        // A panorama on Google Maps: all four are set, or none. ViewKind is Site, Nearby or Replica.
        public string? ViewUrl { get; set; }
        public string? ViewCaption { get; set; }
        public string? ViewCredit { get; set; }
        public string? ViewKind { get; set; }

        public int SpeciesId { get; set; }
        public string? AlternativeTaxonomy { get; set; }

        public List<Artifact> Artifacts { get; set; } = new();
        public List<Source> Sources { get; set; } = new();
    }
}