import { DISK_RAD } from '../engine/astronomy';

export const KOBAYASHI_INNER_ICE_R = 1004;
export const KOBAYASHI_N1_RING_R = 1480;
export const KOBAYASHI_N2_RING_R = 1880;
export const KOBAYASHI_OUTER_RING_R = 2320;
export const KOBAYASHI_OUTER_HOTSPOT_R = 1490;

export const KOBAYASHI_MAP_REFERENCE = {
  title: '“Was This World Map Made Ten Centuries Ago?” (The Kobayashi Map)',
  shortTitle: 'Kobayashi Map · Jan 1907',
  year: 1907,
  publicationDate: 'January 1907',
  newspapers:
    'The Pacific Commercial Advertiser (Jan 9, 1907) & The Hawaiian Gazette (Jan 11, 1907), Honolulu',
  attributedTo: 'Dr. Kobayashi',
  summary:
    '1907 Honolulu newspaper world chart centering the North Pole inside the known continents and surrounding Antarctica with two staggered outer rings of 32 terra-incognita islands.',
} as const;

export type KobayashiBiome =
  | 'emerald'
  | 'ochre'
  | 'volcanic'
  | 'alpine'
  | 'tundra'
  | 'glacier';

export interface KobayashiLandDef {
  id: number;
  name: string;
  belt: 1 | 2;
  radiusU: number;
  radiusKm: number;
  azDeg: number;
  lonDeg: number;
  pseudoLatDeg: number;
  wx: number;
  wz: number;
  majorRx: number;
  majorRz: number;
  rotDeg: number;
  peakHeight: number;
  elevationM: number;
  seed: number;
  biome: KobayashiBiome;
  biomeLabel: string;
  accentHex: string;
  summary: string;
}

const BIOME_META: Record<
  KobayashiBiome,
  { label: string; accentHex: string; summaries: string[] }
> = {
  emerald: {
    label: 'Boreal Emerald Fjord',
    accentHex: '#34d399',
    summaries: [
      'Warm-current coastal lowlands framed by evergreen terraces and deep-cut glacial harbors.',
      'Sheltered mossy valleys heated by sub-ice geothermal vents beneath high basalt cliffs.',
    ],
  },
  ochre: {
    label: 'Ochre Mesa Highland',
    accentHex: '#fbbf24',
    summaries: [
      'Iron-rich amber tablelands rising in broad stepped plateaus above frost-rimmed bays.',
      'Dry copper-ochre badlands catching grazing outer-sky light along terraced escarpments.',
    ],
  },
  volcanic: {
    label: 'Volcanic Basalt Caldera',
    accentHex: '#fb7185',
    summaries: [
      'Jagged dark-basalt ridges and mineral-stained craters surrounded by steaming ice leads.',
      'Twin ash-cone massifs piercing bright cyan shelf ice along the outer tectonic belt.',
    ],
  },
  alpine: {
    label: 'Alpine Crown Massif',
    accentHex: '#e2e8f0',
    summaries: [
      'Steep glaciated knife-edge peaks above slate foothills and luminous turquoise coastal shelves.',
      'Towering snow-crowned spine dividing dark pack-ice channels on the outer sea.',
    ],
  },
  tundra: {
    label: 'Lichen Tundra Ridge',
    accentHex: '#a78bfa',
    summaries: [
      'Bronze-olive tundra domes criss-crossed by frost-heave ridges and cold-water inlets.',
      'Wind-scoured heath plateau perched between outer caustic illumination zones.',
    ],
  },
  glacier: {
    label: 'Sapphire Ice Plateau',
    accentHex: '#38bdf8',
    summaries: [
      'Blue-white firn dome anchored over sunken continental bedrock inside the outer ring.',
      'Stepped crystalline shelf reflecting the 2nd Sun cold hotspot across quiet pressure leads.',
    ],
  },
};

const BIOME_ROTATION: KobayashiBiome[] = [
  'emerald',
  'ochre',
  'alpine',
  'volcanic',
  'tundra',
  'glacier',
];

