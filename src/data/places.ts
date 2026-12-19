import { PlaceCategory, PlaceEntry, PresetDefinition } from '../types/earth';
import { LIDAR_ARCHAEOLOGY_SITES } from './lidarSites';

export const CITIES_BY_CONTINENT: Record<
  Exclude<PlaceCategory, 'Peaks' | 'Trenches' | 'Archaeological (LiDAR)'>,
  Array<[string, number, number]>
> = {
  Europe: [
    ['London', -0.12, 51.5],
    ['Manchester', -2.24, 53.48],
    ['Paris', 2.35, 48.86],
    ['Berlin', 13.4, 52.52],
    ['Frankfurt', 8.68, 50.11],
    ['Munich', 11.58, 48.14],
    ['Vienna', 16.37, 48.21],
    ['Zurich', 8.54, 47.37],
    ['CERN LHC (Geneva)', 6.0557, 46.233],
    ['Rome', 12.5, 41.9],
    ['Madrid', -3.7, 40.42],
    ['Athens', 23.73, 37.98],
    ['Oslo', 10.75, 59.91],
    ['Reykjavik', -21.94, 64.15],
    ['Istanbul', 28.98, 41.01],
    ['Moscow', 37.62, 55.75],
  ],
  Asia: [
    ['Tokyo', 139.69, 35.69],
    ['Beijing', 116.4, 39.9],
    ['Shanghai', 121.47, 31.23],
    ['Taipei', 121.57, 25.03],
    ['Hong Kong', 114.17, 22.32],
    ['Seoul', 126.98, 37.57],
    ['Delhi', 77.2, 28.61],
    ['Mumbai', 72.88, 19.08],
    ['Islamabad', 73.05, 33.68],
    ['Kathmandu', 85.32, 27.72],
    ['Bangkok', 100.5, 13.76],
    ['Singapore', 103.82, 1.35],
    ['Doha', 51.53, 25.29],
    ['Dubai', 55.27, 25.2],
    ['Almaty', 76.89, 43.24],
    ['Krasnoyarsk', 92.89, 56.01],
    ['Ulaanbaatar', 106.91, 47.92],
  ],
  'North America': [
    ['New York', -74.01, 40.71],
    ['Washington', -77.04, 38.9],
    ['Miami', -80.19, 25.76],
    ['Chicago', -87.63, 41.88],
    ['Houston', -95.37, 29.76],
    ['Denver', -104.99, 39.74],
    ['Los Angeles', -118.24, 34.05],
    ['San Francisco', -122.42, 37.77],
    ['Seattle', -122.33, 47.61],
    ['Vancouver', -123.12, 49.28],
    ['Toronto', -79.38, 43.65],
    ['Mexico City', -99.13, 19.43],
    ['Anchorage', -149.9, 61.22],
    ['Honolulu', -157.86, 21.31],
  ],
  'South America': [
    ['Rio de Janeiro', -43.17, -22.91],
    ['São Paulo', -46.63, -23.55],
    ['Brasília', -47.93, -15.78],
    ['Buenos Aires', -58.38, -34.6],
    ['Santiago', -70.65, -33.45],
    ['Lima', -77.04, -12.05],
    ['Bogotá', -74.07, 4.71],
    ['Quito', -78.47, -0.18],
    ['Punta Arenas', -70.9171, -53.1638],
    ['Ushuaia', -68.3, -54.8],
  ],
  Africa: [
    ['Cairo', 31.24, 30.04],
    ['Casablanca', -7.59, 33.57],
    ['Nairobi', 36.82, -1.29],
    ['Addis Ababa', 38.74, 9.03],
    ['Lagos', 3.38, 6.52],
    ['Johannesburg', 28.05, -26.2],
    ['Cape Town', 18.42, -33.92],
    ['Antananarivo', 47.52, -18.88],
  ],
  Oceania: [
    ['Sydney', 151.21, -33.87],
    ['Melbourne', 144.96, -37.81],
    ['Canberra', 149.13, -35.28],
    ['Perth', 115.86, -31.95],
    ['Auckland', 174.76, -36.85],
    ['Wellington', 174.78, -41.29],
    ['Suva', 178.44, -18.14],
  ],
  Antarctica: [
    ['Dome Argus (Dome A)', 77.37, -80.37],
    ['Concordia (Dome C)', 123.35, -75.1],
    ['Dome Fuji Station', 39.7, -77.32],
    ['Vostok Station', 106.84, -78.46],
    ['Amundsen–Scott South Pole', 0.0, -89.8],
    ['McMurdo Station', 166.67, -77.85],
    ['Troll Station (Queen Maud)', 2.53, -72.01],
    ['Union Glacier Camp', -83.27, -79.77],
    ['Rothera Research Station', -68.13, -67.57],
  ],
};

