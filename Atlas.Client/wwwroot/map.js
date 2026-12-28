window.atlasState = {
    map: null,
    routeItems: [],
    siteItems: [],
    rangeItems: [],
    overlays: {},
    currentMa: 0.80,
    speciesFilter: new Set() // Empty means every species is shown.
};

window.loadMap = (sites, initialMa = 0.80) => {
    const container = document.getElementById('map');
    if (!container) return;

    // Returning from a site page rebuilds the map, so carry over the view and the hidden overlays.
    const previousMap = window.atlasState.map;
    let center = [28.0, 45.0];
    let zoom = 3;
    let hiddenOverlays = new Set();

    if (previousMap) {
        center = previousMap.getCenter();
        zoom = previousMap.getZoom();
        hiddenOverlays = new Set(Object.entries(window.atlasState.overlays)
            .filter(([, layer]) => !previousMap.hasLayer(layer))
            .map(([label]) => label));
        previousMap.remove();
    }

    const map = L.map('map', {
        minZoom: 2,
        zoomControl: true,
        // Nothing is drawn past the poles. Longitude stays free, because the world repeats.
        maxBounds: [[-85, -100000], [85, 100000]],
        maxBoundsViscosity: 1
    }).setView(center, zoom);

    initBasemap(map);

    window.atlasState.map = map;
    window.atlasState.routeItems = [];
    window.atlasState.siteItems = [];
    window.atlasState.rangeItems = [];
    window.atlasState.overlays = {};

    initSpeciesRanges(map, sites, hiddenOverlays);
    initMigrationRoutes(map, hiddenOverlays);
    initSiteMarkers(map, sites);
    window.updateTimeline(initialMa);
};

// Парсим диапазон возраста в Ma (миллионах лет назад)
// Например, "About 2-5.5 thousand ya." -> { startMa: 0.0055, endMa: 0.002 }
function parseAgeRangeMa(ageStr) {
    if (!ageStr) return { startMa: 0, endMa: 0 };
    const str = ageStr.toLowerCase();
    const nums = str.match(/[\d]+(?:[.,]\d+)?/g);
    if (!nums || nums.length === 0) return { startMa: 0, endMa: 0 };

    const vals = nums.map(n => parseFloat(n.replace(',', '.')));
    let factor = 1 / 1000000.0;
    if (str.includes('million') || str.includes('ma')) {
        factor = 1;
    } else if (str.includes('thousand') || str.includes('ka')) {
        factor = 1 / 1000.0;
    }

    const startMa = Math.max(...vals) * factor;
    const endMa = Math.min(...vals) * factor;
    return { startMa, endMa };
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

function initSiteMarkers(map, sites) {
    if (!sites) return;

    const createSiteIcon = color => L.divIcon({
        className: '',
        html: `<div class="atlas-pin"${color ? ` style="--pin-color: ${color}"` : ''}></div>`,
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
            ? `<div class="site-card-meta">${metaParts.join(' • ')}</div>`
            : '';

        const description = site.description || site.summary || '';
        const descHtml = description
            ? `<p class="site-card-desc">${description}</p>`
            : '';

        const mediaHtml = imageUrl
            ? `
                <div class="site-card-media">
                    <img src="${imageUrl}" alt="${site.name}" onerror="this.parentElement.style.display='none'" />
                    <span class="site-card-age-overlay">${site.age}</span>
                </div>
              `
            : '';

        const inlineAgeHtml = !imageUrl
            ? `<div class="site-card-age-inline">${site.age}</div>`
            : '';

        const popupHtml = `
            <div class="site-card">
                ${mediaHtml}
                <div class="site-card-body">
                    ${metaHtml}
                    <h5 class="site-card-title">${site.name}</h5>
                    ${inlineAgeHtml}
                    ${descHtml}
                    <a href="/site/${site.id}" class="site-card-btn">
                        Explore Site →
                    </a>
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

        marker.on('mouseover', function () {
            if (closeTimer) {
                clearTimeout(closeTimer);
                closeTimer = null;
            }
            this.openPopup();
        });

        marker.on('mouseout', function () {
            if (isPinned) return;
            closeTimer = setTimeout(() => {
                marker.closePopup();
            }, 260);
        });

        marker.on('click', function () {
            isPinned = true;
            this.openPopup();
        });

        marker.on('popupopen', function (e) {
            const popupEl = e.popup.getElement();
            if (!popupEl) return;

            updatePlacement();
            map.on('moveend', updatePlacement);

            popupEl.addEventListener('mouseenter', () => {
                if (closeTimer) {
                    clearTimeout(closeTimer);
                    closeTimer = null;
                }
            });

            popupEl.addEventListener('mouseleave', () => {
                if (isPinned) return;
                closeTimer = setTimeout(() => {
                    marker.closePopup();
                }, 220);
            });
        });

        marker.on('popupclose', function () {
            isPinned = false;
            map.off('moveend', updatePlacement);
        });

        const range = parseAgeRangeMa(site.age);
        window.atlasState.siteItems.push({
            id: site.id,
            speciesIds: [site.speciesId],
            marker,
            pin: () => {
                isPinned = true;
                marker.openPopup();
            },
            appearMa: Math.max(typeof site.appearMa === 'number' ? site.appearMa : range.startMa, window.atlasData.timelineEndMa),
            endMa: typeof site.endMa === 'number' ? site.endMa : range.endMa,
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

function initMigrationRoutes(map, hiddenOverlays) {
    window.atlasData.waves.forEach(wave => {
        const label = getWaveLabel(wave);
        const layerGroup = L.layerGroup();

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
                    <strong>${route.name}</strong><br/>
                    <span style="color:#666; font-size: 12px;">${route.species} • ${route.age}</span>
                    <p style="margin: 6px 0 0; font-size: 13px;">${route.desc}</p>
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

        addOverlay(map, label, layerGroup, hiddenOverlays);
    });
}

function getWaveLabel(wave) {
    const lineStyle = wave.dashArray ? 'dashed' : 'solid';
    return `<span class="wave-item"><span class="wave-swatch" style="color:${wave.color}; border-top-style:${lineStyle};"></span><span><span class="wave-title">${wave.title}</span><span class="wave-age">${wave.age}</span></span></span>`;
}

function addOverlay(map, label, layer, hiddenOverlays) {
    if (!hiddenOverlays.has(label)) {
        layer.addTo(map);
    }
    window.atlasState.overlays[label] = layer;
}

// Approximate species ranges, drawn under the routes and tinted with the species color.
function initSpeciesRanges(map, sites, hiddenOverlays) {
    map.createPane('ranges').style.zIndex = 350;

    const speciesById = new Map((sites || []).map(site => [site.speciesId, site]));
    const layerGroup = L.layerGroup();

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
        polygon.bindTooltip(`${species.species} — approximate range`, { sticky: true, className: 'atlas-tooltip' });

        window.atlasState.rangeItems.push({ layerGroup, speciesIds: [range.speciesId], polygon, phases: range.phases, currentPhase: null });
    });

    const label = '<span class="wave-item"><span class="range-swatch"></span><span><span class="wave-title">Species ranges</span><span class="wave-age">approximate</span></span></span>';
    addOverlay(map, label, layerGroup, hiddenOverlays);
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