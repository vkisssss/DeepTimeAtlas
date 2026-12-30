using Atlas.Api.Data;
using Atlas.Api.Mapping;
using Atlas.Shared;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Atlas.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class SpeciesController : ControllerBase
    {
        private readonly AtlasDbContext _context;

        public SpeciesController(AtlasDbContext context)
        {
            _context = context;
        }

        [HttpGet]
        public async Task<ActionResult<IEnumerable<SpeciesDto>>> GetSpecies(CancellationToken cancellationToken)
        {
            return await _context.Species
                .OrderBy(s => s.Id)
                .Select(DtoProjections.ToSpecies)
                .ToListAsync(cancellationToken);
        }
    }
}
