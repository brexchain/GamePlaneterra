import { DisasterEvent } from '../types/earth';

/**
 * Pacific Ring of Fire circum-Pacific tectonic boundary polyline [lon, lat]
 * Trace runs clockwise around the Pacific Rim: New Zealand -> Tonga/Kermadec ->
 * Fiji/Vanuatu -> PNG -> Indonesia (Java/Sumatra) -> Philippines -> Japan ->
 * Kuril/Kamchatka -> Aleutians -> Alaska -> Cascadia -> Mexico/Central America ->
 * Andes (Peru-Chile) -> Tierra del Fuego / South Sandwich arc.
 */
export const PACIFIC_RING_OF_FIRE_PATH: Array<[number, number]> = [
  [167.0, -45.5],
  [175.8, -38.8], // Taupo / North Island NZ
  [-177.5, -30.5], // Kermadec
  [-174.8, -20.5], // Tonga
  [-172.0, -14.8], // Samoa corner
  [177.5, -16.8], // Fiji
  [167.8, -15.5], // Vanuatu
  [160.2, -9.6], // Solomon Islands
  [151.5, -5.2], // New Britain / Rabaul
  [141.0, -3.5], // PNG
  [131.5, -5.0], // Banda Sea
  [127.5, 1.5], // Halmahera
  [120.5, -8.5], // Flores / Komodo
  [112.9, -7.9], // East Java / Semeru
  [105.4, -6.1], // Sunda Strait / Krakatoa
  [99.0, 2.0], // Sumatra
  [124.0, 7.5], // Mindanao
  [121.0, 14.2], // Luzon / Taal & Pinatubo
  [122.0, 24.5], // Taiwan / Ryukyu
  [130.6, 31.6], // Kyushu / Sakurajima
  [138.7, 35.4], // Honshu / Mt. Fuji
  [142.0, 41.0], // Hokkaido
  [151.0, 46.5], // Kuril Trench
  [160.5, 56.0], // Kamchatka / Klyuchevskoy
  [173.0, 52.5], // Western Aleutians
  [-172.0, 52.0], // Central Aleutians
  [-155.0, 58.2], // Alaska Peninsula / Katmai
  [-149.0, 60.8], // Anchorage / Cook Inlet
  [-136.0, 56.5], // SE Alaska
  [-123.5, 48.0], // Cascadia
  [-122.2, 46.2], // Mount St. Helens / Rainier
  [-121.5, 40.5], // Lassen / Shasta
  [-115.5, 32.0], // Baja / Gulf of California
  [-103.6, 19.5], // Colima / Trans-Mexican Belt
  [-98.6, 19.0], // Popocatepetl
  [-90.9, 14.5], // Guatemala / Fuego
  [-85.3, 11.5], // Nicaragua / Costa Rica
  [-78.4, -0.7], // Ecuador / Cotopaxi
  [-71.5, -16.4], // Southern Peru
  [-68.0, -23.5], // Atacama / Chile
  [-72.0, -39.4], // Villarrica / Southern Andes
  [-74.0, -52.5], // Patagonian Andes
];

/**
 * Helper to determine if a lat/lon coordinate falls within the Pacific Ring of Fire belt.
 */
export function isNearRingOfFire(lat: number, lon: number): boolean {
  for (let i = 0; i < PACIFIC_RING_OF_FIRE_PATH.length - 1; i++) {
    const [lonA, latA] = PACIFIC_RING_OF_FIRE_PATH[i];
    const [lonB, latB] = PACIFIC_RING_OF_FIRE_PATH[i + 1];
    // Handle antimeridian shortest delta
    const dLonAB = ((((lonB - lonA) % 360) + 540) % 360) - 180;
    const dLonAP = ((((lon - lonA) % 360) + 540) % 360) - 180;
    const dLatAB = latB - latA;
    const dLatAP = lat - latA;
    const len2 = dLonAB * dLonAB + dLatAB * dLatAB;
    const t = len2 > 1e-6 ? Math.max(0, Math.min(1, (dLonAP * dLonAB + dLatAP * dLatAB) / len2)) : 0;
    const closestLon = dLonAB * t;
    const closestLat = dLatAB * t;
    const distDeg = Math.hypot(dLonAP - closestLon, dLatAP - closestLat);
    if (distDeg <= 9.5) return true;
  }
  return false;
}

