# CLAUDE.md — DeepTimeAtlas (Human Evolution Atlas)

Interactive web atlas of human evolution, prehistoric migrations, and early civilizations.

## Communication & Working Rules
- **Reply to the user in Russian** (concise, direct, zero fluff, no unsolicited boilerplate).
- **Keep code, comments, UI copy, commit messages, and JSON seed data in English.**
- **Scope discipline:** make minimal, targeted edits. Do not rewrite unrelated files, introduce npm/JS bundlers, or refactor architecture unless explicitly asked.
- **Inspect before assuming:** verify solution/folder layout (`*.sln` / `*.slnx` / `*.csproj`) before running `dotnet ef` or editing backend paths. Do not invent folder paths, API routes, or `SpeciesId` mappings not checked in the repo.
- **Never claim migrations or builds succeeded** without running them and checking output.
- After editing `wwwroot/map.js` or `wwwroot/css/app.css`, remind the user to hard-refresh (`Ctrl + Shift + R`).

## Stack & Verified Layout
- **Backend:** `.NET 10`, `ASP.NET Core Web API`, `Entity Framework Core`, `PostgreSQL` (Docker).
- **Frontend:** `Blazor WebAssembly` (`Atlas.Client`, referenced via `Atlas.Client.styles.css`).
- **UI & Mapping (CDN/static in `wwwroot/index.html`):**
  - Bootstrap (`lib/bootstrap/dist/css/bootstrap.min.css`)
  - Leaflet `1.9.4` + `leaflet-polylinedecorator@1.6.0`
  - `topojson-client@3.1.0` + `world-atlas@2.0.2` (Natural Earth land outlines, fetched by `map.js`)
  - Google Fonts: `Archivo` (variable width and weight; the only typeface)
  - Styles: `wwwroot/css/app.css`
  - Map script: **`wwwroot/map.js`** (directly under `wwwroot/`, NOT `wwwroot/js/`)
  - .NET 10 WebAssembly loader: `_framework/blazor.webassembly#[.{fingerprint}].js`

## `wwwroot/map.js` Contracts (Do Not Break)
### JSInterop Entry Points
- `window.loadMap(sites, initialMa = 0.80)` — initializes Leaflet map (`setView([28.0, 45.0], 3)`, label-free Natural Earth land, OpenStreetMap tiles from zoom 6 or when the land data fails to load), builds migration routes and site markers, then runs `updateTimeline(initialMa)`.
- `window.updateTimeline(currentMa)` — updates visibility/opacity of markers and interpolated length/arrowheads of migration routes.
- `updateTimeline` and `window.setSpeciesFilter(speciesIds)` return the number of sites on the map. An empty filter shows every species.
- `window.getSiteLifetime(siteId)` / `window.focusSite(siteId)` — used by the site search (`Components/SiteSearch.razor`): when a site is on the map, and centering on it with a pinned popup.
- `window.atlasState = { map, routeItems, siteItems, rangeItems, overlays, currentMa, speciesFilter }` — global runtime state.

### Timeline & Visual Semantics
- **Time unit:** `Ma` (millions of years ago). Larger number = older. The slider runs from `2.00 Ma` to `0.004 Ma` (4,000 years ago).
- **Site markers (`siteItems`) — appear, fade, then leave the map:**
  - Each site computes `{ startMa, endMa }` via `parseAgeRangeMa(site.age)` unless numeric `site.appearMa` / `site.endMa` are explicitly provided.
  - Marker appears when `currentMa <= item.appearMa` and is **removed** once `currentMa <= getSiteRemovalMa(item.endMa)` (`endMa * 0.6 - 0.002`), so older sites linger longer and the latest civilizations stay visible until the timeline ends at `0.004 Ma`.
  - Older sites **fade** via `marker.setOpacity(opacity)` from `1.0` down to `0.35` between `item.endMa` and the removal time.
  - Sites younger than `window.atlasData.timelineEndMa` (`0.004`) appear at the last slider mark. Keep it equal to the last milestone in `Home.razor`.
  - Exception: sites listed in `window.atlasData.settledSiteIds` (first settled communities) never fade or leave the map.
- **Migration routes (`routeItems`):**
  - Routes grow progressively between `startMa` and `endMa` via `getInterpolatedCoords`.
  - Routes are drawn at `opacity: 0.9`, `weight: 3` while growing, then fade and leave the map at `getSiteRemovalMa(endMa)`, like the markers.
  - Wave and route data live in `wwwroot/map-data.js` (`window.atlasData.waves`), loaded before `map.js`. Routes run through dated sites; color matches the species color in `species.json`.
  - Current waves: `Out of Africa I`, `First Europeans`, `Middle Pleistocene spread`, `Neanderthals eastward`, `Out of Africa II`, `Peopling of the Americas`.
  - `speciesIds` on a wave (or on a route, which overrides it) drives the species filter. New waves need it.
  - Do not anchor the Americas route to Monte Verde: its ~14.5 ka age was disputed in 2026.
- **Species ranges (`rangeItems`):**
  - `window.atlasData.ranges` lists phases (`startMa`, `endMa`, `areas`) per `speciesId`. They are coarse, approximate outlines drawn in the `ranges` pane under the routes.

### Visual Design
- Yellow (`--quaternary`) is the chart color of the Quaternary period; ink rules, square corners, no shadows or pills.
- The timeline is a stratigraphic column (`.strata` in `Home.razor`): oldest at the bottom, layers above the slider are "dug away". Below 900px it turns horizontal, oldest on the left. Band patterns are decorative, not real lithology.
- Styles live in `wwwroot/css/app.css`; avoid inline styles in pages.

