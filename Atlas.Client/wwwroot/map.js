window.atlasState = {
    map: null,
    routeItems: [],
    siteItems: [],
    rangeItems: [],
    currentMa: 0.80,
    speciesFilter: new Set() // Empty means every species is shown.
};

window.loadMap = (sites, initialMa = 0.80) => {
    const container = document.getElementById('map');
    if (!container) return;

    // Returning from a site page rebuilds the map, so carry over the view.
    const previousMap = window.atlasState.map;
    let center = [28.0, 45.0];
    let zoom = 3;

    if (previousMap) {
        center = previousMap.getCenter();
        zoom = previousMap.getZoom();
        previousMap.remove();
    }

    const map = L.map('map', {
        minZoom: 2,
        zoomControl: true,
        // One turn of the globe that holds every pin: from the Atlantic east to the Americas (see initSiteMarkers).
        // Pins and routes are drawn once, so other copies of the world would be empty.
        maxBounds: [[-85, -40], [85, 340]],
        maxBoundsViscosity: 1
    }).setView(center, zoom);

    initBasemap(map);

    window.atlasState.map = map;
    window.atlasState.routeItems = [];
    window.atlasState.siteItems = [];
    window.atlasState.rangeItems = [];

    initSpeciesRanges(map, sites);
    initMigrationRoutes(map);
    initSiteMarkers(map, sites);
    window.updateTimeline(initialMa);
};

// Popups and tooltips are built as HTML, so text from the data has to be escaped.
function escapeHtml(value) {
    const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
    return String(value ?? '').replace(/[&<>"']/g, char => entities[char]);
}

let landPromise = null;

// Eurasia crosses the antimeridian, where longitudes jump from 180 to -180. Continue past 180
// instead, or the outline closes through the whole map. Rings around a pole stay as they are.
function unwrapRing(ring) {
    let offset = 0;
    const unwrapped = ring.map(([lng, lat], i) => {
        if (i > 0) {
            const jump = lng - ring[i - 1][0];
            if (jump > 180) offset -= 360;
            else if (jump < -180) offset += 360;
        }
        return [lng + offset, lat];
    });
    return offset === 0 ? unwrapped : ring;
}

// Plain land outlines at continental zooms: modern borders and names did not exist in deep time.
// OpenStreetMap takes over once the reader zooms in to find a particular site.
function initBasemap(map) {
    const streetZoom = 6;
    const addTiles = minZoom => L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        minZoom,
        maxZoom: 18
    }).addTo(map);
    const tiles = addTiles(streetZoom);

    const pane = map.createPane('land');
    pane.style.zIndex = 150;
    pane.style.pointerEvents = 'none';

    landPromise = landPromise || fetch('https://unpkg.com/world-atlas@2.0.2/land-50m.json')
        .then(response => {
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            return response.json();
        })
        .then(topology => {
            const land = topojson.feature(topology, topology.objects.land);
            (land.features || [land]).forEach(({ geometry }) => {
                const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
                polygons.forEach(rings => rings.forEach((ring, i) => { rings[i] = unwrapRing(ring); }));
            });
            return land;
        });

    landPromise.then(land => {
        if (window.atlasState.map !== map) return;

        // World copies on both sides, because the Americas are drawn east of the antimeridian.
        const renderer = L.canvas({ pane: 'land', padding: 0.5 });
        [-360, 0, 360].forEach(shift => {
            L.geoJSON(land, {
                pane: 'land',
                renderer,
                interactive: false,
                attribution: 'Land: Natural Earth',
                coordsToLatLng: ([lng, lat]) => L.latLng(lat, lng + shift),
                style: { stroke: false, fillColor: '#f4f3ee', fillOpacity: 1 }
            }).addTo(map);
        });
    }).catch(error => {
        landPromise = null;
        console.warn('Land outlines are unavailable, using OpenStreetMap instead.', error);
        if (window.atlasState.map !== map) return;
        map.removeLayer(tiles);
        addTiles(2);
    });
}

// The same labels are in SiteDetails.razor.
const viewLabels = { Site: 'Stand at the site', Nearby: 'Look around nearby', Replica: 'See the replica' };