interface RawVolcano {
  id: string;
  name: string;
  country: string;
  lat: number;
  lon: number;
  elevationM: number;
  lastEruption: string;
  ringOfFire: boolean;
  type: string;
}

const VOLCANO_CATALOG: RawVolcano[] = [
  { id: 'vol-fuji', name: 'Mount Fuji', country: 'Japan · Honshu Arc', lat: 35.3606, lon: 138.7274, elevationM: 3776, lastEruption: '1707 CE', ringOfFire: true, type: 'Stratovolcano' },
  { id: 'vol-sakurajima', name: 'Sakurajima', country: 'Japan · Kyushu', lat: 31.585, lon: 130.657, elevationM: 1117, lastEruption: 'Active (Ongoing)', ringOfFire: true, type: 'Active Caldera Cone' },
  { id: 'vol-klyuchevskoy', name: 'Klyuchevskaya Sopka', country: 'Russia · Kamchatka', lat: 56.056, lon: 160.642, elevationM: 4754, lastEruption: '2024 CE', ringOfFire: true, type: 'Stratovolcano' },
  { id: 'vol-katmai', name: 'Mount Katmai / Novarupta', country: 'USA · Alaska', lat: 58.279, lon: -154.953, elevationM: 2047, lastEruption: '1912 CE', ringOfFire: true, type: 'Caldera' },
  { id: 'vol-st-helens', name: 'Mount St. Helens', country: 'USA · Cascades', lat: 46.1914, lon: -122.1956, elevationM: 2549, lastEruption: '2008 CE', ringOfFire: true, type: 'Stratovolcano' },
  { id: 'vol-rainier', name: 'Mount Rainier', country: 'USA · Cascades', lat: 46.8523, lon: -121.7603, elevationM: 4392, lastEruption: '1894 CE', ringOfFire: true, type: 'Stratovolcano' },
  { id: 'vol-popo', name: 'Popocatépetl', country: 'Mexico · Trans-Mexican Belt', lat: 19.0225, lon: -98.6278, elevationM: 5426, lastEruption: 'Active (Ongoing)', ringOfFire: true, type: 'Stratovolcano' },
  { id: 'vol-fuego', name: 'Volcán de Fuego', country: 'Guatemala · Central America', lat: 14.4747, lon: -90.8806, elevationM: 3763, lastEruption: 'Active (Ongoing)', ringOfFire: true, type: 'Stratovolcano' },
  { id: 'vol-cotopaxi', name: 'Cotopaxi', country: 'Ecuador · Northern Andes', lat: -0.6838, lon: -78.4372, elevationM: 5897, lastEruption: '2023 CE', ringOfFire: true, type: 'Stratovolcano' },
  { id: 'vol-villarrica', name: 'Villarrica', country: 'Chile · Southern Andes', lat: -39.4209, lon: -71.9392, elevationM: 2847, lastEruption: '2024 CE', ringOfFire: true, type: 'Stratovolcano' },
  { id: 'vol-whakaari', name: 'Whakaari / White Island', country: 'New Zealand · Taupo Zone', lat: -37.521, lon: 177.183, elevationM: 321, lastEruption: '2024 CE', ringOfFire: true, type: 'Submarine/Island Vent' },
  { id: 'vol-taupo', name: 'Taupō / Ruapehu', country: 'New Zealand · North Island', lat: -39.2817, lon: 175.5685, elevationM: 2797, lastEruption: '2007 CE', ringOfFire: true, type: 'Complex Volcano' },
  { id: 'vol-tonga', name: 'Hunga Tonga–Hunga Haʻapai', country: 'Tonga · Kermadec-Tonga Arc', lat: -20.545, lon: -175.393, elevationM: 114, lastEruption: '2022 CE (VEI 5–6)', ringOfFire: true, type: 'Submarine Caldera' },
  { id: 'vol-yasur', name: 'Mount Yasur', country: 'Vanuatu · Tanna', lat: -19.532, lon: 169.447, elevationM: 361, lastEruption: 'Active (Ongoing)', ringOfFire: true, type: 'Strombolian Cone' },
  { id: 'vol-merapi', name: 'Mount Merapi', country: 'Indonesia · Java', lat: -7.5407, lon: 110.4457, elevationM: 2910, lastEruption: '2024 CE', ringOfFire: true, type: 'Stratovolcano' },
  { id: 'vol-krakatoa', name: 'Anak Krakatoa', country: 'Indonesia · Sunda Strait', lat: -6.102, lon: 105.423, elevationM: 155, lastEruption: '2023 CE', ringOfFire: true, type: 'Island Caldera' },
  { id: 'vol-tambora', name: 'Mount Tambora', country: 'Indonesia · Sumbawa', lat: -8.247, lon: 117.991, elevationM: 2850, lastEruption: '1967 / 1815 VEI 7', ringOfFire: true, type: 'Caldera' },
  { id: 'vol-taal', name: 'Taal Volcano', country: 'Philippines · Luzon', lat: 14.002, lon: 120.993, elevationM: 311, lastEruption: '2022 CE', ringOfFire: true, type: 'Complex Caldera' },
  { id: 'vol-pinatubo', name: 'Mount Pinatubo', country: 'Philippines · Luzon', lat: 15.1429, lon: 120.3496, elevationM: 1486, lastEruption: '1993 CE', ringOfFire: true, type: 'Stratovolcano' },
  { id: 'vol-kilauea', name: 'Kīlauea', country: 'USA · Hawaii Hotspot', lat: 19.4069, lon: -155.2834, elevationM: 1247, lastEruption: '2024 CE', ringOfFire: false, type: 'Shield Volcano' },
  { id: 'vol-etna', name: 'Mount Etna', country: 'Italy · Sicily', lat: 37.751, lon: 14.9934, elevationM: 3357, lastEruption: 'Active (Ongoing)', ringOfFire: false, type: 'Stratovolcano' },
  { id: 'vol-vesuvius', name: 'Mount Vesuvius', country: 'Italy · Campania', lat: 40.8224, lon: 14.4289, elevationM: 1281, lastEruption: '1944 CE', ringOfFire: false, type: 'Somma-Stratovolcano' },
  { id: 'vol-eyjafjalla', name: 'Eyjafjallajökull / Grindavík', country: 'Iceland · Mid-Atlantic Ridge', lat: 63.633, lon: -19.622, elevationM: 1651, lastEruption: '2010 / 2024 Rift', ringOfFire: false, type: 'Subglacial Stratovolcano' },
  { id: 'vol-erebus', name: 'Mount Erebus', country: 'Antarctica · Ross Island', lat: -77.5297, lon: 167.1533, elevationM: 3794, lastEruption: 'Active Lava Lake', ringOfFire: false, type: 'Stratovolcano' },
];

export const ACTIVE_VOLCANOES: DisasterEvent[] = VOLCANO_CATALOG.map((v) => ({
  id: v.id,
  kind: 'volcano',
  title: v.name,
  place: v.country,
  lat: v.lat,
  lon: v.lon,
  timeMs: null,
  dateLabel: `Last: ${v.lastEruption}`,
  magnitude: null,
  depthKm: null,
  elevationM: v.elevationM,
  tsunami: false,
  ringOfFire: v.ringOfFire,
  statusText: `${v.type} · ${v.elevationM.toLocaleString('en-US')} m · ${v.lastEruption}`,
}));
