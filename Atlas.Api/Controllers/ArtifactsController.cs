using Atlas.Api.Data;
using Atlas.Api.Mapping;
using Atlas.Shared;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Atlas.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class ArtifactsController : ControllerBase
    {
        private readonly AtlasDbContext _context;

        public ArtifactsController(AtlasDbContext context)
        {
            _context = context;
        }

        [HttpGet]
        public async Task<ActionResult<IEnumerable<ArtifactDto>>> GetArtifacts(CancellationToken cancellationToken)
        {
            return await _context.Artifacts
                .OrderBy(a => a.Id)
                .Select(DtoProjections.ToArtifact)
                .ToListAsync(cancellationToken);
        }
    }
}