function initSiteMarkers(map, sites) {
    if (!sites) return;

    const createSiteIcon = color => L.divIcon({
        className: '',
        html: `<div class="atlas-pin"${color ? ` style="--pin-color: ${escapeHtml(color)}"` : ''}></div>`,
        iconSize: [18, 18],
        iconAnchor: [9, 9],
        popupAnchor: [0, -10]
    });

    sites.forEach(site => {
        // The Beringia route crosses the antimeridian eastward (longitudes > 180),
        // so draw the Americas on that same world copy instead of the one to the west.
        const markerLng = site.longitude < -30 ? site.longitude + 360 : site.longitude;
        const marker = L.marker([site.latitude, markerLng], { icon: createSiteIcon(site.speciesColor) });

        const imageUrl = site.imageUrl
            || site.image
            || site.photoUrl
            || (site.artifacts && site.artifacts.length > 0 ? (site.artifacts[0].imageUrl || site.artifacts[0].image) : '');

        const metaParts = [
            site.country || site.region || site.location,
            site.stoneIndustry || site.industry || site.species
        ].filter(Boolean);

        const metaHtml = metaParts.length > 0
            ? `<div class="site-card-meta">${metaParts.map(escapeHtml).join(' • ')}</div>`
            : '';

        const description = site.description || site.summary || '';
        const descHtml = description
            ? `<p class="site-card-desc">${escapeHtml(description)}</p>`
            : '';

        const mediaHtml = imageUrl
            ? `
                <div class="site-card-media">
                    <img src="${escapeHtml(imageUrl)}" alt="${escapeHtml(site.name)}" onerror="this.parentElement.style.display='none'" />
                    <span class="site-card-age-overlay">${escapeHtml(site.age)}</span>
                </div>
              `
            : '';

        const inlineAgeHtml = !imageUrl
            ? `<div class="site-card-age-inline">${escapeHtml(site.age)}</div>`
            : '';

        const viewHtml = site.viewUrl
            ? `
                    <a href="${escapeHtml(site.viewUrl)}" target="_blank" rel="noopener noreferrer" class="site-card-view">
                        ${escapeHtml(viewLabels[site.viewKind] || viewLabels.Nearby)}
                    </a>
              `
            : '';

        const popupHtml = `
            <div class="site-card">
                ${mediaHtml}
                <div class="site-card-body">
                    ${metaHtml}
                    <h5 class="site-card-title">${escapeHtml(site.name)}</h5>
                    ${inlineAgeHtml}
                    ${descHtml}
                    <a href="/site/${escapeHtml(site.id)}" class="site-card-btn">
                        Explore Site →
                    </a>
                    ${viewHtml}
                </div>
            </div>
        `;

        marker.bindPopup(popupHtml, {
            className: 'atlas-site-popup',
            maxWidth: 280,
            minWidth: 280,
            autoPan: false
        });

        let closeTimer = null;
        let isPinned = false;
        const updatePlacement = () => placeSitePopup(map, marker);
        const cancelClose = () => clearTimeout(closeTimer);
        const scheduleClose = delay => {
            cancelClose();
            if (isPinned) return;
            closeTimer = setTimeout(() => marker.closePopup(), delay);
        };

        marker.on('mouseover', function () {
            cancelClose();
            this.openPopup();
        });

        marker.on('mouseout', () => scheduleClose(260));

        const pin = () => {
            cancelClose();
            isPinned = true;
            marker.openPopup();
        };

        marker.on('click', pin);

        // Leaflet creates a new icon each time the marker joins the map.
        marker.on('add', () => {
            const pinEl = marker.getElement();
            pinEl.setAttribute('aria-label', site.name);
            pinEl.addEventListener('keydown', e => {
                if (e.key === 'Enter' || e.key === ' ') {
                    // Stops Leaflet's own Enter handler, which would close the popup again, and scrolling on Space.
                    e.preventDefault();
                    pin();
                    marker.getPopup().getElement().querySelector('.site-card-btn').focus({ preventScroll: true });
                } else if (e.key === 'Escape') {
                    marker.closePopup();
                }
            });
        });

        marker.on('popupopen', () => {
            updatePlacement();
            map.on('moveend', updatePlacement);
        });

        // Leaflet reuses the popup element, so its listeners are added only once.
        marker.once('popupopen', e => {
            const popupEl = e.popup.getElement();
            popupEl.setAttribute('role', 'dialog');
            popupEl.setAttribute('aria-label', site.name);
            popupEl.addEventListener('keydown', event => {
                if (event.key === 'Escape') marker.closePopup();
            });
            popupEl.addEventListener('mouseenter', cancelClose);
            popupEl.addEventListener('mouseleave', () => scheduleClose(220));
        });

        marker.on('popupclose', function () {
            isPinned = false;
            map.off('moveend', updatePlacement);
            // Otherwise the focus would be lost together with the popup.
            if (marker.getPopup().getElement().contains(document.activeElement)) {
                marker.getElement()?.focus({ preventScroll: true });
            }
        });

        window.atlasState.siteItems.push({
            id: site.id,
            speciesIds: [site.speciesId],
            marker,
            pin,
            appearMa: Math.max(site.ageStartMa, window.atlasData.timelineEndMa),
            endMa: site.ageEndMa,
            staysBright: window.atlasData.settledSiteIds.includes(site.id)
        });
    });
}

