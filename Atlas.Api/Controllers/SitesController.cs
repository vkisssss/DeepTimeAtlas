using Atlas.Api.Data;
using Atlas.Api.Mapping;
using Atlas.Shared;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Atlas.Api.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class SitesController : ControllerBase
    {
        private readonly AtlasDbContext _context;

        public SitesController(AtlasDbContext context)
        {
            _context = context;
        }

        [HttpGet]
        public async Task<ActionResult<IEnumerable<SiteSummaryDto>>> GetSites(CancellationToken cancellationToken)
        {
            return await _context.Sites
                .OrderBy(s => s.Id)
                .Select(DtoProjections.ToSiteSummary)
                .ToListAsync(cancellationToken);
        }

        [HttpGet("{id:int}")]
        public async Task<ActionResult<SiteDetailsDto>> GetSite(int id, CancellationToken cancellationToken)
        {
            var site = await _context.Sites
                .Where(s => s.Id == id)
                .Select(DtoProjections.ToSiteDetails)
                .FirstOrDefaultAsync(cancellationToken);

            return site is null ? NotFound() : site;
        }
    }
}
