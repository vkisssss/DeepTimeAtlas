window.atlasState = {
    map: null,
    routeItems: [],
    siteItems: []
};

window.loadMap = (sites, initialMa = 0.80) => {
    const container = document.getElementById('map');
    if (!container) return;

    if (window.atlasState.map) {
        window.atlasState.map.remove();
    }

    const map = L.map('map', {
        zoomControl: true
    }).setView([28.0, 45.0], 3);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors',
        maxZoom: 18
    }).addTo(map);

    window.atlasState.map = map;
    window.atlasState.routeItems = [];
    window.atlasState.siteItems = [];

    initMigrationRoutes(map);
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

function initSiteMarkers(map, sites) {
    if (!sites) return;

    const siteIcon = L.divIcon({
        className: '',
        html: '<div class="atlas-pin"></div>',
        iconSize: [18, 18],
        iconAnchor: [9, 9],
        popupAnchor: [0, -10]
    });

    sites.forEach(site => {
        const marker = L.marker([site.latitude, site.longitude], { icon: siteIcon });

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
            autoPanPadding: false
        });

        let closeTimer = null;
        let isPinned = false;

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
        });

        const range = parseAgeRangeMa(site.age);
        window.atlasState.siteItems.push({
            marker,
            appearMa: typeof site.appearMa === 'number' ? site.appearMa : range.startMa,
            endMa: typeof site.endMa === 'number' ? site.endMa : range.endMa
        });
    });
}