// Opens the popup where it fits in the visible part of the map: above the pin, or below it when
// there is more room there, shifted away from the side edges. The map itself never moves, so the
// pin stays under the cursor.
function placeSitePopup(map, marker) {
    const popupEl = marker.getPopup().getElement();
    if (!popupEl) return;

    const edgeGap = 4;
    const pinGap = 23; // Distance from the pin center to the card, tip included.
    const mapRect = map.getContainer().getBoundingClientRect();
    const pin = map.latLngToContainerPoint(marker.getLatLng());
    const pinX = mapRect.left + pin.x;
    const pinY = mapRect.top + pin.y;

    const spaceAbove = pinY - Math.max(mapRect.top, 0);
    const spaceBelow = Math.min(mapRect.bottom, window.innerHeight) - pinY;
    const fitsAbove = popupEl.offsetHeight + pinGap + edgeGap <= spaceAbove;
    popupEl.classList.toggle('is-below', !fitsAbove && spaceBelow > spaceAbove);

    const halfWidth = popupEl.offsetWidth / 2;
    const minX = Math.max(mapRect.left, 0) + edgeGap + halfWidth;
    const maxX = Math.min(mapRect.right, document.documentElement.clientWidth) - edgeGap - halfWidth;
    const maxShift = halfWidth; // The tip never leaves the card.
    const shift = Math.min(Math.max(pinX, minX), maxX) - pinX;
    popupEl.style.setProperty('--popup-shift', `${Math.max(-maxShift, Math.min(maxShift, shift))}px`);
}

function initMigrationRoutes(map) {
    window.atlasData.waves.forEach(wave => {
        const layerGroup = L.layerGroup().addTo(map);

        wave.routes.forEach(route => {
            const polyline = L.polyline([], {
                color: wave.color,
                weight: 3,
                opacity: 0.9,
                dashArray: wave.dashArray,
                smoothFactor: 1.5
            });

            polyline.bindPopup(`
                <div style="min-width: 200px;">
                    <strong>${escapeHtml(route.name)}</strong><br/>
                    <span style="color:#666; font-size: 12px;">${escapeHtml(route.species)} • ${escapeHtml(route.age)}</span>
                    <p style="margin: 6px 0 0; font-size: 13px;">${escapeHtml(route.desc)}</p>
                </div>
            `);

            window.atlasState.routeItems.push({
                layerGroup,
                speciesIds: route.speciesIds || wave.speciesIds,
                polyline,
                decorator: null,
                drawnState: null,
                color: wave.color,
                coords: route.coords,
                startMa: route.startMa,
                endMa: route.endMa
            });
        });
    });
}

