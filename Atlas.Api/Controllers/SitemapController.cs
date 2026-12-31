using System.Xml.Linq;
using Atlas.Api.Data;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Atlas.Api.Controllers
{
    // Search engines cannot find the site pages by links, because the map draws them with JavaScript.
    [ApiController]
    [ApiExplorerSettings(IgnoreApi = true)]
    public class SitemapController : ControllerBase
    {
        private static readonly XNamespace Ns = "http://www.sitemaps.org/schemas/sitemap/0.9";

        private readonly AtlasDbContext _context;

        public SitemapController(AtlasDbContext context)
        {
            _context = context;
        }

        [HttpGet("/sitemap.xml")]
        public async Task<ContentResult> GetSitemap(CancellationToken cancellationToken)
        {
            var ids = await _context.Sites
                .OrderBy(s => s.Id)
                .Select(s => s.Id)
                .ToListAsync(cancellationToken);

            var root = $"{Request.Scheme}://{Request.Host}/";
            var urls = ids.Select(id => $"{root}site/{id}").Prepend(root);
            var sitemap = new XElement(Ns + "urlset",
                urls.Select(url => new XElement(Ns + "url", new XElement(Ns + "loc", url))));

            return Content($"<?xml version=\"1.0\" encoding=\"utf-8\"?>\n{sitemap}", "application/xml; charset=utf-8");
        }
    }
}
