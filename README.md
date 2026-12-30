# Human Evolution Atlas

[![Build](https://github.com/vkisssss/DeepTimeAtlas/actions/workflows/build.yml/badge.svg)](https://github.com/vkisssss/DeepTimeAtlas/actions/workflows/build.yml)

An interactive map of human evolution, prehistoric migrations and early civilizations, from 2 million to 4,000 years ago.

**[Open the atlas](https://deep-time-atlas.onrender.com)**. It runs on a free plan, so the first visit after a pause can take about a minute.

![The timeline moving from 2 million to 4,000 years ago: sites, ranges and migration routes appear and fade on the map](docs/timeline.gif)

Drag the timeline down through the layers and the map goes back in time: archaeological sites appear, fade and disappear, migration routes grow, and the ranges of human species shift.

## What it does

- **161 sites** with age, location, coordinates and a scientific note on dating, finds and taxonomy
- **8 species and lineages**, from *Homo erectus* to *Homo sapiens*, each with its own color
- **6 migration waves** drawn step by step through dated sites
- **A timeline shaped like a stratigraphic section**, non-linear, because most sites are younger than 100,000 years
- **A Play button** that runs through all 2 million years in about 35 seconds
- **A species filter**: click species in the legend to show only their sites, ranges and routes
- **Site search** by name or country; picking a result moves the map and, if needed, the timeline to that site
- **Shareable addresses**: the age and the species filter are in the URL, for example `/?ma=0.43&species=5`
- **A map without modern borders** at continental zoom; OpenStreetMap appears when you zoom in on a site
- **A page for every site**, with photographs and stone tools where available
- **Panoramas for 15 sites**: one click opens Google Maps at the find spot or as close as possible, with a caption that says what is really in view. Another 8 sites link to a close satellite view
- **Sources** with DOI links on the first 16 site pages; one publication can support several sites
- Works on phones, with the keyboard, and explains itself when the API is down

![Site page](docs/site.jpg)

## Tech stack

| Layer | Technology |
|---|---|
| Client | Blazor WebAssembly (.NET 10), Leaflet through JS interop |
| API | ASP.NET Core Web API (.NET 10), OpenAPI with Scalar |
| Data | Entity Framework Core, PostgreSQL 16 in Docker |
| Basemap | Natural Earth land outlines, OpenStreetMap tiles |

```
DeepTimeAtlas/
├── Atlas.Api/       # API, EF Core migrations, seeder
│   └── data/        # sites, species, artifacts and sources as JSON
├── Atlas.Client/    # Blazor client; the map lives in wwwroot/map.js
├── Atlas.Domain/    # entities
├── Atlas.Shared/    # DTOs shared by the API and the client
├── docker-compose.yml   # local database
├── Dockerfile           # API and client in one image
└── render.yaml          # hosting settings
```

## Run it locally

You need the [.NET 10 SDK](https://dotnet.microsoft.com/download) or newer, and Docker. The commands are for PowerShell.

1. Choose a database password: copy `.env.example` to `.env` and fill in `POSTGRES_PASSWORD`.

   ```powershell
   Copy-Item .env.example .env
   ```

2. Start PostgreSQL.

   ```powershell
   docker compose up -d
   ```

3. Give the API the same password. It is stored in .NET user secrets, outside the repository.

   ```powershell
   dotnet user-secrets set "ConnectionStrings:DefaultConnection" "Host=localhost;Port=5432;Database=atlas_db;Username=postgres;Password=YOUR_PASSWORD" --project Atlas.Api
   ```

4. Trust the local HTTPS certificate, once per computer.

   ```powershell
   dotnet dev-certs https --trust
   ```

5. Start the API and the client in two terminals. When the API starts, it applies the migrations and fills the tables from `Atlas.Api/data`. It stops with an error if it cannot.

   ```powershell
   dotnet run --project Atlas.Api --launch-profile https
   ```

   ```powershell
   dotnet run --project Atlas.Client --launch-profile https
   ```

Open <https://localhost:7007>. The API reference is at <https://localhost:7239/scalar/v1>.

In Visual Studio, set both `Atlas.Api` and `Atlas.Client` as startup projects instead of step 5.

## Deploy

In production the API serves the client, so the site is one container with one address and needs no CORS. The setup below uses the free plans of [Neon](https://neon.com) (database) and [Render](https://render.com) (container).

1. In Neon, create a project in Frankfurt with PostgreSQL 16. Under **Connect**, turn connection pooling off and copy the connection string. The API reads both the `postgresql://` form and the `Host=...` form.
2. In Render, choose **New > Blueprint** and select this repository. Render reads `render.yaml` and asks for `ConnectionStrings__DefaultConnection`: paste the string there. It is a secret, so never commit it.
3. When the deploy has finished, check `/health`, the map, and a direct link such as `/site/99`.

After that, every push to `main` is built by GitHub Actions, and Render deploys it if the build passes. The API applies new migrations and data at startup.

On the free plan the service sleeps after 15 minutes without visitors, and the next visit waits about a minute. Render checks `/alive`, which does not touch the database, so that the database can sleep too.

To try the production image locally with the database from Docker Compose:

```powershell
docker build -t deep-time-atlas .
```

```powershell
docker run --rm -p 8080:10000 -e "ConnectionStrings__DefaultConnection=Host=host.docker.internal;Port=5432;Database=atlas_db;Username=postgres;Password=YOUR_PASSWORD" deep-time-atlas
```

Then open <http://localhost:8080>.

## API

The API is read-only. Data changes go through the JSON files.

| Request | Returns |
|---|---|
| `GET /api/sites` | All sites, without notes and artifacts |
| `GET /api/sites/{id}` | One site with its note, artifacts and sources |
| `GET /api/species` | Species and their colors |
| `GET /api/artifacts` | All artifacts |
| `GET /health` | `Healthy`, or status 503 if the database is unavailable |
| `GET /alive` | `Healthy` while the process runs, without checking the database |

The data changes only when the API starts, so answers are cached until then. Browsers revalidate them with an ETag and get `304 Not Modified` while nothing has changed.

## Design decisions

- **Data as code.** Sites live in `sites.json` with stable Ids. At startup the seeder adds new rows, updates existing ones by Id and rejects duplicate Ids, unknown species and invalid ages. It saves either everything or nothing.
- **Sources as a many-to-many relation.** Publications live in `sources.json`, each with the Ids of the sites it supports. The seeder rejects malformed or repeated DOIs and unknown sites. Removing a site Id from a publication also removes the citation from the site page.
- **One interop call for the data.** The client passes all sites to JavaScript once; moving the slider sends only the current age, and the species filter only the selected Ids.
- **Date ranges as numbers.** Every site has `AgeStartMa` and `AgeEndMa` in millions of years ago, next to a readable text. It appears on the map at the start of its range and begins to fade after its end.
- **Honest views.** A panorama has a link, a caption, a credit and a kind (`Site`, `Nearby` or `Replica`) that sets the button text. The seeder rejects incomplete ones. The satellite link appears only where `HasExactLocation` is set, after the coordinates were checked against independent sources.
- **DTOs instead of entities.** The API and the client share the contracts in `Atlas.Shared`, so the client does not depend on the database model, and queries read only the columns they return.
- **Depth is age.** The oldest layer of the timeline is at the bottom, as in an excavation. The layer patterns are decorative.

## Scientific notes

- Migration routes and species ranges are **simplified hypotheses, not established facts**. Routes run through dated sites along plausible corridors.
- Dates are approximate and some are disputed. The note on each site page says so where it matters.
- 13 of the 15 panoramas were taken by Google Maps users, who can delete them, and Google does not document the link format. Check the links from time to time.
- Only 16 of the 161 sites have a source list so far. Their citations and DOIs were checked against Crossref and PubMed. For the other sites, check the literature before citing anything from here.

## Images

Photographs are linked from their original hosts and belong to their authors. Those from Wikimedia Commons link to the file page with the author and license. More than half of the photographs still come from other sites whose licenses have not been checked. They will be replaced step by step.

## Not done yet

- Automated tests
- Sources for the remaining 145 sites
- Openly licensed photographs for all sites

## Author

Vladimir Kisarov, Prague. [GitHub](https://github.com/vkisssss) · [LinkedIn](https://www.linkedin.com/in/vladimir-kisarov-a21695373)