// Approximate species ranges, drawn under the routes and tinted with the species color.
function initSpeciesRanges(map, sites) {
    map.createPane('ranges').style.zIndex = 350;

    const speciesById = new Map((sites || []).map(site => [site.speciesId, site]));
    const layerGroup = L.layerGroup().addTo(map);

    window.atlasData.ranges.forEach(range => {
        const species = speciesById.get(range.speciesId);
        if (!species || !species.speciesColor) return;

        const polygon = L.polygon([], {
            pane: 'ranges',
            stroke: false,
            fillColor: species.speciesColor,
            fillOpacity: 0.22,
            fillRule: 'nonzero'
        });
        polygon.bindTooltip(`${escapeHtml(species.species)} — approximate range`, { sticky: true, className: 'atlas-tooltip' });

        window.atlasState.rangeItems.push({ layerGroup, speciesIds: [range.speciesId], polygon, phases: range.phases, currentPhase: null });
    });
}

// Neighbouring areas overlap slightly. With one winding direction and the nonzero fill rule they merge without darker seams.
function toClockwise(ring) {
    const doubledArea = ring.reduce((sum, [lat, lng], i) => {
        const [nextLat, nextLng] = ring[(i + 1) % ring.length];
        return sum + (nextLng - lng) * (nextLat + lat);
    }, 0);
    return doubledArea >= 0 ? ring : [...ring].reverse();
}

// The time a marker lingers scales with its age, so a 1.5 Ma site stays for hundreds of
// thousands of years and a 12 ka site for a few thousand. The extra 2,000 years keep the
// latest civilizations (endMa up to ~3.3 ka) on the map until the timeline ends at 4 ka.
function getSiteRemovalMa(endMa) {
    return endMa * 0.6 - 0.002;
}

// The first settled sites stay at full brightness until the end of the timeline.
function getItemRemovalMa(item) {
    return item.staysBright ? -Infinity : getSiteRemovalMa(item.endMa);
}

function matchesSpeciesFilter(item) {
    const filter = window.atlasState.speciesFilter;
    return filter.size === 0 || item.speciesIds.some(id => filter.has(id));
}

// Returns the number of sites on the map, like updateTimeline.
window.setSpeciesFilter = (speciesIds) => {
    window.atlasState.speciesFilter = new Set(speciesIds);
    return window.updateTimeline(window.atlasState.currentMa);
};

// The site is on the map while removeMa < currentMa <= appearMa.
window.getSiteLifetime = (siteId) => {
    const item = window.atlasState.siteItems.find(i => i.id === siteId);
    // JSON has no -Infinity, and the timeline never reaches 0.
    return item ? { appearMa: item.appearMa, removeMa: Math.max(getItemRemovalMa(item), 0) } : null;
};

window.focusSite = (siteId) => {
    const map = window.atlasState.map;
    const item = window.atlasState.siteItems.find(i => i.id === siteId);
    if (!map || !item || !map.hasLayer(item.marker)) return;

    // Closes the on-screen keyboard, which would cover the map on a phone.
    document.activeElement?.blur();
    // The pin goes below the center, so the card fits above it.
    const zoom = Math.max(map.getZoom(), 5);
    const center = map.project(item.marker.getLatLng(), zoom).subtract([0, map.getSize().y / 4]);
    map.setView(map.unproject(center, zoom), zoom);
    item.pin();
};

// Keeps the state that Blazor stores in the history entry. A late call must not change the address of another page.
window.replaceMapQuery = (query) => {
    const mapPath = new URL(document.baseURI).pathname;
    if (location.pathname === mapPath) history.replaceState(history.state, '', mapPath + query);
};

window.scrollToSearchOption = (optionId) => {
    document.getElementById(optionId)?.scrollIntoView({ block: 'nearest' });
};