export const PEAKS: Array<[string, number, number, number]> = [
  ['Everest', 86.925, 27.988, 8849],
  ['K2', 76.515, 35.88, 8611],
  ['Kangchenjunga', 88.147, 27.703, 8586],
  ['Denali', -151.007, 63.069, 6190],
  ['Aconcagua', -70.011, -32.653, 6961],
  ['Ojos del Salado', -68.541, -27.109, 6893],
  ['Chimborazo', -78.82, -1.469, 6263],
  ['Mt Logan', -140.405, 60.567, 5959],
  ['Kilimanjaro', 37.356, -3.067, 5895],
  ['Elbrus', 42.438, 43.352, 5642],
  ['Puncak Jaya', 137.158, -4.078, 4884],
  ['Mont Blanc', 6.865, 45.833, 4808],
  ['Mauna Kea', -155.468, 19.82, 4207],
  ['Mt Cook', 170.142, -43.595, 3724],
  ['Vinson (Antarctica)', -85.617, -78.525, 4892],
  ['Dome Argus (Antarctica)', 77.37, -80.37, 4093],
  ['Erebus (Antarctica)', 167.17, -77.53, 3794],
];

export const TRENCHES: Array<[string, number, number, number]> = [
  ['Challenger Deep · Mariana Trench', 142.2, 11.37, -10935],
  ['Horizon Deep · Tonga Trench', -174.72, -23.26, -10882],
  ['Kuril–Kamchatka Trench', 152, 45, -10542],
  ['Emden Deep · Philippine Trench', 126.6, 10.4, -10540],
  ['Kermadec Trench', -177.3, -31.9, -10047],
  ['Izu–Ogasawara Trench', 142.8, 29.5, -9780],
  ['Japan Trench', 142.8, 36, -8412],
  ['Milwaukee Deep · Puerto Rico Trench', -66.5, 19.6, -8376],
  ['Meteor Deep · S. Sandwich Trench', -26, -55.5, -8202],
  ['Richards Deep · Peru–Chile Trench', -71.4, -23.3, -8065],
  ['Romanche Trench', -18, -0.3, -7758],
  ['Cayman Trough', -80, 19.4, -7686],
  ['Aleutian Trench', -172, 51, -7679],
  ['Weber Deep · Banda Sea', 131.6, -5, -7440],
  ['Java (Sunda) Trench', 110, -10.5, -7290],
  ['Molloy Hole · Arctic', 2.8, 79.1, -5669],
];

export const GEO_LABELS: Array<[string, number, number, string]> = [
  ['NORTH POLE', 0, 89.5, 'NORTH POLE'],
  ['ANTARCTICA', 0, -72, 'ANTARCTICA'],
  ['ANTARCTICA 180', 180, -72, 'ANTARCTICA'],
  ['ANTARCTICA 90E', 90, -72, 'ANTARCTICA'],
  ['ANTARCTICA 90W', -90, -72, 'ANTARCTICA'],
  ['PACIFIC OCEAN', -160, 5, 'PACIFIC OCEAN'],
  ['ATLANTIC OCEAN', -30, 10, 'ATLANTIC OCEAN'],
  ['INDIAN OCEAN', 80, -20, 'INDIAN OCEAN'],
  ['ARCTIC OCEAN', -90, 82, 'ARCTIC OCEAN'],
  ['SOUTHERN OCEAN', -130, -62, 'SOUTHERN OCEAN'],
  ['AFRICA', 20, 5, 'AFRICA'],
  ['EUROPE', 15, 50, 'EUROPE'],
  ['ASIA', 95, 50, 'ASIA'],
  ['N. AMERICA', -100, 45, 'N. AMERICA'],
  ['S. AMERICA', -60, -15, 'S. AMERICA'],
  ['AUSTRALIA', 134, -25, 'AUSTRALIA'],
  ['Union Glacier Camp', -83.27, -79.77, 'Union Glacier Camp'],
];