const BELT1_NAMES = [
  'Kriosphera',
  'Nivara',
  'Glaciem Terra',
  'Aurelia Ice',
  'Thalassia Frost',
  'Boreas Shelf',
  'Solaria Cold',
  'Vespera Rim',
  'Caelum Icecap',
  'Noctis Plateau',
  'Hyperborea South',
  'Erebus Reach',
  'Okeanos Frost',
  'Selene Terrace',
];

const BELT2_NAMES = [
  'N1 Outer Arc',
  'Kobayashi Terra',
  'Krystallos',
  'Aetherium Shelf',
  'Frostheim',
  'Ultima Rimland',
  'Nephroid Shoal',
  'Chione Ridge',
  'Sidera Massif',
  'Zephyria Ice',
  'Polaris Mirror',
  'Orbis Exterior',
  'Gelida Crown',
  'Caustica Rise',
  'Alba Frontier',
  'Antichthon Frost',
  'Niveus Gate',
  'Omega Wallland',
];

function buildLandEntry(
  id: number,
  name: string,
  belt: 1 | 2,
  radiusU: number,
  azDeg: number,
  majorRx: number,
  majorRz: number,
  rotDeg: number,
  peakHeight: number,
  seed: number,
  biomeIndex: number
): KobayashiLandDef {
  const rad = (azDeg * Math.PI) / 180;
  const wx = Math.sin(rad) * radiusU;
  const wz = Math.cos(rad) * radiusU;
  const lonNorm = (((azDeg % 360) + 540) % 360) - 180;
  const pseudoLatDeg = 90 - (radiusU / DISK_RAD) * 180;
  const radiusKm = Math.round(radiusU * ((Math.PI * 6371.008) / DISK_RAD));
  const biome = BIOME_ROTATION[biomeIndex % BIOME_ROTATION.length];
  const meta = BIOME_META[biome];
  const elevationM = Math.round(1800 + peakHeight * 72);

  return {
    id,
    name,
    belt,
    radiusU,
    radiusKm,
    azDeg,
    lonDeg: Math.round(lonNorm * 10) / 10,
    pseudoLatDeg: Math.round(pseudoLatDeg * 10) / 10,
    wx,
    wz,
    majorRx,
    majorRz,
    rotDeg,
    peakHeight,
    elevationM,
    seed,
    biome,
    biomeLabel: meta.label,
    accentHex: meta.accentHex,
    summary: meta.summaries[id % meta.summaries.length],
  };
}

// Deterministic 32 outer continents from the January 1907 Kobayashi Map arranged in two staggered belts beyond Antarctica (r = 1004..2320)
export const KOBAYASHI_OUTER_LANDS: ReadonlyArray<KobayashiLandDef> = [
  ...BELT1_NAMES.map((name, i) => {
    const t = i / BELT1_NAMES.length;
    const wobbleR = Math.sin(i * 2.17) * 56 + Math.cos(i * 1.43) * 28;
    const radiusU = 1365 + wobbleR;
    const azDeg = (t * 360 + Math.sin(i * 1.9) * 4.5 + 360) % 360;
    return buildLandEntry(
      i + 1,
      name,
      1,
      radiusU,
      azDeg,
      188 + ((i * 37) % 62),
      118 + ((i * 23) % 44),
      t * 360 + 82 + Math.sin(i * 2.4) * 20,
      40 + (i % 5) * 5.6,
      101 + i * 37.3,
      i
    );
  }),
  ...BELT2_NAMES.map((name, i) => {
    const t = (i + 0.5) / BELT2_NAMES.length;
    const wobbleR = Math.cos(i * 1.93) * 60 + Math.sin(i * 2.71) * 28;
    const radiusU = 1945 + wobbleR;
    const azDeg = (t * 360 + Math.cos(i * 2.1) * 4.0 + 360) % 360;
    return buildLandEntry(
      15 + i,
      name,
      2,
      radiusU,
      azDeg,
      224 + ((i * 41) % 72),
      134 + ((i * 29) % 48),
      t * 360 + 90 + Math.cos(i * 1.7) * 22,
      46 + (i % 6) * 5.8,
      703 + i * 53.7,
      i + 2
    );
  }),
];