function initMigrationRoutes(map) {
    const waves = [
        {
            label: '<span class="wave-item"><span class="wave-swatch" style="color:#d9534f; border-top-style:solid;"></span><span><span class="wave-title">Out of Africa I</span><span class="wave-age">1.95–1.35 Ma</span></span></span>',
            color: '#d9534f',
            dashArray: null,
            routes: [
                {
                    name: 'East Africa to Levant & Caucasus',
                    species: 'Homo erectus / ergaster',
                    age: '~1.95 – 1.65 Ma',
                    startMa: 1.95,
                    endMa: 1.65,
                    desc: 'Initial dispersal from East Africa along the Nile Valley through Ubeidiya to Dmanisi in the Caucasus.',
                    coords: [
                        [-2.90, 35.50], [4.00, 36.50], [11.50, 40.50], [24.00, 32.80],
                        [30.10, 31.20], [32.68, 35.55], [37.50, 39.50], [41.33, 44.34]
                    ]
                },
                {
                    name: 'South Asian & Sundaland Dispersal (Java)',
                    species: 'Homo erectus',
                    age: '~1.71 – 1.35 Ma',
                    startMa: 1.71,
                    endMa: 1.35,
                    desc: 'Expansion from the Levantine corridor across Iran, Northern India, and Southeast Asia to Java (Mojokerto, Sangiran).',
                    coords: [
                        [32.68, 35.55], [33.50, 44.00], [30.50, 53.00], [27.50, 62.00],
                        [26.00, 74.00], [24.00, 86.00], [21.50, 98.00], [15.00, 98.50],
                        [4.00, 102.00], [-2.50, 104.50], [-7.40, 111.50]
                    ]
                }
            ]
        },
        {
            label: '<span class="wave-item"><span class="wave-swatch" style="color:#e67e22; border-top-style:dashed;"></span><span><span class="wave-title">European Dispersal</span><span class="wave-age">1.35–0.85 Ma</span></span></span>',
            color: '#e67e22',
            dashArray: '6, 6',
            routes: [
                {
                    name: 'Anatolian–Balkan Route to Central Europe',
                    species: 'Homo antecessor / heidelbergensis',
                    age: '~1.35 – 0.95 Ma',
                    startMa: 1.35,
                    endMa: 0.95,
                    desc: 'Dispersal across Anatolia and the Balkans into Central Europe (Mauer).',
                    coords: [
                        [37.50, 39.50], [39.50, 32.00], [41.20, 27.50],
                        [44.50, 20.50], [47.20, 14.50], [49.40, 8.80], [50.20, 6.50]
                    ]
                },
                {
                    name: 'Western European Branch (Iberia)',
                    species: 'Homo antecessor',
                    age: '~1.04 – 0.85 Ma',
                    startMa: 1.04,
                    endMa: 0.85,
                    desc: 'Southwestward expansion from Central Europe into the Iberian Peninsula (Gran Dolina).',
                    coords: [
                        [47.20, 14.50], [45.50, 8.50], [43.80, 3.00], [42.35, -3.52]
                    ]
                }
            ]
        },
        {
            label: '<span class="wave-item"><span class="wave-swatch" style="color:#2980b9; border-top-style:dotted;"></span><span><span class="wave-title">North Africa & East Asia</span><span class="wave-age">1.20–0.80 Ma</span></span></span>',
            color: '#2980b9',
            dashArray: '3, 6',
            routes: [
                {
                    name: 'North African Corridor',
                    species: 'Homo erectus / mauritanicus',
                    age: '~1.20 – 0.80 Ma',
                    startMa: 1.20,
                    endMa: 0.80,
                    desc: 'Westward dispersal from the Lower Nile across North Africa to Ternifine (Tighennif).',
                    coords: [
                        [30.10, 31.20], [31.20, 25.00], [32.00, 18.00],
                        [33.20, 11.00], [34.80, 5.50], [35.42, 0.32]
                    ]
                },
                {
                    name: 'East Asian Branch (China)',
                    species: 'Homo erectus pekinensis',
                    age: '~1.15 – 0.80 Ma',
                    startMa: 1.15,
                    endMa: 0.80,
                    desc: 'Northeastward expansion into East Asia reaching Yunxian, Lantian, and Zhoukoudian.',
                    coords: [
                        [21.50, 98.00], [25.50, 104.50], [29.50, 110.50],
                        [33.50, 115.00], [37.50, 116.50]
                    ]
                }
            ]
        },
        {
            label: '<span class="wave-item"><span class="wave-swatch" style="color:#8e44ad; border-top-style:solid;"></span><span><span class="wave-title">Out of Africa II</span><span class="wave-age">0.12–0.04 Ma</span></span></span>',
            color: '#8e44ad',
            dashArray: null,
            routes: [
                {
                    name: 'Southern Route to Australia (Sahul)',
                    species: 'Homo sapiens',
                    age: '~70 – 50 ka',
                    startMa: 0.070,
                    endMa: 0.050,
                    desc: 'Coastal dispersal of modern humans across Arabia, South Asia, and Sundaland to Australia.',
                    coords: [
                        [11.50, 42.50], [16.00, 52.00], [25.00, 62.00],
                        [18.00, 73.00], [10.00, 80.00], [12.00, 99.00],
                        [2.00, 103.00], [-8.00, 115.00], [-14.00, 130.00]
                    ]
                },
                {
                    name: 'Dispersal into Europe',
                    species: 'Homo sapiens',
                    age: '~55 – 40 ka',
                    startMa: 0.055,
                    endMa: 0.040,
                    desc: 'Expansion from the Levant and Anatolia into Europe (overlapping with Neanderthals).',
                    coords: [
                        [32.68, 35.55], [37.50, 36.00], [40.50, 29.00],
                        [43.00, 23.00], [46.50, 16.00], [48.50, 10.00], [44.50, 1.50]
                    ]
                }
            ]
        },
        {
            label: '<span class="wave-item"><span class="wave-swatch" style="color:#16a085; border-top-style:dashed;"></span><span><span class="wave-title">Peopling of the Americas</span><span class="wave-age">25–12 ka</span></span></span>',
            color: '#16a085',
            dashArray: '6, 6',
            routes: [
                {
                    name: 'Beringia to North & South America',
                    species: 'Homo sapiens',
                    age: '~25 – 12 ka',
                    startMa: 0.025,
                    endMa: 0.012,
                    desc: 'Migration across Beringia into North America and southward along the Pacific coast to Monte Verde.',
                    coords: [
                        [62.00, 145.00],  // Сибирь / Колыма
                        [66.00, 170.00],  // Чукотка
                        [65.50, 185.00],  // Берингия / пролив (180° -> 185°)
                        [64.50, 195.00],  // Аляска (-165° + 360°)
                        [60.00, 220.00],  // Западная Канада (-140° + 360°)
                        [48.00, 236.00],  // Вашингтон / Орегон (-124° + 360°)
                        [34.00, 242.00],  // Калифорния (-118° + 360°)
                        [19.00, 260.00],  // Мексика (-100° + 360°)
                        [8.00, 280.00],   // Панамский перешеек (-80° + 360°)
                        [-10.00, 282.00], // Перу (-78° + 360°)
                        [-41.50, 286.80]  // Монте-Верде (-73.2° + 360°)
                    ]
                }
            ]
        }
    ];

    const overlays = {};

    waves.forEach(wave => {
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
                polyline,
                decorator: null,
                color: wave.color,
                coords: route.coords,
                startMa: route.startMa,
                endMa: route.endMa
            });
        });

        layerGroup.addTo(map);
        overlays[wave.label] = layerGroup;
    });

    L.control.layers(null, overlays, {
        collapsed: false,
        position: 'topright'
    }).addTo(map);
}

window.updateTimeline = (currentMa) => {
    const map = window.atlasState.map;
    if (!map) return;

    // 1. МЕТКИ: появляются по appearMa и НЕ пропадают, но старые плавно тускнеют
    window.atlasState.siteItems.forEach(item => {
        const shouldShow = currentMa <= item.appearMa;
        const onMap = map.hasLayer(item.marker);

        if (shouldShow && !onMap) {
            item.marker.addTo(map);
        } else if (!shouldShow && onMap) {
            map.removeLayer(item.marker);
        }

        if (shouldShow) {
            let opacity = 1.0;
            if (currentMa < item.endMa) {
                const ageDiff = item.endMa - currentMa;
                const fade = Math.min(1, ageDiff / 0.15);
                opacity = 1.0 - fade * 0.65;
            }
            item.marker.setOpacity(opacity);
        }
    });

    // 2. СТРЕЛКИ: всегда яркие (0.9) и пересобирают наконечник при росте
    window.atlasState.routeItems.forEach(item => {
        let progress = 0;
        if (currentMa <= item.endMa) {
            progress = 1;
        } else if (currentMa < item.startMa) {
            progress = (item.startMa - currentMa) / (item.startMa - item.endMa);
        }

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
                opacity: 0.9,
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
                                    opacity: 0.9
                                }
                            })
                        }
                    ]
                });
                item.layerGroup.addLayer(item.decorator);
            }
        }
    });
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