export const MAG_LABELS: Array<[string, number, number, string]> = [
  ['Equator null', -135, 0, 'EQUATOR MAGNETIC NULL'],
];

export function buildAllPlaces(): PlaceEntry[] {
  const list: PlaceEntry[] = [];

  for (const [continent, cities] of Object.entries(CITIES_BY_CONTINENT) as Array<
    [Exclude<PlaceCategory, 'Peaks' | 'Trenches' | 'Archaeological (LiDAR)'>, Array<[string, number, number]>]
  >) {
    for (const [name, lon, lat] of cities) {
      list.push({
        id: `city:${continent}:${name}`,
        type: 'city',
        category: continent,
        name,
        lon,
        lat,
        realAlt: null,
        labelText: `✈ ${name}`,
      });
    }
  }

  for (const site of LIDAR_ARCHAEOLOGY_SITES) {
    list.push({
      id: site.id,
      type: 'lidar',
      category: 'Archaeological (LiDAR)',
      name: site.name,
      lon: site.lon,
      lat: site.lat,
      realAlt: site.alt,
      labelText: `❖ ${site.name}`,
    });
  }

  for (const [name, lon, lat, realAlt] of PEAKS) {
    list.push({
      id: `pk:${name}`,
      type: 'pk',
      category: 'Peaks',
      name,
      lon,
      lat,
      realAlt,
      labelText: `▲ ${name} ${realAlt.toLocaleString('en-US')} m`,
    });
  }

  for (const [name, lon, lat, realAlt] of TRENCHES) {
    list.push({
      id: `tr:${name}`,
      type: 'tr',
      category: 'Trenches',
      name,
      lon,
      lat,
      realAlt,
      labelText: `▼ ${name} ${realAlt.toLocaleString('en-US')} m`,
    });
  }

  for (const [name, lon, lat, labelText] of GEO_LABELS) {
    list.push({
      id: `geo:${name}`,
      type: 'geo',
      category: 'Geographic',
      name,
      lon,
      lat,
      realAlt: null,
      labelText,
    });
  }

  for (const [name, lon, lat, labelText] of MAG_LABELS) {
    list.push({
      id: `mag:${name}`,
      type: 'mag',
      category: 'Magnetic',
      name,
      lon,
      lat,
      realAlt: null,
      labelText,
    });
  }

  return list;
}

