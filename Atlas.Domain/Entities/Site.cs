namespace Atlas.Domain.Entities
{
    public class Site
    {
        public int Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public string Location { get; set; } = string.Empty;
        public double Latitude { get; set; }
        public double Longitude { get; set; }
        public string Age { get; set; } = string.Empty;

        // Millions of years ago, so the start is the larger number. Age is the same range as readable text.
        public double AgeStartMa { get; set; }
        public double AgeEndMa { get; set; }

        public string? ImageUrl { get; set; }
        public int SpeciesId { get; set; }
        public string? AlternativeTaxonomy { get; set; }

        public List<Artifact> Artifacts { get; set; } = new();
        public List<Source> Sources { get; set; } = new();
    }
}