window.updateTimeline = (currentMa) => {
    window.atlasState.currentMa = currentMa;
    const map = window.atlasState.map;
    if (!map) return 0;

    let visibleSites = 0;

    // 1. Markers: appear at appearMa, fade once their period ends, then leave the map.
    window.atlasState.siteItems.forEach(item => {
        const removeMa = getItemRemovalMa(item);
        const shouldShow = matchesSpeciesFilter(item) && currentMa <= item.appearMa && currentMa > removeMa;
        const onMap = map.hasLayer(item.marker);

        if (shouldShow && !onMap) {
            item.marker.addTo(map);
        } else if (!shouldShow && onMap) {
            map.removeLayer(item.marker);
        }

        if (shouldShow) {
            visibleSites++;
            let opacity = 1.0;
            if (!item.staysBright && currentMa < item.endMa) {
                const fade = (item.endMa - currentMa) / (item.endMa - removeMa);
                opacity = 1.0 - fade * 0.65;
            }
            item.marker.setOpacity(opacity);
        }
    });

    // 2. Routes: grow at full brightness, then fade and leave the map like the markers do.
    window.atlasState.routeItems.forEach(item => {
        let progress = 0;
        if (currentMa <= item.endMa) {
            progress = 1;
        } else if (currentMa < item.startMa) {
            progress = (item.startMa - currentMa) / (item.startMa - item.endMa);
        }

        const removeMa = getSiteRemovalMa(item.endMa);
        let opacity = 0.9;
        if (currentMa <= removeMa || !matchesSpeciesFilter(item)) {
            progress = 0;
        } else if (currentMa < item.endMa) {
            opacity = 0.9 - 0.65 * (item.endMa - currentMa) / (item.endMa - removeMa);
        }

        const state = progress === 0 ? 'hidden' : `${progress}|${opacity}`;
        if (state === item.drawnState) return;
        item.drawnState = state;

        const partialCoords = getInterpolatedCoords(item.coords, progress);

        if (item.decorator && item.layerGroup.hasLayer(item.decorator)) {
            item.layerGroup.removeLayer(item.decorator);
            item.decorator = null;
        }

        if (partialCoords.length < 2) {
            if (item.layerGroup.hasLayer(item.polyline)) {
                item.layerGroup.removeLayer(item.polyline);
            }
        } else {
            item.polyline.setLatLngs(partialCoords);
            item.polyline.setStyle({
                opacity,
                weight: 3
            });

            if (!item.layerGroup.hasLayer(item.polyline)) {
                item.layerGroup.addLayer(item.polyline);
            }

            if (typeof L.polylineDecorator === 'function') {
                item.decorator = L.polylineDecorator(item.polyline, {
                    patterns: [
                        {
                            offset: '100%',
                            repeat: 0,
                            symbol: L.Symbol.arrowHead({
                                pixelSize: 13,
                                polygon: false,
                                pathOptions: {
                                    stroke: true,
                                    color: item.color,
                                    weight: 3,
                                    opacity
                                }
                            })
                        }
                    ]
                });
                item.layerGroup.addLayer(item.decorator);
            }
        }
    });

    // 3. Ranges: swap the outline when the species enters another phase.
    window.atlasState.rangeItems.forEach(item => {
        const phase = (matchesSpeciesFilter(item)
            && item.phases.find(p => currentMa <= p.startMa && currentMa > p.endMa)) || null;
        if (phase === item.currentPhase) return;
        item.currentPhase = phase;

        if (phase) {
            item.polygon.setLatLngs(phase.areas.map(area => [toClockwise(area)]));
            item.layerGroup.addLayer(item.polygon);
        } else {
            item.layerGroup.removeLayer(item.polygon);
        }
    });

    return visibleSites;
};

function getInterpolatedCoords(coords, progress) {
    if (progress <= 0 || coords.length < 2) return [];
    if (progress >= 1) return coords;

    const segLengths = [];
    let totalLength = 0;
    for (let i = 0; i < coords.length - 1; i++) {
        const dLat = coords[i + 1][0] - coords[i][0];
        const dLng = coords[i + 1][1] - coords[i][1];
        const len = Math.sqrt(dLat * dLat + dLng * dLng);
        segLengths.push(len);
        totalLength += len;
    }

    const targetDist = totalLength * progress;
    let accumulated = 0;
    const result = [coords[0]];

    for (let i = 0; i < segLengths.length; i++) {
        const segLen = segLengths[i];
        if (accumulated + segLen >= targetDist) {
            const ratio = segLen === 0 ? 0 : (targetDist - accumulated) / segLen;
            const lat = coords[i][0] + (coords[i + 1][0] - coords[i][0]) * ratio;
            const lng = coords[i][1] + (coords[i + 1][1] - coords[i][1]) * ratio;
            result.push([lat, lng]);
            break;
        }
        accumulated += segLen;
        result.push(coords[i + 1]);
    }

    return result;
}