export const PRESETS: PresetDefinition[] = [
  // Curated Scenery & Topography Views
  {
    id: 'localGroundHd',
    label: 'Ground Detail HD (~28 m Offline)',
    subtitle: 'Local mountains, hills, rivers & GPS · works offline',
    group: 'scenic',
  },
  {
    id: 'seasonsEurasia',
    label: 'Seasons · Europe & Asia Snow Cycle',
    subtitle: 'Tilted ISS view · Winter snow melts at Tropic of Cancer',
    group: 'scenic',
  },
  {
    id: 'himalaya',
    label: 'Himalaya & Tibetan Roof',
    subtitle: 'Everest ridge & plateau relief',
    group: 'scenic',
  },
  {
    id: 'alps',
    label: 'European Alps & Mont Blanc',
    subtitle: 'Alpine arc & Po Valley drop',
    group: 'scenic',
  },
  {
    id: 'rockies',
    label: 'Rockies & Colorado Plateau',
    subtitle: 'Western Cordillera canyon relief',
    group: 'scenic',
  },
  {
    id: 'andes',
    label: 'Patagonian Andes & Fjords',
    subtitle: 'Aconcagua spine & Chile Trench',
    group: 'scenic',
  },
  {
    id: 'rift',
    label: 'East African Rift & Kilimanjaro',
    subtitle: 'Volcanic highlands & rift lakes',
    group: 'scenic',
  },
  {
    id: 'japan',
    label: 'Japan Arc & Pacific Rim',
    subtitle: 'Mount Fuji to Japan Trench',
    group: 'scenic',
  },
  {
    id: 'abyssOverview',
    label: 'Sea Depths Topographic View',
    subtitle: 'Color-graded seafloor trenches (unoccluded)',
    group: 'scenic',
  },
  {
    id: 'mariana',
    label: 'Mariana Abyss (Underside)',
    subtitle: 'Flipped sea depths · Challenger Deep',
    group: 'scenic',
  },
  {
    id: 'tongaKermadec',
    label: 'Tonga & Kermadec Trenches',
    subtitle: 'South Pacific −10.8 km hadal gradient',
    group: 'scenic',
  },
  {
    id: 'puertoRico',
    label: 'Puerto Rico & Atlantic Abyss',
    subtitle: 'Milwaukee Deep −8.4 km relief',
    group: 'scenic',
  },
  {
    id: 'midatlantic',
    label: 'Mid-Atlantic & Iceland Ridge',
    subtitle: 'Flipped oceanic rift spine',
    group: 'scenic',
  },
  {
    id: 'slopeTectonic',
    label: 'Tectonic Scarps & Slope Relief',
    subtitle: 'Gradient steepness · fault lines',
    group: 'scenic',
  },
  // Optics, Solar & Magnetic Presets
  {
    id: 'disk',
    label: 'Flat Disk 45° Overview',
    subtitle: 'Full planetary relief & sun',
    group: 'phenomena',
  },
  {
    id: 'depths',
    label: 'Ocean Depths (Flipped 45°)',
    subtitle: 'Bathymetric basins inverted',
    group: 'phenomena',
  },
  {
    id: 'magonly',
    label: 'Magnetic Field Only',
    subtitle: 'Dimmed Earth · N/S polarity loops',
    group: 'phenomena',
  },
  {
    id: 'magBigApple',
    label: 'The Big Apple (Plane of Inertia)',
    subtitle: 'Zoomed-out 30,000 km · Flat disk = Bloch inertia plane',
    group: 'phenomena',
  },
  {
    id: 'magFourPole',
    label: '4-Magnet 90° Dielectric Funnel',
    subtitle: 'Antarctic funnels · Equator null · Pole torus axis',
    group: 'phenomena',
  },
  {
    id: 'auroraArctic',
    label: 'Northern Lights · Arctic Oval',
    subtitle: '62°N–74°N auroral curtains synced with N/S dots',
    group: 'phenomena',
  },
  {
    id: 'cernLhc',
    label: 'CERN Large Hadron Collider',
    subtitle: 'Geneva · 1 ring, 2 nested & 4×90° N-pole center',
    group: 'phenomena',
  },
  {
    id: 'lidarXrayMaya',
    label: 'NASA LiDAR X-Ray · Petén/Caracol',
    subtitle: 'Canopy-stripped Maya pyramids & causeways',
    group: 'phenomena',
  },
  {
    id: 'lidarXrayAmazon',
    label: 'NASA LiDAR X-Ray · Upano Amazon',
    subtitle: 'Bare-earth scan of 2,500-yr garden cities',
    group: 'phenomena',
  },
  {
    id: 'sight',
    label: 'Eye of Sight (Everest)',
    subtitle: 'Line-of-sight horizon sweep',
    group: 'phenomena',
  },
  {
    id: 'infra',
    label: 'Infrared Altitude Bands',
    subtitle: 'Relative elevation contours',
    group: 'phenomena',
  },
  {
    id: 'union',
    label: 'Union Glacier TFE Dec 14',
    subtitle: 'Anniversary 24h Sun · 360° vs Flat Disk',
    group: 'phenomena',
  },
  {
    id: 'unioneye',
    label: 'Union Glacier Sky (Eye View)',
    subtitle: 'Camp perspective · South-to-North 24h Sun',
    group: 'phenomena',
  },
  {
    id: 'cupp',
    label: 'Coffee-Cup & 2nd Sun Cusp',
    subtitle: 'Corner caustic + 3D 2nd sun cusp',
    group: 'phenomena',
  },
  {
    id: 'kobayashiOuter',
    label: 'Kobayashi Outer 32 Lands',
    subtitle: 'Outer ice plain, 2nd Sun cold hotspot & ring fields',
    group: 'phenomena',
  },
  {
    id: 'newMoonWindow',
    label: 'New Moon Invisible Window',
    subtitle: 'Why Moon vanishes ~3d near Sun glare',
    group: 'phenomena',
  },
  // Featured 100% Eclipse Presets
  {
    id: 'eclipse-2024',
    label: '2024 Total Solar Eclipse',
    subtitle: 'Apr 8 2024 · 100% totality Durango',
    group: 'eclipse',
  },
  {
    id: 'eclipse-2026-solar',
    label: '2026 Europe/Iceland Solar Eclipse',
    subtitle: 'Aug 12 2026 · 100% totality path',
    group: 'eclipse',
  },
  {
    id: 'eclipse-2027-luxor',
    label: '2027 Luxor Great Solar Eclipse',
    subtitle: 'Aug 2 2027 · 6m23s totality Egypt',
    group: 'eclipse',
  },
  {
    id: 'eclipse-2026-lunar',
    label: '2026 Total Lunar Eclipse',
    subtitle: 'Mar 3 2026 · 100% Blood Moon Pacific',
    group: 'eclipse',
  },
  {
    id: 'eclipse-2019-vienna-blood-moon',
    label: '2019 Super Blood Wolf Moon (Vienna)',
    subtitle: 'Jan 21 2019 · 04:43 UTC · Copper totality & lunar craters',
    group: 'eclipse',
  },
  {
    id: 'eclipse-2021-vienna-solar-ir',
    label: '2021 Vienna IR Solar Eclipse ("Devil\'s Horns")',
    subtitle: 'Jun 10 2021 · 10:34 UTC · Top notch + IR New Moon test',
    group: 'eclipse',
  },
  {
    id: 'eclipse-2018-vienna-blood-moon',
    label: '2018 Longest Blood Moon (Vienna)',
    subtitle: 'Jul 27 2018 · 20:02 UTC · 10 km polar pinch alignment',
    group: 'eclipse',
  },
  // Antarctica Topography & Globe Views
  {
    id: 'antarcticaGlobe',
    label: 'Antarctica on the Globe',
    subtitle: 'South Pole & white–pink relief from space',
    group: 'antarctica',
  },
  {
    id: 'transantarcticGlobe',
    label: 'Transantarctic Ridge (Globe)',
    subtitle: 'Vinson Massif & Union Glacier spine',
    group: 'antarctica',
  },
  {
    id: 'domePlateauGlobe',
    label: 'Ice Domes A, C & Vostok (Globe)',
    subtitle: 'East Antarctic Plateau stations on globe',
    group: 'antarctica',
  },
  {
    id: 'rossMcMurdoGlobe',
    label: 'Ross Ice Shelf & Erebus (Globe)',
    subtitle: 'McMurdo Sound & Ross Sea basin on globe',
    group: 'antarctica',
  },
  {
    id: 'queenMaudGlobe',
    label: 'Queen Maud & Troll (Globe)',
    subtitle: 'Dome Fuji & coastal ice escarpments',
    group: 'antarctica',
  },
  {
    id: 'antarcticaFunnels',
    label: '4×90° Antarctic Station Funnels',
    subtitle: '4 Domes -> Equator null -> Pole torus depths',
    group: 'antarctica',
  },
];
