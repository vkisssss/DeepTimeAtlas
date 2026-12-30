using Atlas.Api.Caching;
using Atlas.Api.Data;
using Atlas.Api.Services;
using Microsoft.AspNetCore.Diagnostics.HealthChecks;
using Microsoft.EntityFrameworkCore;
using Scalar.AspNetCore;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers(options => options.Filters.Add<DataVersionFilter>());

// Only for development, where the client has its own port. In production both share one origin.
builder.Services.AddCors(options =>
{
    options.AddDefaultPolicy(policy =>
    {
        policy.AllowAnyOrigin().AllowAnyMethod().AllowAnyHeader();
    });
});

// The answers are public and hold no secrets, so compressing them over HTTPS is safe.
builder.Services.AddResponseCompression(options => options.EnableForHttps = true);

// The cache lives in memory, so a restart, the only moment the data changes, clears it.
builder.Services.AddOutputCache();

builder.Services.AddHealthChecks().AddDbContextCheck<AtlasDbContext>();

builder.Services.AddOpenApi();

builder.Services.AddDbContext<AtlasDbContext>(options =>
    options.UseNpgsql(
        ConnectionStrings.Normalize(builder.Configuration.GetConnectionString("DefaultConnection")),
        // A database that sleeps when idle drops its open connections.
        npgsql => npgsql.EnableRetryOnFailure()));

var app = builder.Build();


using (var scope = app.Services.CreateScope())
{
    var services = scope.ServiceProvider;
    try
    {
        var context = services.GetRequiredService<AtlasDbContext>();
        var env = services.GetRequiredService<IWebHostEnvironment>();
        await context.Database.MigrateAsync();
        await DbSeeder.SeedAsync(context, env);
    }
    catch (Exception ex)
    {
        var logger = services.GetRequiredService<ILogger<Program>>();
        logger.LogCritical(ex, "Database migration or seeding failed, so the API does not start.");
        throw;
    }
}


app.MapOpenApi();
app.MapScalarApiReference();

app.UseHttpsRedirection();
if (app.Environment.IsDevelopment()) app.UseCors();
app.UseResponseCompression();
app.UseOutputCache();

app.MapHealthChecks("/health");
// For the hosting platform: frequent checks of the database would never let it sleep.
app.MapHealthChecks("/alive", new HealthCheckOptions { Predicate = _ => false });
// Without locking, a reader who leaves early cannot cancel the query for the others.
app.MapControllers().CacheOutput(policy => policy
    .Expire(TimeSpan.FromDays(1))
    .SetVaryByQuery([])
    .SetLocking(false));

// The Dockerfile puts the published client next to the API. In development the client runs on its own.
var clientAssets = Path.Combine(AppContext.BaseDirectory, "Atlas.Client.staticwebassets.endpoints.json");
if (File.Exists(clientAssets))
{
    app.MapStaticAssets(clientAssets);
    app.MapFallback("/api/{**path}", () => Results.NotFound());
    // Pages such as /site/99 exist only in the browser, so they all get index.html.
    app.MapFallbackToFile("index.html");
}
else
{
    app.MapGet("/", () => Results.Redirect("/scalar/v1"));
}

app.Run();