### Marker Popup & CSS Hooks
Do not rename or strip these classes or fallback chains when editing `map.js` or `app.css`:
- Fallback image: `site.imageUrl || site.image || site.photoUrl || site.artifacts?.[0]?.imageUrl || site.artifacts?.[0]?.image`
- Fallback meta: `[site.country || site.region || site.location, site.stoneIndustry || site.industry || site.species]`
- Fallback description: `site.description || site.summary`
- Detail route: `/site/${site.id}`
- Hover/pin state machine: `mouseover` opens; `mouseout` closes after `260ms`; popup `mouseleave` closes after `220ms`; `click` pins until `popupclose`.
- CSS classes: `.atlas-pin`, `.atlas-site-popup`, `.site-card`, `.site-card-media`, `.site-card-age-overlay`, `.site-card-body`, `.site-card-meta`, `.site-card-title`, `.site-card-age-inline`, `.site-card-desc`, `.site-card-btn`, `.wave-item`, `.wave-swatch`, `.wave-title`, `.wave-age`.
- JSON-to-JSInterop casing: C# seed JSON uses **PascalCase** (`Id`, `Name`, `Latitude`, `Longitude`, `Age`, `ImageUrl`); `map.js` consumes **camelCase** (`site.id`, `site.name`, `site.latitude`, `site.longitude`, `site.age`, `site.imageUrl`).

## Known Bugs & Gotchas (Check Before Fixing Map/Timeline)
1. **`parseAgeRangeMa` substring trap:** `str.includes('ma')` matches normal English words like `estimated`, `approximately`, `remains`, `human`, `maximum`, `roman`, silently treating `ka` or years as **`Ma`** (`5.5` becomes `5.5 Ma` instead of `0.0055 Ma`). Fix with word boundaries (`/\bma\b/` / `/\bmillion\b/`, `/\bka\b/` / `/\bthousand\b/`) or, better, add explicit numeric `AgeStartMa` / `AgeEndMa` fields on the backend/DTO.
2. **Antimeridian (`±180°`) mismatch:** The Beringia route uses shifted longitudes `> 180°` (`145` -> `185` -> `286.8`) so Leaflet draws east across the Bering Strait instead of backward across Eurasia. American site markers (`Longitude` in `-180..0`, e.g., Monte Verde `-73.2`, Peru `-77.52`, Mexico `-98.84`) render on a different world copy than the route polyline unless handled (e.g., `worldCopyJump`, duplicated/shifted markers, or splitting/normalizing longitudes).
3. **`L.polylineDecorator` 1.6.0 behavior:** `setPaths()` breaks arrowhead orientation when transitioning from empty coords. Keep destroying & recreating the decorator on change — and if slider drag feels laggy, guard with `lastProgress` so it only rebuilds when `progress` actually changes.
4. **Marker fade scale:** The fade span is proportional to site age (see `getSiteRemovalMa`). Do not go back to a fixed span such as `0.15 Ma`: Holocene pins would barely change near the end of the timeline.
5. **`.atlas-pin` transition safety:** If adding CSS transitions for marker opacity/fade, never override Leaflet's `transform: translate3d(...)` positioning on `.leaflet-marker-icon`.
6. **Browser refresh script:** do not add `<script src="/_framework/aspnetcore-browser-refresh.js"></script>` to `wwwroot/index.html`. It is dev-only, `dotnet watch` and Visual Studio inject it themselves, and a hardcoded tag causes a 404 everywhere else.
7. **Slider vs. wave range:** Verify the Blazor timeline slider max/min covers `1.95 Ma` down to `0.004 Ma` (and `initialMa = 0.80` matches intended landing state).

## Archaeological Seed Data Conventions
- **ID range:** `Id: 1` through `Id: 162` (`Ancient Egypt`) are populated. **Next free ID: `163`.** Never renumber or silently alter existing IDs `1..162`.
- **Taxonomy:** `SpeciesId: 6` is *Homo sapiens*. Verify any other `SpeciesId` directly in the DB/seed file before using it.
- **Exact JSON schema:**
```json
{
  "Id": 163,
  "Name": "Site Name",
  "Location": "Country",
  "Latitude": 0.00,
  "Longitude": 0.00,
  "Age": "About X-Y thousand ya.",
  "SpeciesId": 6,
  "ImageUrl": "",
  "AlternativeTaxonomy": "Concise verified scientific note: archaeological/fossil context, dating method (14C BP vs cal BP where relevant), key finds/culture, ancient DNA if established, and cross-references to existing IDs (e.g., Id: 156)."
}
```
- **Images:** Leave `ImageUrl` as `""` unless given a verified, open-license URL (e.g., Wikimedia Commons). Never insert watermarked stock/Getty links.
- **Scientific rigor:** Never fabricate coordinates, dates, fossil metrics, or citations.

## Database & Multi-Machine Git Workflow
- **Never edit or delete already-applied EF Core migrations.** Always create a new migration for schema/seed changes:
  - `dotnet ef migrations add <Name>` (run against the API/infrastructure project containing `DbContext`)
  - `dotnet ef database update`
- **Syncing across machines:** after `git pull`, run `dotnet ef database update` against the local PostgreSQL Docker instance before starting the app.
- **Secrets:** never commit connection strings, passwords, or API keys. The database password lives in `.env` (Docker, git-ignored) and in the user secrets of `Atlas.Api` (`ConnectionStrings:DefaultConnection`).
- **Build & run:** `dotnet build` / `dotnet run` (check which project is startup).

## Definition of Done for Changes
- Code compiles cleanly (`dotnet build`) with no new warnings introduced in touched files.
- `wwwroot/map.js` changes preserve `loadMap`/`updateTimeline` signatures, popup hover/pin behavior, and CSS class names.
- New seed entries respect sequential IDs (`163+`), verified dates/coordinates, and exact JSON casing.
