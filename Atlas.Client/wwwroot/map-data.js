// Static map content: migration waves and approximate species ranges.
// Coordinates are [lat, lng]. Longitudes above 180 continue eastward across the Bering Strait,
// so the Americas sit on the same world copy as their site markers.
(() => {
    // Colors match the species colors in species.json.
    const ERECTUS = '#C0392B';
    const HEIDELBERGENSIS = '#E67E22';
    const NEANDERTHAL = '#1F6FB5';
    const SAPIENS = '#7B3FA0';

    // speciesIds drives the species filter; a route can override the ids of its wave.
    // Every route runs through dated sites. Paths between them follow plausible corridors, not proven tracks.
    const waves = [
        {
            title: 'Out of Africa I',
            speciesIds: [1],
            age: '1.9–1.6 Ma',
            color: ERECTUS,
            dashArray: null,
            routes: [
                {
                    name: 'East Africa to the Caucasus',
                    species: 'Homo erectus / ergaster',
                    speciesIds: [1, 3],
                    age: '~1.9 – 1.8 Ma',
                    startMa: 1.90,
                    endMa: 1.80,
                    desc: 'From the Turkana Basin through the Nile corridor and the Levant to Dmanisi, the oldest securely dated hominin fossils outside Africa (1.85–1.77 Ma).',
                    coords: [
                        [3.9, 36.2], [5.3, 37.4], [10.3, 40.6], [15.0, 36.5], [22.0, 32.5], [29.5, 31.5],
                        [31.0, 33.8], [32.7, 35.6], [37.0, 37.5], [41.3, 44.2]
                    ]
                },
                {
                    name: 'Southern Asia to Java',
                    species: 'Homo erectus',
                    age: '~1.8 – 1.6 Ma',
                    startMa: 1.80,
                    endMa: 1.60,
                    desc: 'Across Iran and northern India to Sangiran on Java, then joined to the mainland by the exposed Sunda shelf. Arrival estimates range from about 1.8 to 1.3 Ma.',
                    coords: [
                        [32.7, 35.6], [33.5, 43.0], [30.0, 51.0], [27.5, 58.0], [26.0, 66.0], [24.5, 74.0],
                        [24.0, 82.0], [24.0, 91.0], [20.5, 96.5], [14.0, 99.3], [6.5, 101.0], [0.0, 104.0],
                        [-4.5, 107.5], [-7.5, 110.8]
                    ]
                },
                {
                    name: 'Into China',
                    species: 'Homo erectus',
                    age: '~1.75 – 1.6 Ma',
                    startMa: 1.75,
                    endMa: 1.60,
                    desc: 'Through Yuanmou in Yunnan (about 1.7 Ma) to Lantian and the Nihewan Basin near Beijing.',
                    coords: [
                        [24.0, 91.0], [25.7, 101.9], [30.5, 106.5], [34.2, 109.5], [40.2, 114.7]
                    ]
                }
            ]
        },
        {
            title: 'First Europeans',
            speciesIds: [2],
            age: '1.5–0.9 Ma',
            color: HEIDELBERGENSIS,
            dashArray: '6, 6',
            routes: [
                {
                    name: 'Levant to the Danube',
                    species: 'Early Homo (tools only)',
                    age: '~1.5 – 1.4 Ma',
                    startMa: 1.50,
                    endMa: 1.40,
                    desc: 'Through Anatolia and the Danube corridor to Korolevo in western Ukraine, the earliest securely dated hominin presence in Europe (about 1.4 Ma).',
                    coords: [
                        [32.7, 35.6], [36.8, 36.5], [37.9, 29.3], [41.1, 28.6], [44.3, 22.6], [48.2, 23.1]
                    ]
                },
                {
                    name: 'Westward to Iberia',
                    species: 'Early Homo / Homo antecessor',
                    age: '~1.4 – 1.2 Ma',
                    startMa: 1.40,
                    endMa: 1.20,
                    desc: 'Spread from east to west across southern Europe to Atapuerca in Spain (from about 1.2 Ma, later including Gran Dolina).',
                    coords: [
                        [44.3, 22.6], [45.5, 15.5], [45.1, 9.5], [43.8, 5.5], [42.8, 2.8], [42.4, -3.5]
                    ]
                },
                {
                    name: 'North to Britain',
                    species: 'Early Homo (tools and footprints)',
                    age: '~0.95 – 0.9 Ma',
                    startMa: 0.95,
                    endMa: 0.90,
                    desc: 'A brief warm-phase expansion to Happisburgh, when Britain was still joined to the continent.',
                    coords: [
                        [42.4, -3.5], [45.0, -0.3], [49.3, 1.2], [52.8, 1.5]
                    ]
                }
            ]
        },
        {
            title: 'Middle Pleistocene spread',
            speciesIds: [2],
            age: '0.8–0.5 Ma',
            color: HEIDELBERGENSIS,
            dashArray: null,
            routes: [
                {
                    name: 'Handaxe makers into Europe',
                    species: 'Homo heidelbergensis',
                    age: '~0.8 – 0.5 Ma',
                    startMa: 0.80,
                    endMa: 0.50,
                    desc: 'From Africa through the Levant to Mauer and Boxgrove. Debated: whether the African and European fossils belong to one species is still open.',
                    coords: [
                        [10.6, 40.5], [15.0, 36.5], [22.0, 32.5], [29.5, 31.5], [33.0, 35.6], [37.8, 32.5],
                        [41.1, 28.6], [44.5, 21.0], [48.2, 16.5], [49.3, 8.8], [50.9, -0.7]
                    ]
                }
            ]
        },
        {
            title: 'Neanderthals eastward',
            speciesIds: [5],
            age: '80–59 ka',
            color: NEANDERTHAL,
            dashArray: '6, 6',
            routes: [
                {
                    name: 'Caucasus to the Levant',
                    species: 'Homo neanderthalensis',
                    age: '~80 – 60 ka',
                    startMa: 0.080,
                    endMa: 0.060,
                    desc: 'Neanderthals in southwest Asia: Mezmaiskaya, Shanidar, Dederiyeh, Amud and Kebara. The direction of movement is inferred.',
                    coords: [
                        [44.2, 40.0], [41.3, 44.2], [36.8, 44.2], [36.4, 36.9], [32.9, 35.5]
                    ]
                },
                {
                    name: 'Eastern Europe to the Altai',
                    species: 'Homo neanderthalensis',
                    age: '~70 – 59 ka',
                    startMa: 0.070,
                    endMa: 0.059,
                    desc: 'Along the steppe belt north of the Caspian to the Altai. Tools from Chagyrskaya Cave match those of eastern Europe, 3,000–4,000 km to the west.',
                    coords: [
                        [46.3, 16.1], [48.5, 28.0], [47.8, 38.0], [47.5, 47.5], [50.5, 58.0], [52.5, 70.0], [51.4, 84.0]
                    ]
                }
            ]
        },
        {
            title: 'Out of Africa II',
            speciesIds: [6],
            age: '130–32 ka',
            color: SAPIENS,
            dashArray: null,
            routes: [
                {
                    name: 'Early excursion to the Levant',
                    species: 'Homo sapiens',
                    age: '~130 – 100 ka',
                    startMa: 0.130,
                    endMa: 0.100,
                    desc: 'Skhul and Qafzeh show an early expansion that left little trace in people living today.',
                    coords: [
                        [5.4, 35.9], [15.0, 34.0], [22.0, 32.0], [29.5, 31.5], [31.0, 33.8], [32.7, 35.3]
                    ]
                },
                {
                    name: 'Main dispersal to the Persian Plateau',
                    species: 'Homo sapiens',
                    age: '~70 – 60 ka',
                    startMa: 0.070,
                    endMa: 0.060,
                    desc: 'The dispersal behind all non-African populations today. The Persian Plateau is a proposed staging hub. The exit is drawn across Bab-el-Mandeb, but a route through Sinai is also possible.',
                    coords: [
                        [10.3, 40.6], [12.7, 43.3], [16.5, 50.0], [23.0, 56.5], [27.2, 56.8], [32.0, 54.0]
                    ]
                },
                {
                    name: 'To Sahul',
                    species: 'Homo sapiens',
                    age: '~60 – 50 ka',
                    startMa: 0.060,
                    endMa: 0.050,
                    desc: 'Through South Asia and Sundaland, then by sea across Wallacea to Australia. An arrival near 65 ka is claimed but debated.',
                    coords: [
                        [32.0, 54.0], [27.0, 62.0], [25.0, 70.0], [22.9, 77.6], [23.5, 88.0], [20.5, 96.5],
                        [14.0, 99.3], [6.5, 101.0], [1.0, 105.0], [0.5, 111.0], [-2.5, 115.5], [-5.0, 119.7],
                        [-8.7, 125.5], [-12.5, 132.5]
                    ]
                },
                {
                    name: 'Into Europe',
                    species: 'Homo sapiens',
                    age: '~50 – 42 ka',
                    startMa: 0.050,
                    endMa: 0.042,
                    desc: 'Through Anatolia and the Danube corridor (Oase, Hohle Fels) to western Europe, overlapping with the last Neanderthals.',
                    coords: [
                        [32.0, 54.0], [35.5, 45.5], [37.0, 37.5], [39.5, 30.5], [41.8, 26.0], [45.0, 21.8],
                        [48.2, 16.5], [48.4, 9.8], [44.9, 1.0]
                    ]
                },
                {
                    name: 'Across Inner Asia to China',
                    species: 'Homo sapiens',
                    age: '~50 – 40 ka',
                    startMa: 0.050,
                    endMa: 0.040,
                    desc: 'North of the Himalaya through Central Asia and southern Siberia (Tolbaga) to Tianyuan Cave near Beijing.',
                    coords: [
                        [32.0, 54.0], [38.1, 65.0], [43.5, 76.5], [50.5, 84.5], [52.0, 97.0], [51.2, 109.3], [39.7, 115.9]
                    ]
                },
                {
                    name: 'Into Arctic Siberia',
                    species: 'Homo sapiens',
                    age: '~40 – 32 ka',
                    startMa: 0.040,
                    endMa: 0.032,
                    desc: 'North to the Yana River, where people lived above the Arctic Circle by about 32 ka.',
                    coords: [
                        [51.2, 109.3], [57.0, 117.0], [64.0, 127.0], [70.7, 135.4]
                    ]
                }
            ]
        },
        {
            title: 'Peopling of the Americas',
            speciesIds: [6],
            age: '25–13 ka',
            color: SAPIENS,
            dashArray: '6, 6',
            routes: [
                {
                    name: 'Across Beringia',
                    species: 'Homo sapiens',
                    age: '~25 – 16 ka',
                    startMa: 0.025,
                    endMa: 0.016,
                    desc: 'Over the exposed Bering land bridge into Alaska. Footprints at White Sands, dated to about 23 ka, may record an even earlier presence.',
                    coords: [
                        [70.7, 135.4], [68.5, 155.0], [66.5, 172.0], [65.5, 190.0], [64.3, 213.9]
                    ]
                },
                {
                    name: 'Down the Pacific coast',
                    species: 'Homo sapiens',
                    age: '~16 – 13 ka',
                    startMa: 0.016,
                    endMa: 0.013,
                    desc: 'The leading model for entry south of the ice sheets: past Paisley Caves and Quebrada Jaguay to Fell\'s Cave in Patagonia. Monte Verde is no longer used as an anchor because its age was disputed in 2026.',
                    coords: [
                        [65.5, 190.0], [58.0, 201.0], [59.5, 216.0], [55.0, 228.0], [48.5, 235.0], [42.8, 236.5],
                        [34.0, 240.0], [24.0, 249.0], [17.5, 259.0], [13.5, 270.0], [8.3, 279.0], [-1.0, 279.7],
                        [-10.0, 281.8], [-17.0, 287.0], [-30.0, 288.6], [-42.0, 287.0], [-52.0, 290.1]
                    ]
                }
            ]
        }
    ];

    // Coarse land outlines used as building blocks for the ranges.
    const R = {
        africaEast: [[18, 38], [15, 39.8], [12.6, 43.2], [10.5, 45], [11.8, 51], [8, 50], [2, 45.5], [-2, 41], [-5, 39], [-10.5, 40.3], [-11, 34], [-9, 30], [-2, 29], [4, 31], [10, 34], [18, 33]],
        africaSouth: [[-10.5, 40.3], [-15, 40.6], [-20, 35], [-25.5, 33], [-29, 31.8], [-33.5, 27.3], [-34.3, 22], [-34.4, 18.6], [-29, 16.8], [-23, 14.5], [-17, 11.8], [-11, 14], [-9, 22], [-9, 30], [-10, 34]],
        africaNorthwest: [[35.9, -5.5], [35.2, -2], [36.8, 3], [37.2, 10], [33.8, 10.6], [32.8, 13], [30.5, 17], [28, 20], [28, 8], [28, 0], [28, -12], [31, -9.8], [34, -6.8]],
        africaNortheast: [[31.5, 31], [31, 25], [32.8, 22], [30.2, 19], [24, 24], [18, 30], [16, 32], [16, 38.8], [22, 36.8], [28, 33.5], [29.8, 32.6]],
        africaWest: [[15, -17], [12, -16.5], [8, -13], [5, -8], [5.5, 2], [4.5, 9], [7, 14], [6, 22], [8, 32], [16, 32], [16, 15], [16, 0]],
        africaCentral: [[6, 22], [7, 14], [4, 9.7], [-1, 9.3], [-6, 12.3], [-11, 14], [-9, 22], [-9, 30], [4, 31], [8, 32]],
        levant: [[37, 36], [35, 35.8], [33, 35], [31.3, 34.2], [31.2, 32.3], [29.8, 32.6], [28, 34.5], [29.5, 35.2], [31, 38], [34, 42], [37.5, 42]],
        arabia: [[29.5, 35.2], [25, 37.3], [20, 40.2], [16, 42.8], [12.7, 43.6], [14.5, 49], [17, 54.5], [22.5, 59.7], [25, 56.5], [24.2, 52], [26.5, 50.1], [29.8, 48], [33, 43], [31, 38]],
        anatolia: [[41.1, 29], [42, 34], [41.2, 38], [41.5, 41.5], [39.5, 44], [37.2, 42], [36.6, 36.2], [36.1, 33], [36.8, 31], [36.7, 28.2], [39, 26.5], [40.3, 26.6]],
        caucasus: [[41.5, 41.5], [43.5, 40], [45.2, 37], [45.5, 44], [44, 47.4], [41.5, 48.8], [38.5, 48.8], [38, 45], [39.5, 44]],
        iran: [[37.5, 42], [38, 45], [38.5, 48.8], [37, 50], [36.8, 54], [37.5, 59], [35, 62], [30, 62], [25.3, 61.5], [25.5, 58], [27, 56.5], [27, 52.5], [30, 50], [30, 48], [33, 43]],
        centralAsia: [[37.5, 59], [42, 59], [44.5, 65], [44, 75], [43, 80], [40, 75], [37, 71], [35, 66], [35, 62]],
        steppe: [[45.5, 44], [54, 48], [54, 62], [54, 76], [49, 77], [44.5, 65], [47, 53], [46, 48]],
        altai: [[54, 76], [54, 88], [52.5, 92], [49.5, 90], [47.5, 84], [49, 77]],
        india: [[25.3, 61.5], [30, 62], [34, 70], [33, 75], [29, 80], [27, 88], [26, 92], [22.5, 91], [21.5, 87.5], [16, 81.5], [12, 80], [8.2, 77.6], [13, 74.6], [19, 72.8], [21, 70], [23, 68], [24.8, 66.8]],
        indochina: [[26, 92], [27.5, 98], [23, 106], [21.5, 108], [16, 108.2], [11.5, 109], [9, 105], [13, 100.6], [13.5, 98], [16, 95], [20, 92.8], [22.5, 91]],
        sunda: [[13, 100.5], [9, 104.8], [8.5, 109], [6.9, 116.7], [1, 118.5], [-4, 116.3], [-8.2, 114.5], [-7.8, 106], [-5.5, 104], [0, 98.8], [5.5, 95.3], [5, 98], [9, 98], [13, 98.5]],
        chinaSouth: [[23, 106], [21.5, 108], [21.3, 110.5], [23, 116.8], [26, 119.8], [30, 122], [33, 120.5], [33.5, 104], [27.5, 98]],
        chinaNorth: [[33.5, 104], [33, 120.5], [35, 119.3], [37, 122.3], [38, 118.5], [39.2, 118], [40.9, 121.5], [42.5, 125], [44, 122], [42, 112], [38, 104]],
        manchuria: [[40.9, 121.5], [39, 121.5], [40, 124.3], [37, 126.6], [34.5, 126.5], [35.3, 129.3], [38.5, 128.3], [42.3, 130.7], [47, 134], [49, 127], [46, 122], [44, 122]],
        tibet: [[38, 98], [37, 104], [33.5, 104], [31, 98], [34, 94]],
        iberia: [[43.4, -1.8], [43.5, -8], [42, -8.8], [38.7, -9.3], [37, -8.8], [36.1, -5.5], [36.8, -2], [39, -0.2], [41.2, 2], [42.4, 3.2]],
        france: [[43.4, -1.8], [42.4, 3.2], [43.4, 4.5], [43.3, 6.5], [44.2, 8.5], [46, 7], [49, 8], [51.2, 6], [51.4, 3.5], [50.8, 1.6], [49.5, 0], [49.6, -1.6], [48.5, -4.6], [46.5, -1.8]],
        britain: [[50.2, -5.3], [51.7, -5], [53.3, -3], [54, -0.2], [52.9, 1.5], [51.2, 1.3], [50.8, 0]],
        centralEurope: [[51.2, 6], [49, 8], [46, 7], [45.5, 13.6], [46, 20], [48, 24], [50, 24], [52, 20], [53, 13], [53, 7]],
        italy: [[44.2, 8.5], [46, 7], [46, 13.5], [45.2, 12.3], [43.6, 13.6], [41.9, 16], [40, 18.4], [38, 16], [40.7, 14.3], [42, 11.8]],
        balkans: [[45.5, 13.6], [43.5, 16], [42, 19], [39.5, 20], [36.6, 22.3], [38, 24], [40.5, 23], [40.9, 26], [42, 27.9], [44.5, 29], [46, 30.5], [48, 24], [46, 20]],
        easternEurope: [[48, 24], [52, 20], [54, 28], [54, 48], [45.5, 44], [45.2, 37], [46.5, 35], [44.5, 34], [46, 33], [46, 30.5]],
        northeastEurope: [[54, 20], [57, 21.5], [59.3, 24], [60, 30], [68, 42], [68, 60], [54, 62], [54, 48], [54, 28]],
        scandinavia: [[55.5, 13], [59, 11], [58.2, 7.5], [62, 5.2], [70.5, 23], [69.5, 31], [60.5, 30], [60, 23], [65.5, 25], [65.5, 22], [61, 17.2], [57, 16.6]],
        siberiaSouth: [[54, 88], [57, 95], [56, 118], [52, 130], [47, 134], [49, 127], [46, 122], [42, 112], [47, 98], [49.5, 90]],
        siberiaNorth: [[54, 62], [62, 66], [67, 75], [71, 100], [72, 130], [70, 150], [69.5, 170], [66, 180], [62.5, 179], [60, 170], [60, 160], [59.5, 150], [59, 143], [54.5, 136], [52, 130], [56, 118], [57, 95], [54, 88], [54, 76]],
        japan: [[33, 130], [35.5, 133], [37.5, 138], [41.4, 140.3], [45.3, 142], [43.2, 145.5], [42, 143], [38.3, 141.5], [35, 140.5], [33.6, 135.8], [31.2, 130.8]],
        sulawesi: [[1.5, 125], [0.5, 120], [-3, 118.9], [-5.5, 119.5], [-5.4, 120.3], [-2.8, 121], [-4.5, 122.5], [-1, 123]],
        flores: [[-8.3, 119.9], [-8.1, 123], [-8.9, 121.5], [-8.8, 119.9]],
        sahul: [[-1, 131], [-2.5, 141], [-9.5, 148.5], [-11, 143.5], [-16, 145.5], [-25, 153], [-33, 151.8], [-38, 148.5], [-43.5, 147], [-43, 145.5], [-39, 143.5], [-35.5, 137], [-32, 132.5], [-34.5, 119], [-34, 115], [-26, 113.5], [-21, 116], [-17, 122], [-13, 127], [-9.5, 133], [-8, 138], [-4, 133]],
        // Land left above water once the ice-age shelves had flooded.
        malayPeninsula: [[13, 98.5], [13, 100.5], [9, 99.3], [6.2, 102.2], [1.4, 104.2], [3, 101.2], [6.5, 99.8], [9, 98.2]],
        sumatra: [[5.6, 95.3], [3.8, 98.7], [-1, 104], [-5.8, 105.8], [-5.5, 104.4], [-1, 100.3], [2, 98.2]],
        java: [[-6, 106], [-6.5, 111], [-7.7, 114.5], [-8.6, 114.4], [-8.2, 110], [-7.4, 106.4]],
        borneo: [[1.9, 109.3], [3.2, 113], [7, 116.8], [5.2, 119], [1, 118.5], [-3.8, 116.2], [-3.3, 111.5], [0, 109.2]],
        newGuinea: [[-0.8, 131.5], [-2.5, 141], [-6, 147.5], [-10.4, 150], [-9, 143.3], [-8.3, 138], [-4.5, 134]],
        australia: [[-10.8, 142.5], [-16, 145.5], [-25, 153], [-33, 151.8], [-38, 148.5], [-39, 143.5], [-35.5, 137], [-32, 132.5], [-34.5, 119], [-34, 115], [-26, 113.5], [-21, 116], [-17, 122], [-14, 127], [-11.5, 132], [-12.2, 136.8], [-15, 135.7], [-17.6, 140.3], [-16, 141.5]],
        tasmania: [[-40.8, 145], [-41, 148.2], [-43.5, 147], [-43, 145.7]],
        chukotka: [[69.5, 170], [66, 190], [64.5, 187.5], [62.5, 179], [60, 170]],
        alaska: [[68, 219], [64, 219], [60.5, 213], [59, 205], [55.5, 198], [59, 202], [61, 194], [66, 193], [69, 194], [71, 204]],
        // Deserts and high plateaus that were largely empty until the Holocene.
        sahara: [[28, -12], [28, 20], [24, 24], [18, 30], [16, 32], [16, 0], [15, -17], [21, -17]],
        innerAsia: [[42, 112], [47, 98], [49.5, 90], [47.5, 84], [43, 80], [40, 75], [34, 76], [29, 80], [27, 88], [26, 92], [27.5, 98], [33.5, 104], [38, 104]],
        beringia: [[66, 180], [62.5, 179], [58, 190], [55.5, 196], [59, 205], [60.5, 213], [64, 219], [68, 219], [70, 205], [69, 185]],
        northAmericaSouthOfIce: [[49, 235.5], [40.3, 235.7], [34.5, 239.4], [28, 245], [23, 250], [23, 253.5], [19.5, 254.6], [16, 260], [16, 265.5], [13, 272], [9.5, 275.5], [7.5, 280], [9, 282.5], [9.4, 280], [11, 276.3], [16, 272], [21, 273], [18.5, 268], [19, 264], [26, 262.7], [29.5, 266], [30, 275], [25.3, 279.3], [31, 278.6], [35.5, 284.3], [40.5, 286], [42, 280], [46, 265], [49, 250]],
        canada: [[49, 235.5], [55, 228], [59.5, 220], [60.5, 213], [64, 219], [68, 219], [70, 235], [68, 250], [67, 265], [58, 266], [55, 278], [51.5, 280], [55, 282], [62, 283], [58, 296], [53, 304], [47, 300], [43.5, 294], [40.5, 286], [42, 280], [46, 265], [49, 250]],
        southAmerica: [[7.5, 280], [9, 282.5], [12, 288.5], [10.5, 297], [5, 308], [0, 310], [-5, 324.5], [-13, 321.5], [-23, 318], [-34, 307], [-39, 302], [-47, 294.2], [-52.5, 291.5], [-55, 292], [-52, 285.5], [-42, 286], [-30, 288.5], [-18.3, 289.6], [-14, 283.7], [-5, 278.8], [1, 280]]
    };

    const AFRICA = [R.africaEast, R.africaSouth, R.africaNorthwest, R.africaNortheast, R.africaWest, R.africaCentral];
    const EUROPE = [R.iberia, R.france, R.centralEurope, R.italy, R.balkans, R.easternEurope];
    const SOUTHERN_ASIA = [R.levant, R.arabia, R.iran, R.india, R.indochina, R.sunda];
    const INNER_EAST_ASIA = [R.anatolia, R.caucasus, R.centralAsia, R.steppe, R.altai, R.siberiaSouth, R.chinaNorth, R.chinaSouth, R.manchuria, R.japan];
    const OLD_WORLD_AND_SAHUL = [...AFRICA, ...EUROPE, ...SOUTHERN_ASIA, ...INNER_EAST_ASIA, R.sahul, R.sulawesi, R.flores];

    const HOLOCENE_WORLD = [
        ...OLD_WORLD_AND_SAHUL.filter(area => area !== R.sunda && area !== R.sahul),
        R.malayPeninsula, R.sumatra, R.java, R.borneo, R.newGuinea, R.australia, R.tasmania,
        R.sahara, R.innerAsia, R.britain, R.northeastEurope, R.scandinavia, R.siberiaNorth, R.chukotka, R.alaska,
        R.canada, R.northAmericaSouthOfIce, R.southAmerica
    ];

    // Species ids follow species.json and the species assigned to this atlas's sites.
    // A phase applies while startMa >= currentMa > endMa.
    const ranges = [
        {
            speciesId: 3,
            phases: [
                { startMa: 1.95, endMa: 1.80, areas: [R.africaEast, R.africaSouth] },
                { startMa: 1.80, endMa: 1.40, areas: [R.africaEast, R.africaSouth, R.levant, R.caucasus] },
                { startMa: 1.40, endMa: 1.00, areas: [R.africaEast, R.africaSouth] }
            ]
        },
        {
            speciesId: 1,
            phases: [
                { startMa: 1.80, endMa: 1.60, areas: [R.iran, R.india, R.indochina, R.sunda] },
                { startMa: 1.60, endMa: 1.00, areas: [R.iran, R.india, R.indochina, R.sunda, R.chinaSouth, R.chinaNorth] },
                { startMa: 1.00, endMa: 0.60, areas: [R.africaEast, R.africaNorthwest, R.africaNortheast, R.india, R.indochina, R.sunda, R.chinaSouth, R.chinaNorth] },
                { startMa: 0.60, endMa: 0.25, areas: [R.india, R.indochina, R.sunda, R.chinaSouth, R.chinaNorth] },
                { startMa: 0.25, endMa: 0.11, areas: [R.sunda] }
            ]
        },
        {
            speciesId: 2,
            phases: [
                { startMa: 1.40, endMa: 0.90, areas: [R.iberia, R.france, R.italy, R.balkans] },
                { startMa: 0.90, endMa: 0.70, areas: [R.iberia, R.france, R.italy, R.balkans, R.britain] },
                { startMa: 0.70, endMa: 0.40, areas: [R.africaEast, R.africaSouth, R.levant, R.anatolia, R.balkans, R.italy, R.centralEurope, R.france, R.iberia, R.britain] },
                { startMa: 0.40, endMa: 0.28, areas: [R.africaSouth, R.balkans, R.italy, R.centralEurope, R.france] },
                { startMa: 0.28, endMa: 0.20, areas: [R.balkans, R.centralEurope, R.chinaNorth, R.manchuria] }
            ]
        },
        {
            speciesId: 5,
            phases: [
                { startMa: 0.430, endMa: 0.200, areas: [R.iberia, R.france, R.britain, R.centralEurope, R.italy] },
                { startMa: 0.200, endMa: 0.130, areas: [R.iberia, R.france, R.centralEurope, R.italy, R.balkans, R.anatolia] },
                { startMa: 0.130, endMa: 0.065, areas: [...EUROPE, R.anatolia, R.caucasus, R.levant, R.iran, R.centralAsia, R.altai] },
                { startMa: 0.065, endMa: 0.045, areas: [...EUROPE, R.britain, R.anatolia, R.caucasus, R.levant, R.iran, R.centralAsia, R.steppe, R.altai] },
                { startMa: 0.045, endMa: 0.040, areas: [R.iberia, R.france, R.centralEurope, R.balkans, R.caucasus] }
            ]
        },
        {
            speciesId: 4,
            phases: [
                { startMa: 0.200, endMa: 0.050, areas: [R.altai, R.tibet, R.chinaNorth, R.chinaSouth, R.manchuria, R.indochina] },
                { startMa: 0.050, endMa: 0.040, areas: [R.tibet] }
            ]
        },
        {
            speciesId: 7,
            phases: [
                { startMa: 0.260, endMa: 0.190, areas: [R.africaSouth, R.africaEast] }
            ]
        },
        {
            speciesId: 8,
            phases: [
                { startMa: 0.100, endMa: 0.050, areas: [R.flores] }
            ]
        },
        {
            speciesId: 6,
            phases: [
                { startMa: 0.315, endMa: 0.200, areas: [R.africaNorthwest, R.africaEast] },
                { startMa: 0.200, endMa: 0.130, areas: [R.africaEast, R.africaSouth, R.africaNorthwest, R.africaNortheast, R.africaWest] },
                { startMa: 0.130, endMa: 0.080, areas: [...AFRICA, R.levant, R.arabia] },
                { startMa: 0.080, endMa: 0.060, areas: AFRICA },
                { startMa: 0.060, endMa: 0.050, areas: [...AFRICA, ...SOUTHERN_ASIA] },
                { startMa: 0.050, endMa: 0.045, areas: [...AFRICA, ...SOUTHERN_ASIA, R.sahul, R.sulawesi, R.anatolia, R.balkans, R.centralAsia, R.altai] },
                { startMa: 0.045, endMa: 0.032, areas: OLD_WORLD_AND_SAHUL },
                { startMa: 0.032, endMa: 0.016, areas: [...OLD_WORLD_AND_SAHUL, R.siberiaNorth, R.beringia] },
                { startMa: 0.016, endMa: 0.0145, areas: [...OLD_WORLD_AND_SAHUL, R.britain, R.siberiaNorth, R.beringia, R.northAmericaSouthOfIce] },
                { startMa: 0.0145, endMa: 0.0115, areas: [...OLD_WORLD_AND_SAHUL, R.britain, R.siberiaNorth, R.beringia, R.northAmericaSouthOfIce, R.southAmerica] },
                { startMa: 0.0115, endMa: -1, areas: HOLOCENE_WORLD }
            ]
        }
    ];

    // First settled and farming communities (site Ids from sites.json). Their markers never fade.
    const settledSiteIds = [
        138, // Fertile Crescent
        139, // Yangtze & Yellow River Basins
        140, // New Guinea Highlands (Kuk Swamp)
        149, // Hemudu
        150, // Tell Brak
        151  // Catalhoyuk
    ];

    // Last position of the timeline slider (see Milestones in Home.razor).
    // Younger sites, such as Mesoamerica (Id 157, from 3.5 ka), appear at this mark.
    const timelineEndMa = 0.004;

    window.atlasData = { waves, ranges, settledSiteIds, timelineEndMa };
})();
