using Atlas.Api.Caching;
using Atlas.Api.Data;
using Atlas.Api.Services;
using Microsoft.EntityFrameworkCore;
using Scalar.AspNetCore;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers(options => options.Filters.Add<DataVersionFilter>());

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
    options.UseNpgsql(builder.Configuration.GetConnectionString("DefaultConnection")));

var app = builder.Build();


using (var scope = app.Services.CreateScope())
{
    var services = scope.ServiceProvider;
    try
    {
        var context = services.GetRequiredService<AtlasDbContext>();
        var env = services.GetRequiredService<IWebHostEnvironment>();
        await DbSeeder.SeedAsync(context, env);
    }
    catch (Exception ex)
    {
        var logger = services.GetRequiredService<ILogger<Program>>();
        logger.LogCritical(ex, "Database seeding failed, so the API does not start.");
        throw;
    }
}


app.MapOpenApi();
app.MapScalarApiReference();


app.MapGet("/", async context =>
{
    context.Response.Redirect("/scalar/v1");
    await Task.CompletedTask;
});

app.UseHttpsRedirection();
app.UseCors();
app.UseResponseCompression();
app.UseOutputCache();

app.MapHealthChecks("/health");
// Without locking, a reader who leaves early cannot cancel the query for the others.
app.MapControllers().CacheOutput(policy => policy
    .Expire(TimeSpan.FromDays(1))
    .SetVaryByQuery([])
    .SetLocking(false));

app.Run();