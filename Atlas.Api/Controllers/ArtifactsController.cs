using Atlas.Api.Data;
using Atlas.Domain.Entities;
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
        public async Task<ActionResult<IEnumerable<Artifact>>> GetArtifacts()
        {
            return await _context.Artifacts.ToListAsync();
        }
    }
}

