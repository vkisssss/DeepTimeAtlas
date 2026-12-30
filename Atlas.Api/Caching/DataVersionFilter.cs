using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;

namespace Atlas.Api.Caching;

/// <summary>
/// Marks successful answers with the version of the data. The data changes only when the API starts,
/// so every start is a new version. Browsers ask each time, and get 304 until the API has restarted.
/// </summary>
public class DataVersionFilter : IResultFilter
{
    private static readonly string ETag = $"W/\"{Guid.NewGuid():N}\"";

    public void OnResultExecuting(ResultExecutingContext context)
    {
        if (context.Result is not ObjectResult { StatusCode: null or StatusCodes.Status200OK }) return;

        context.HttpContext.Response.Headers.ETag = ETag;
        context.HttpContext.Response.Headers.CacheControl = "no-cache";
    }

    public void OnResultExecuted(ResultExecutedContext context)
    {
    }
}
