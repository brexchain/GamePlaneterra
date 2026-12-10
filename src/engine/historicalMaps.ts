import * as THREE from 'three';
import { HistoricalMapId } from '../types/earth';
import { RAD_DEG } from './astronomy';

export interface HistoricalLandmark {
  id: string;
  name: string;
  lat: number;
  lon: number;
  note: string;
}

export interface HistoricalMapMeta {
  id: HistoricalMapId;
  title: string;
  shortLabel: string;
  year: string;
  cartographer: string;
  projectionFamily: string;
  projectionNote: string;
  scaleDistortion: string;
  cartographyBreakthrough: string;
  accuracySummary: string;
  cartographyFacts: string[];
  landmarks: HistoricalLandmark[];
}

export interface CartographyKnowledgeTopic {
  id: string;
  title: string;
  formulaOrRule: string;
  summary: string;
  keyTakeaway: string;
}

export const CARTOGRAPHY_KNOWLEDGE: CartographyKnowledgeTopic[] = [
  {
    id: 'azimuthal-equidistant',
    title: 'Azimuthal Equidistant Projection',
    formulaOrRule: 'r(φ) = R · (90° − φ) · π / 180 · Circumference expands as 2πr vs. globe 2πR cos(φ)',
    summary:
      'Used on UN emblems and Gleason (1892). Every straight radial ray from the North Pole gives exact true distance and true compass azimuth from the pole.',
    keyTakeaway:
      'North-to-south meridian lengths stay 100% distortion-free, while east-west parallels stretch progressively south of the Equator by θ / cos(φ).',
  },
  {
    id: 'mercator-loxodrome',
    title: 'Mercator Conformal Loxodromes (1569)',
    formulaOrRule: 'y(φ) = R · ln(tan(π/4 + φ/2)) · Scale increases by sec(φ) north & south',
    summary:
      'Gerardus Mercator spaced latitudes progressively further apart toward the poles so vertical and horizontal scale match locally at every point (conformality).',
    keyTakeaway:
      'Any straight ruler line drawn across a Mercator chart is a constant-bearing compass course (loxodrome / rhumb line), revolutionizing ocean navigation while inflating Greenland and polar landmasses.',
  },
  {
    id: 'portolan-roses',
    title: 'Portolan Wind Roses & Dead Reckoning',
    formulaOrRule: '32-point Marteloio wind web · Tramontana (N), Greco (NE), Levante (E), Scirocco (SE)',
    summary:
      'Mediterranean and Ottoman admirals (Piri Reis 1513) laid intersecting 16- and 32-ray compass webs over coastline profiles so mariners could transfer bearings using parallel rulers.',
    keyTakeaway:
      'Because Portolan charts lacked spherical convergence corrections, Mediterranean coastlines tilted ~9° counter-clockwise — matching magnetic declination of the era!',
  },
  {
    id: 'tissot-indicatrix',
    title: 'Tissot’s Indicatrix & Map Projection Trade-offs',
    formulaOrRule: 'Carl Gauss Theorema Egregium: K_sphere ≠ 0 cannot flatten without stretching or shearing',
    summary:
      'No 2D chart can simultaneously preserve Area (equal-area), Shape/Angles (conformal), and Distance (equidistant) globally.',
    keyTakeaway:
      'Toggle Earth plane view and Globus view directly in this observatory to compare Tissot circle stretching across latitudes in real time.',
  },
  {
    id: 'eratosthenes-ptolemy',
    title: 'Ancient Circumference & Prime Meridians',
    formulaOrRule: 'Eratosthenes (c. 240 BC): ~39,690 km · Ptolemy (c. 150 AD): underestimated by ~28%',
    summary:
      'Eratosthenes measured solstice shadow angles between Alexandria and Syene (Aswan); Ptolemy adopted Posidonius’s smaller Earth circumference and anchored 0° longitude at the Canary Islands (Fortunate Isles).',
    keyTakeaway:
      'Ptolemy’s overestimated Eurasian span of 180° combined with a smaller Earth convinced Columbus Asia lay just west across the Atlantic.',
  },
];

export const HISTORICAL_MAPS: HistoricalMapMeta[] = [
  {
    id: 'gleason1892',
    title: "Gleason's New Standard Map of the World",
    shortLabel: 'Gleason (1892)',
    year: '1892',
    cartographer: 'Alexander Gleason (Buffalo, NY)',
    projectionFamily: 'Azimuthal Equidistant (North Pole)',
    projectionNote: 'Azimuthal Equidistant · North Pole Center · 24-Hour Time Dial',
    scaleDistortion: 'Zero radial distortion N–S; longitudinal E–W magnification south of Equator (2× at 60°S)',
    cartographyBreakthrough:
      'Combined Polar Azimuthal Equidistant geodesy with an outer 24-hour astronomical longitude timepiece dial.',
    accuracySummary:
      'North-centered equidistant meridian projection matching the Earth disk 1:1. Notice crisp northern-hemisphere coastlines vs. stretched southern oceanic longitudes along the Antarctic rim.',
    cartographyFacts: [
      'Patented May 1892 (US Patent No. 497,917 as a time-chart device).',
      'Preserves great-circle distances & bearings along every meridian from the North Pole.',
      'Outer Roman numeral ring maps each 15° meridian directly to 1 hour of Earth solar time.',
    ],
    landmarks: [
      {
        id: 'gl-np',
        name: 'North Pole Axial Dial',
        lat: 89.2,
        lon: 0,
        note: 'Center of Gleason’s 24-hour UTC time & meridian dial.',
      },
      {
        id: 'gl-london',
        name: 'Prime Meridian (0h UTC)',
        lat: 51.48,
        lon: 0,
        note: 'Greenwich hour ray directly dividing East and West.',
      },
      {
        id: 'gl-sydney',
        name: 'Sydney & Southern Rim',
        lat: -33.87,
        lon: 151.21,
        note: 'Inspect East–West azimuthal scale expansion south of the Equator.',
      },
      {
        id: 'gl-patagonia',
        name: 'Cape Horn & Strait',
        lat: -55.98,
        lon: -67.27,
        note: 'Check South America curvature against ETOP01 shoreline.',
      },
    ],
  },
  {
    id: 'mercator1569',
    title: 'Mercator Nova et Aucta Orbis Terrae',
    shortLabel: 'Mercator (1569)',
    year: '1569',
    cartographer: 'Gerardus Mercator (Duisburg)',
    projectionFamily: 'Conformal Cylindrical (Loxodrome)',
    projectionNote: '18-Sheet Rhumb-Line Sailing Planisphere · Inset Polar Disk · sec(φ) Scale',
    scaleDistortion: 'Conformal everywhere (0° angle error); area magnifies by sec²(φ) at high latitudes',
    cartographyBreakthrough:
      'Solved spherical loxodromes mathematically so constant compass bearings project as straight navigational lines.',
    accuracySummary:
      'Overlayed onto the North-polar disk so you can directly contrast Mercator’s rhumb-line meridian web, Cape Verde prime meridian, and Arctic inset of Rupes Nigra against true topography.',
    cartographyFacts: [
      'Mercator included a separate polar azimuthal inset precisely because his cylindrical y = ln(tan(π/4 + φ/2)) tends to infinity at 90°.',
      'Used the magnetic North Pole rock Rupes Nigra (Black Rock) and four indrawing Arctic whirlpool straits.',
      'Introduced the term "Atlas" via his posthumous 1595 collection.',
    ],
    landmarks: [
      {
        id: 'me-rupes',
        name: 'Rupes Nigra & Polar Inset',
        lat: 88.5,
        lon: 0,
        note: 'Mercator’s legendary magnetic black rock and four polar whirlpool channels.',
      },
      {
        id: 'me-cverde',
        name: 'Cape Verde Magnetic Meridian',
        lat: 16.0,
        lon: -24.0,
        note: 'Mercator anchored his zero-declination prime meridian near Corvo / Cape Verde.',
      },
      {
        id: 'me-lisbon',
        name: 'Lisbon & Atlantic Rhumbs',
        lat: 38.72,
        lon: -9.14,
        note: 'Key origin port for diagonal loxodrome compass rays across the Atlantic.',
      },
      {
        id: 'me-magellan',
        name: 'Strait of Magellan',
        lat: -53.5,
        lon: -70.9,
        note: 'Drawn north of an expansive continent-sized Terra Australis border.',
      },
    ],
  },
  {
    id: 'piriReis1513',
    title: 'Piri Reis Portolan World Chart',
    shortLabel: 'Piri Reis (1513)',
    year: '1513',
    cartographer: 'Hacı Ahmed Muhiddin Piri (Ottoman Navy, Gallipoli)',
    projectionFamily: 'Portolan Azimuthal Wind-Rose Network',
    projectionNote: 'Gazelle Parchment · 32-Wind Roses · Compass Rhumb Web · Atlantic & South America',
    scaleDistortion: 'Piecewise distance-scaled between 5 overlapping compass roses; magnetic declination tilt',
    cartographyBreakthrough:
      'Synthesized ~20 source charts—including lost Arab maps, Portuguese portolans, and a captured 1498 Columbus chart.',
    accuracySummary:
      'Displays authentic Ottoman Portolan wind-rose rhumb geometry, Iberian & West African ports, Caribbean Antilia islands, Andean rivers, and the debated southern coastline linking Patagonia toward Queen Maud Land.',
    cartographyFacts: [
      'Drawn in ink and watercolor on gazelle skin in 1513 at Gallipoli and presented to Sultan Selim I in 1517.',
      'Contains 29 surviving inscriptions explaining Columbus’s voyages and Portuguese spices routes.',
      'The surviving western fragment accurately plots the Canary Islands, Senegal coast, Amazon, and Río de la Plata.',
    ],
    landmarks: [
      {
        id: 'pr-gallipoli',
        name: 'Gallipoli Naval Studio',
        lat: 40.41,
        lon: 26.67,
        note: 'Where Admiral Piri Reis drafted the 1513 world parchment.',
      },
      {
        id: 'pr-antilia',
        name: 'Antilia & Española (Cuba/Haiti)',
        lat: 19.0,
        lon: -71.0,
        note: 'Mapped directly from Christopher Columbus’s captured third-voyage chart.',
      },
      {
        id: 'pr-amazon',
        name: 'Amazon & Guiana Littoral',
        lat: 0.2,
        lon: -50.0,
        note: 'Remarkably detailed South American river deltas drawn 20 years after Columbus.',
      },
      {
        id: 'pr-queenmaud',
        name: 'Queen Maud Coast Continuation',
        lat: -70.2,
        lon: 4.5,
        note: 'Controversial southern coast matching subglacial Queen Maud Land fjord contours.',
      },
    ],
  },
  {
    id: 'fraMauro1459',
    title: 'Fra Mauro Venetian Mappa Mundi',
    shortLabel: 'Fra Mauro (1459)',
    year: '1459',
    cartographer: 'Fra Mauro & Andrea Bianco (Murano, Venice)',
    projectionFamily: 'Circular Mappa Mundi (South-Up Tradition)',
    projectionNote: 'Lapis Lazuli & Gold Spandrel Frame · Afro-Eurasia Planisphere · Indian Ocean Passage',
    scaleDistortion: 'Topological itinerary map; coastline ratios prioritized by maritime & caravan travel days',
    cartographyBreakthrough:
      'Broke Ptolemy’s dogma by proving the Indian Ocean was open south of Africa—anticipating Vasco da Gama by 39 years.',
    accuracySummary:
      'Styled in the Venetian ultramarine & gold-leaf Mappa Mundi palette, annotating Marco Polo’s Cathay cities, Zaytun, Ethiopia’s Lake Tana sources, and an open southern sea route around the Cape.',
    cartographyFacts: [
      'Commissioned by King Afonso V of Portugal and finished at San Michele di Murano monastery near Venice.',
      'Oriented with South at top in the classical Arabic/Venetian style; contains nearly 3,000 Venetian inscriptions.',
      'Depicts Chinese junks rounding "Capo di Diab" (Southern Africa) decades before European rounding.',
    ],
    landmarks: [
      {
        id: 'fm-venice',
        name: 'Murano Workshop (Venice)',
        lat: 45.46,
        lon: 12.35,
        note: 'San Michele Monastery where Fra Mauro compiled sailors’ firsthand logs.',
      },
      {
        id: 'fm-jerusalem',
        name: 'Mediterranean Hub · Jerusalem',
        lat: 31.78,
        lon: 35.21,
        note: 'Placed near geographic center rather than strict theological distortion.',
      },
      {
        id: 'fm-cape',
        name: 'Capo di Diab (Cape of Good Hope)',
        lat: -34.36,
        lon: 18.47,
        note: 'Annotated with sea voyages connecting Indian & Atlantic oceans.',
      },
      {
        id: 'fm-quanzhou',
        name: 'Zaytun (Quanzhou) & Cathay',
        lat: 24.91,
        lon: 118.59,
        note: 'Great Ming harbor richly chronicled from Venetian & Arab merchant accounts.',
      },
    ],
  },
  {
    id: 'alIdrisi1154',
    title: 'Al-Idrisi Tabula Rogeriana (70-Sheet Atlas)',
    shortLabel: 'Al-Idrisi (1154)',
    year: '1154',
    cartographer: 'Muhammad al-Idrisi (Palermo, Sicily)',
    projectionFamily: 'Seven-Clime Latitudinal Grid (Iqlim I–VII)',
    projectionNote: 'Engraved Silver Planisphere Tradition · Seven Climes · 10 Longitudinal Sections',
    scaleDistortion: 'Schematic 7×10 regional matrix across the inhabited Old World northern quarter',
    cartographyBreakthrough:
      'Combined Greco-Ptolemaic coordinates with 15 years of traveler interviews into 70 sectional maps engraved on a 2-meter silver disk.',
    accuracySummary:
      'Renders Al-Idrisi’s warm vellum, emerald highlands, and lapis-blue seas divided into the Seven Climatic Zones (Equatorial Iqlim I to Nordic Iqlim VII) plus the fabled Mountains of the Moon.',
    cartographyFacts: [
      'Original Nuzhat al-Mushtaq ("Book of Pleasant Journeys into Faraway Lands") was commissioned by Norman King Roger II.',
      'Mapped Africa, Europe, Central Asia, India, and China using 7 horizontal climatic bands × 10 vertical sectors.',
      'Clearly illustrated twin lakes fed by Jabal al-Qamar (Mountains of the Moon) at the headwaters of the Nile.',
    ],
    landmarks: [
      {
        id: 'id-palermo',
        name: 'Palermo Silver Court',
        lat: 38.12,
        lon: 13.36,
        note: 'Royal court of Roger II where Muslim and Latin scholars drafted the 70 sheets.',
      },
      {
        id: 'id-nile',
        name: 'Jabal al-Qamar (Mountains of the Moon)',
        lat: 0.35,
        lon: 29.87,
        note: 'Rwenzori lakes and snowy equatorial peaks feeding the White Nile.',
      },
      {
        id: 'id-baghdad',
        name: 'Baghdad & Khorasan Silk Road',
        lat: 33.31,
        lon: 44.36,
        note: 'Crossroads of Astronomical Houses and Iqlim III–IV caravan routes.',
      },
      {
        id: 'id-iberia',
        name: 'Al-Andalus & Cordoba',
        lat: 37.88,
        lon: -4.78,
        note: 'Al-Idrisi’s ancestral Iberian homeland charted with dense river networks.',
      },
    ],
  },
  {
    id: 'ptolemy150',
    title: "Ptolemy's Geographia World Map (Ulm Woodcut)",
    shortLabel: 'Ptolemy (c.150 / 1482)',
    year: 'c. 150 AD',
    cartographer: 'Claudius Ptolemy · Johannes Schnitzer (Ulm, 1482)',
    projectionFamily: 'Ptolemaic Conic / Pseudoconic Graticule',
    projectionNote: '180° Old World Span · Canary Prime Meridian · Twelve Wind-God Border',
    scaleDistortion: 'Mediterranean longitude stretched ~30% too wide due to smaller Earth radius (500 stadia/deg)',
    cartographyBreakthrough:
      'Invented mathematical latitude–longitude coordinate gazetteers (~8,000 cities) and true conic projections still taught today.',
    accuracySummary:
      'Highlights classical place names (Thule, Taprobana, Sinus Magnus, Sarmatia) and the Canary Islands Prime Meridian alongside Ptolemy’s landlocked Indian Ocean Terra Incognita.',
    cartographyFacts: [
      'Set 0° longitude at the Canary Islands (Fortunatae Insulae) for over 1,400 years before Greenwich.',
      'Used curved meridians in his Second Projection so northern and southern parallels keep realistic proportional scale.',
      'Re-discovered in Byzantine Greek manuscripts around 1400 AD, sparking the Age of Exploration.',
    ],
    landmarks: [
      {
        id: 'pt-alexandria',
        name: 'Alexandria Library Observatory',
        lat: 31.2,
        lon: 29.92,
        note: 'City where Claudius Ptolemy compiled the 8 volumes of Geographia.',
      },
      {
        id: 'pt-canary',
        name: 'Fortunatae Insulae (0° Prime Meridian)',
        lat: 27.75,
        lon: -18.0,
        note: 'El Hierro / Canary Islands zero-longitude reference meridian.',
      },
      {
        id: 'pt-taprobana',
        name: 'Taprobana (Sri Lanka)',
        lat: 7.87,
        lon: 80.77,
        note: 'Famously drawn oversized (~10× area) due to spice-route sea reports.',
      },
      {
        id: 'pt-thule',
        name: 'Ultima Thule (63°N Border)',
        lat: 60.5,
        lon: -1.3,
        note: 'Shetland / Norwegian sea marking Ptolemy’s northernmost habitable limit.',
      },
    ],
  },
  {
    id: 'tartaria1587',
    title: 'Grand Tartaria & Hyperborea (1587)',
    shortLabel: 'Tartaria (1587)',
    year: '1587',
    cartographer: 'Urbano Monte / Gerardus Mercator',
    projectionFamily: 'Polar Azimuthal Planisphere',
    projectionNote: '60-Sheet Polar Planisphere · Eurasian Steppe & Arctic Sea Detail',
    scaleDistortion: 'North-polar centered azimuthal sheet spread with low northern steppe distortion',
    cartographyBreakthrough:
      'Vast 3-meter 60-sheet Renaissance compilation unifying Eurasian Khanates, Silk Road cities, and Arctic islands.',
    accuracySummary:
      '16th-century polar-centered cartography depicting Grand Tartaria spanning Siberia, Central Asia, Samarkand, Karakorum, Tibet, and four polar islands around Rupes Nigra.',
    cartographyFacts: [
      'Urbano Monte assembled 60 copperplate sheets in Milan into one 10-foot circular polar disk.',
      'Distinguishes Tartaria Magna, Tartaria Deserta, Samarkand, and Khanbaliq (Cambaluc).',
      'Matches this observatory’s Earth Plane projection almost directly across Eurasia.',
    ],
    landmarks: [
      {
        id: 'ta-magna',
        name: 'Tartaria Magna',
        lat: 57.5,
        lon: 92.0,
        note: 'Siberian & Central Asian heartland labeled Grand Tartaria.',
      },
      {
        id: 'ta-karakorum',
        name: 'Karakorum (Mongolia)',
        lat: 47.2,
        lon: 102.84,
        note: 'Historic Mongol & Tartar imperial capital on the Orkhon plateau.',
      },
      {
        id: 'ta-samarkand',
        name: 'Samarkand (Transoxiana)',
        lat: 39.65,
        lon: 66.96,
        note: 'Silk Road jewel in western Tartaria Independent.',
      },
      {
        id: 'ta-cathay',
        name: 'Cambaluc / Cathay',
        lat: 39.9,
        lon: 116.4,
        note: 'Northern China & Khanbaliq depicted southeast of the Great Wall.',
      },
      {
        id: 'ta-hyperborea',
        name: 'Rupes Nigra & Polar Isles',
        lat: 85.0,
        lon: 45.0,
        note: 'Four concentric Arctic islands & central magnetic black rock.',
      },
    ],
  },
  {
    id: 'antarctica1570',
    title: 'Pre-Ice Antarctica & Mountain Chains',
    shortLabel: 'Antarctica Mts',
    year: '1570 / 1737',
    cartographer: 'Ortelius · Buache · Piri Reis Synthesis',
    projectionFamily: 'Southern Polar Azimuthal Rim Synthesis',
    projectionNote: 'Terra Australis Nondum Cognita · Subglacial Range Alignment',
    scaleDistortion: 'High azimuthal stretch along −65° to −85° latitude belt reveals trans-continental ranges',
    cartographyBreakthrough:
      'Compares Philippe Buache’s 1737 ice-free two-island inland-sea hypothesis directly against modern BEDMAP radar.',
    accuracySummary:
      'Compares 16th–18th century Terra Australis mountain-range engravings against modern BEDMAP/ETOPO1 elevation across Queen Maud, Transantarctic, Vinson, Ellsworth & Gamburtsev peaks.',
    cartographyFacts: [
      'Philippe Buache’s 1737 Carte des Terres Australes placed a central sea separating two major Antarctic landmasses.',
      'Vinson Massif (4,892 m) & the 3,500 km Transantarctic spine tower straight through the continental ice cap.',
      'Flip the Earth Disk or inspect Bathymetry to examine deep subglacial troughs beneath West Antarctica.',
    ],
    landmarks: [
      {
        id: 'an-vinson',
        name: 'Vinson Massif & Ellsworth',
        lat: -78.52,
        lon: -85.62,
        note: 'Antarctica’s highest range (4,892 m) — inspect spine alignment.',
      },
      {
        id: 'an-gamburtsev',
        name: 'Gamburtsev Subglacial Mts',
        lat: -80.5,
        lon: 77.0,
        note: 'Alpine-scale range beneath Dome A (peaks > 2,700 m under ice).',
      },
      {
        id: 'an-queenmaud',
        name: 'Queen Maud & Mühlig-Hofmann',
        lat: -72.0,
        lon: 5.0,
        note: 'Dramatic coastal escarpments facing the Atlantic sector.',
      },
      {
        id: 'an-transantarctic',
        name: 'Transantarctic Spine',
        lat: -82.0,
        lon: 162.0,
        note: '3,500 km mountain barrier splitting East and West Antarctica.',
      },
      {
        id: 'an-erebus',
        name: 'Mt. Erebus & Ross Rift',
        lat: -77.53,
        lon: 167.15,
        note: 'Active Antarctic volcano (3,794 m) beside Ross Sea.',
      },
    ],
  },
];

interface MapPalette {
  oceanBase: [number, number, number];
  oceanCoast: [number, number, number];
  landLow: [number, number, number];
  landHigh: [number, number, number];
  coastInk: string;
  gridInk: string;
  tropicInk: string;
  labelInk: string;
  subLabelInk: string;
  accentInk: string;
}

const PALETTES: Record<HistoricalMapId, MapPalette> = {
  gleason1892: {
    oceanBase: [228, 223, 206],
    oceanCoast: [198, 214, 216],
    landLow: [238, 224, 185],
    landHigh: [194, 152, 108],
    coastInk: '#2f2922',
    gridInk: 'rgba(54, 46, 36, 0.34)',
    tropicInk: 'rgba(155, 52, 34, 0.56)',
    labelInk: '#1f1914',
    subLabelInk: '#4b3e30',
    accentInk: '#8b261d',
  },
  mercator1569: {
    oceanBase: [226, 218, 192],
    oceanCoast: [188, 202, 188],
    landLow: [236, 218, 172],
    landHigh: [178, 132, 82],
    coastInk: '#292018',
    gridInk: 'rgba(66, 48, 28, 0.34)',
    tropicInk: 'rgba(154, 42, 28, 0.62)',
    labelInk: '#24180e',
    subLabelInk: '#523821',
    accentInk: '#9a2a1c',
  },
  piriReis1513: {
    oceanBase: [216, 196, 158],
    oceanCoast: [186, 174, 140],
    landLow: [234, 210, 166],
    landHigh: [164, 108, 62],
    coastInk: '#362112',
    gridInk: 'rgba(104, 44, 24, 0.30)',
    tropicInk: 'rgba(158, 34, 24, 0.58)',
    labelInk: '#2a160a',
    subLabelInk: '#5a321a',
    accentInk: '#9e2218',
  },
  fraMauro1459: {
    oceanBase: [30, 58, 98],
    oceanCoast: [46, 84, 128],
    landLow: [226, 206, 164],
    landHigh: [164, 118, 68],
    coastInk: '#24190e',
    gridInk: 'rgba(218, 180, 96, 0.28)',
    tropicInk: 'rgba(232, 184, 64, 0.62)',
    labelInk: '#fef3c7',
    subLabelInk: '#fcd34d',
    accentInk: '#fbbf24',
  },
  alIdrisi1154: {
    oceanBase: [32, 76, 112],
    oceanCoast: [58, 114, 144],
    landLow: [232, 214, 174],
    landHigh: [168, 122, 70],
    coastInk: '#2c1e12',
    gridInk: 'rgba(220, 190, 120, 0.32)',
    tropicInk: 'rgba(234, 179, 8, 0.56)',
    labelInk: '#fef0c7',
    subLabelInk: '#e6ca86',
    accentInk: '#f59e0b',
  },
  ptolemy150: {
    oceanBase: [194, 182, 148],
    oceanCoast: [166, 164, 134],
    landLow: [228, 206, 164],
    landHigh: [168, 124, 78],
    coastInk: '#2a1f16',
    gridInk: 'rgba(72, 48, 28, 0.34)',
    tropicInk: 'rgba(138, 42, 26, 0.58)',
    labelInk: '#24170e',
    subLabelInk: '#543822',
    accentInk: '#7f1d1d',
  },
  tartaria1587: {
    oceanBase: [212, 198, 168],
    oceanCoast: [176, 178, 154],
    landLow: [232, 209, 162],
    landHigh: [172, 124, 72],
    coastInk: '#3b2818',
    gridInk: 'rgba(92, 54, 24, 0.30)',
    tropicInk: 'rgba(136, 44, 24, 0.52)',
    labelInk: '#2b190c',
    subLabelInk: '#5c3920',
    accentInk: '#7c2d12',
  },
  antarctica1570: {
    oceanBase: [38, 56, 76],
    oceanCoast: [64, 96, 122],
    landLow: [218, 204, 174],
    landHigh: [158, 112, 74],
    coastInk: '#1e1b18',
    gridInk: 'rgba(216, 196, 152, 0.28)',
    tropicInk: 'rgba(234, 179, 8, 0.55)',
    labelInk: '#f7ead2',
    subLabelInk: '#e6c896',
    accentInk: '#fbbf24',
  },
};

function hSampleUV(H: Float32Array, N: number, u: number, v: number): number {
  if (N < 2 || H.length < N * N) return 0;
  const c = Math.max(0, Math.min(N - 1, Math.round(u * (N - 1))));
  const r = Math.max(0, Math.min(N - 1, Math.round(v * (N - 1))));
  const val = H[r * N + c];
  return Number.isFinite(val) ? val : 0;
}

function drawCompassRose(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  ink: string,
  accent: string,
  points = 16
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.arc(0, 0, radius * 0.78, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < points; i++) {
    const a = (i * Math.PI * 2) / points;
    const isCard = i % (points / 4) === 0;
    const isInter = i % (points / 8) === 0;
    const len = isCard ? radius : isInter ? radius * 0.74 : radius * 0.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
    ctx.strokeStyle = isCard ? accent : ink;
    ctx.lineWidth = isCard ? 2.2 : 1.0;
    ctx.stroke();
  }
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.14, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawMountainHachures(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  count: number,
  spread: number,
  ink: string
) {
  ctx.save();
  ctx.strokeStyle = ink;
  ctx.fillStyle = 'rgba(130, 88, 48, 0.35)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < count; i++) {
    const dx = (i - (count - 1) * 0.5) * spread * 0.42;
    const dy = Math.sin(i * 1.9) * spread * 0.18;
    const w = spread * (0.38 + (i % 2) * 0.12);
    const h = spread * (0.34 + ((i + 1) % 3) * 0.08);
    ctx.beginPath();
    ctx.moveTo(cx + dx - w, cy + dy + h * 0.5);
    ctx.lineTo(cx + dx, cy + dy - h * 0.6);
    ctx.lineTo(cx + dx + w, cy + dy + h * 0.5);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

export function buildHistoricalMapTexture(
  mapId: HistoricalMapId,
  H: Float32Array,
  N: number
): THREE.CanvasTexture {
  const MASK_SIZE = 768;
  const SIZE = 2048;
  const pal = PALETTES[mapId];
  const isDarkOcean = mapId === 'antarctica1570' || mapId === 'fraMauro1459' || mapId === 'alIdrisi1154';

  // 1. Rasterize real Azimuthal Equidistant coastlines, ocean stipple, and antique elevation tints
  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = MASK_SIZE;
  maskCanvas.height = MASK_SIZE;
  const mctx = maskCanvas.getContext('2d')!;
  const img = mctx.createImageData(MASK_SIZE, MASK_SIZE);
  const d = img.data;

  const hasDem = N >= 8 && H.length >= N * N;

  for (let py = 0; py < MASK_SIZE; py++) {
    for (let px = 0; px < MASK_SIZE; px++) {
      const dx = (px / (MASK_SIZE - 1)) * 2 - 1;
      const dyCanvas = (py / (MASK_SIZE - 1)) * 2 - 1;
      const r = Math.hypot(dx, dyCanvas);
      const idx = (py * MASK_SIZE + px) * 4;

      if (r > 1.005) {
        d[idx + 3] = 0;
        continue;
      }

      const u = (dx + 1) * 0.5;
      const v = 1.0 - (dyCanvas + 1) * 0.5;
      const h = hasDem ? hSampleUV(H, N, u, v) : 0;

      const grain = Math.sin(px * 0.19 + py * 0.13) * 4 + Math.cos(px * 0.07 - py * 0.11) * 3;
      const edgeVignette = Math.max(0, (r - 0.85) / 0.15) * 18;

      if (h > 0) {
        const elev = Math.min(1, h / 4600);
        let lr = pal.landLow[0] + (pal.landHigh[0] - pal.landLow[0]) * elev;
        let lg = pal.landLow[1] + (pal.landHigh[1] - pal.landLow[1]) * elev;
        let lb = pal.landLow[2] + (pal.landHigh[2] - pal.landLow[2]) * elev;

        if (mapId === 'antarctica1570' && r > 0.74) {
          lr = 236 - elev * 75;
          lg = 205 - elev * 95;
          lb = 148 - elev * 82;
        }

        const step = 1.4 / MASK_SIZE;
        const coast =
          hSampleUV(H, N, u + step, v) <= 0 ||
          hSampleUV(H, N, u - step, v) <= 0 ||
          hSampleUV(H, N, u, v + step) <= 0 ||
          hSampleUV(H, N, u, v - step) <= 0;

        if (coast) {
          d[idx] = Math.max(15, lr * 0.25);
          d[idx + 1] = Math.max(12, lg * 0.22);
          d[idx + 2] = Math.max(10, lb * 0.2);
        } else {
          d[idx] = Math.max(0, Math.min(255, lr + grain - edgeVignette));
          d[idx + 1] = Math.max(0, Math.min(255, lg + grain - edgeVignette));
          d[idx + 2] = Math.max(0, Math.min(255, lb + grain * 0.7 - edgeVignette));
        }
        d[idx + 3] = 255;
      } else {
        const shallow = Math.exp(h / 900);
        const ripple = Math.sin(r * 220) * 3 * shallow;
        const or = pal.oceanBase[0] + (pal.oceanCoast[0] - pal.oceanBase[0]) * shallow + ripple + grain * 0.6;
        const og = pal.oceanBase[1] + (pal.oceanCoast[1] - pal.oceanBase[1]) * shallow + ripple + grain * 0.6;
        const ob = pal.oceanBase[2] + (pal.oceanCoast[2] - pal.oceanBase[2]) * shallow + ripple + grain * 0.5;
        d[idx] = Math.max(0, Math.min(255, or - edgeVignette));
        d[idx + 1] = Math.max(0, Math.min(255, og - edgeVignette));
        d[idx + 2] = Math.max(0, Math.min(255, ob - edgeVignette));
        d[idx + 3] = 255;
      }
    }
  }
  mctx.putImageData(img, 0, 0);

  // 2. Compose 2048×2048 vector cartography, rhumb lines, compass roses, dials & period typography
  const cv = document.createElement('canvas');
  cv.width = SIZE;
  cv.height = SIZE;
  const ctx = cv.getContext('2d')!;
  const C = SIZE / 2;

  ctx.save();
  ctx.beginPath();
  ctx.arc(C, C, C - 4, 0, Math.PI * 2);
  ctx.clip();
  ctx.drawImage(maskCanvas, 0, 0, SIZE, SIZE);

  const llToXY = (lon: number, lat: number): [number, number] => {
    const r = ((90 - lat) / 180) * C;
    return [C + r * Math.sin(lon * RAD_DEG), C + r * Math.cos(lon * RAD_DEG)];
  };

  // Parallels & meridians
  ctx.strokeStyle = pal.gridInk;
  ctx.lineWidth = 1.6;
  for (let lon = 0; lon < 360; lon += 15) {
    const [x1, y1] = llToXY(lon, 85);
    const [x2, y2] = llToXY(lon, -90);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  for (const lat of [66.56, 45, 23.44, 0, -23.44, -66.56]) {
    const rr = ((90 - lat) / 180) * C;
    const isSpecial = Math.abs(lat) === 23.44 || lat === 0 || Math.abs(lat) === 66.56;
    ctx.beginPath();
    ctx.arc(C, C, rr, 0, Math.PI * 2);
    ctx.strokeStyle = isSpecial ? pal.tropicInk : pal.gridInk;
    ctx.lineWidth = lat === 0 ? 3.2 : isSpecial ? 2.2 : 1.4;
    if (Math.abs(lat) === 66.56 || Math.abs(lat) === 23.44) {
      ctx.setLineDash([12, 8]);
    } else {
      ctx.setLineDash([]);
    }
    ctx.stroke();
  }
  ctx.setLineDash([]);

  const drawLabel = (
    text: string,
    lon: number,
    lat: number,
    font: string,
    color = pal.labelInk,
    subText?: string
  ) => {
    const [x, y] = llToXY(lon, lat);
    ctx.save();
    ctx.font = font;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 5;
    ctx.strokeStyle = isDarkOcean ? 'rgba(14, 20, 34, 0.88)' : 'rgba(244, 236, 214, 0.86)';
    ctx.strokeText(text, x, y);
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
    if (subText) {
      ctx.font = 'italic 600 17px Georgia, serif';
      ctx.strokeText(subText, x, y + 20);
      ctx.fillStyle = pal.subLabelInk;
      ctx.fillText(subText, x, y + 20);
    }
    ctx.restore();
  };

  if (mapId === 'gleason1892') {
    ctx.strokeStyle = '#2b241c';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(C, C, C - 34, 0, Math.PI * 2);
    ctx.stroke();

    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(C, C, C - 8, 0, Math.PI * 2);
    ctx.stroke();

    for (let h = 0; h < 24; h++) {
      const lon = h * 15;
      const rad = lon * RAD_DEG;
      const rTickIn = C - 34;
      const rTickOut = C - 8;
      ctx.beginPath();
      ctx.moveTo(C + rTickIn * Math.sin(rad), C + rTickIn * Math.cos(rad));
      ctx.lineTo(C + rTickOut * Math.sin(rad), C + rTickOut * Math.cos(rad));
      ctx.stroke();

      const labelR = C - 21;
      const tx = C + labelR * Math.sin(rad + 0.04);
      const ty = C + labelR * Math.cos(rad + 0.04);
      ctx.save();
      ctx.translate(tx, ty);
      ctx.font = 'bold 18px Georgia, serif';
      ctx.fillStyle = '#1f1914';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const label = h === 0 ? 'XII' : h === 12 ? 'XII NOON' : `${h > 12 ? h - 12 : h}${h >= 12 ? 'P' : 'A'}`;
      ctx.fillText(label, 0, 0);
      ctx.restore();
    }

    drawLabel("GLEASON'S NEW STANDARD MAP (1892)", 0, 82, 'bold 26px Georgia, serif', pal.accentInk, 'North Pole Center · Azimuthal Equidistant');
    drawLabel('NORTH AMERICA', -102, 46, 'bold 28px Georgia, serif');
    drawLabel('SOUTH AMERICA', -60, -16, 'bold 26px Georgia, serif');
    drawLabel('EUROPE', 16, 51, 'bold 24px Georgia, serif');
    drawLabel('ASIA', 92, 48, 'bold 30px Georgia, serif');
    drawLabel('AFRICA', 20, 6, 'bold 28px Georgia, serif');
    drawLabel('AUSTRALIA', 135, -24, 'bold 24px Georgia, serif');
    drawLabel('ANTARCTIC CIRCLE (ICE BARRIER)', 180, -68, 'bold 20px Georgia, serif', pal.accentInk);
    drawLabel('EQUATOR (0°)', -38, -2, 'italic bold 20px Georgia, serif', pal.accentInk);
    drawLabel('TROPIC OF CANCER', -145, 23.4, 'italic 18px Georgia, serif', pal.subLabelInk);
    drawLabel('TROPIC OF CAPRICORN', 42, -23.4, 'italic 18px Georgia, serif', pal.subLabelInk);
  } else if (mapId === 'mercator1569') {
    // Gerardus Mercator 1569: Magnetic Cape Verde Prime Meridian + Loxodrome Web + Arctic Inset border
    const [cv1x, cv1y] = llToXY(-24, 86);
    const [cv2x, cv2y] = llToXY(-24, -88);
    ctx.strokeStyle = 'rgba(154, 42, 28, 0.72)';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(cv1x, cv1y);
    ctx.lineTo(cv2x, cv2y);
    ctx.stroke();

    // Loxodrome rhumb intersections radiating across Atlantic, Indian & Pacific basins
    for (const [lon, lat] of [
      [-28, 32],
      [-32, -16],
      [78, -22],
      [-135, 16],
    ] as Array<[number, number]>) {
      const [rx, ry] = llToXY(lon, lat);
      ctx.save();
      ctx.strokeStyle = 'rgba(122, 48, 22, 0.24)';
      ctx.lineWidth = 1.15;
      for (let i = 0; i < 32; i++) {
        const a = (i * Math.PI) / 16;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx + Math.cos(a) * 900, ry + Math.sin(a) * 900);
        ctx.stroke();
      }
      ctx.restore();
      drawCompassRose(ctx, rx, ry, 52, pal.coastInk, pal.accentInk, 32);
    }

    // Polar Inset circle border (70°N)
    ctx.strokeStyle = pal.accentInk;
    ctx.lineWidth = 2.6;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.arc(C, C, ((90 - 70) / 180) * C, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    drawLabel('MERCATOR NOVA ET AUCTA ORBIS TERRAE (1569)', 0, 77, 'bold 24px Georgia, serif', pal.accentInk, 'Gerardus Mercator · Conformal Loxodromes (sec φ)');
    drawLabel('RUPES NIGRA (MAGNETIC POLUS)', 10, 88, 'bold 17px Georgia, serif', pal.accentInk);
    drawLabel('CAPE VERDE 0° MERIDIAN', -24, 15, 'italic bold 18px Georgia, serif', pal.accentInk);
    drawLabel('EUROPA', 14, 50, 'bold 25px Georgia, serif');
    drawLabel('AFRICA', 20, 7, 'bold 28px Georgia, serif');
    drawLabel('ASIA ORIENTALIS', 102, 42, 'bold 27px Georgia, serif');
    drawLabel('AMERICA SIVE INDIA NOVA', -98, 42, 'bold 23px Georgia, serif');
    drawLabel('TERRA AUSTRALIS CONTINENS', -35, -71, 'bold 23px Georgia, serif', pal.accentInk);
  } else if (mapId === 'piriReis1513') {
    // Piri Reis 1513 Ottoman Portolan Chart: 5 Master 32-point Wind Roses + Ornamental Scale Bar
    const pRoses: Array<[number, number, number]> = [
      [-32, 24, 62],
      [-36, -18, 56],
      [-55, -45, 52],
      [-14, 42, 48],
      [28, 36, 52],
    ];
    for (const [lon, lat, rad] of pRoses) {
      const [rx, ry] = llToXY(lon, lat);
      ctx.save();
      ctx.strokeStyle = 'rgba(138, 34, 24, 0.28)';
      ctx.lineWidth = 1.2;
      for (let i = 0; i < 32; i++) {
        const a = (i * Math.PI) / 16;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx + Math.cos(a) * 1150, ry + Math.sin(a) * 1150);
        ctx.stroke();
      }
      ctx.restore();
      drawCompassRose(ctx, rx, ry, rad, pal.coastInk, pal.accentInk, 32);
    }

    for (const [lon, lat, cnt] of [
      [-68, -14, 7],
      [-45, 42, 3],
      [-16, 15, 4],
      [35, 39, 5],
    ] as Array<[number, number, number]>) {
      const [mx, my] = llToXY(lon, lat);
      drawMountainHachures(ctx, mx, my, cnt, 22, pal.coastInk);
    }

    drawLabel('PIRI REIS WORLD CHART (GALLIPOLI · 1513)', -28, 58, 'bold 26px Georgia, serif', pal.accentInk, 'Portolan 32-Ray Wind Network · Gazelle Skin');
    drawLabel('ISLA DE ANTILIA / CUBA', -74, 20, 'bold 19px Georgia, serif', pal.accentInk);
    drawLabel('TERRA NOVA (BRAZIL)', -48, -12, 'bold 23px Georgia, serif');
    drawLabel('ANDES & PARANA RIVERS', -65, -24, 'bold 20px Georgia, serif');
    drawLabel('ISPANIA & LISBONA', -7, 40, 'bold 21px Georgia, serif');
    drawLabel('GUINEA & CABO VERDE', -16, 12, 'bold 20px Georgia, serif');
    drawLabel('MAR D’OCEANO (ATLANTIC)', -32, 3, 'italic bold 22px Georgia, serif', pal.subLabelInk);
    drawLabel('QUEEN MAUD LITTORAL LINK', 4, -69, 'bold 20px Georgia, serif', pal.accentInk);
  } else if (mapId === 'fraMauro1459') {
    // Fra Mauro 1459 Venetian Mappa Mundi: Triple Gold Concentric Rim & Ultramarine Lapis Field
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(C, C, C - 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(C, C, C - 26, 0, Math.PI * 2);
    ctx.stroke();

    drawCompassRose(ctx, C, C - 280, 44, '#fde68a', '#f59e0b', 16);
    drawCompassRose(ctx, C - 440, C + 260, 44, '#fde68a', '#f59e0b', 16);

    drawLabel('FRA MAURO MAPPA MUNDI (VENICE · 1459)', 32, 62, 'bold 26px Georgia, serif', '#fbbf24', 'South-Up Tradition · Open Indian Ocean Passage');
    drawLabel('VENETIA', 12.3, 45.4, 'bold 20px Georgia, serif', '#fef08a');
    drawLabel('JERUSALEM', 35.2, 31.8, 'bold 20px Georgia, serif', '#fef08a');
    drawLabel('CAPO DI DIAB (OPEN SEA)', 22, -35, 'bold 21px Georgia, serif', '#fbbf24', 'Navigable Cape before 1498');
    drawLabel('MARE INDICO & TAPROBANA', 76, 3, 'italic bold 22px Georgia, serif', '#fcd34d');
    drawLabel('ZAYTUN / CATAIO (MARCO POLO)', 112, 30, 'bold 22px Georgia, serif', '#fef08a');
    drawLabel('ABISSINIA & NILE HEADS', 38, 10, 'bold 20px Georgia, serif', '#fef08a');
  } else if (mapId === 'alIdrisi1154') {
    // Al-Idrisi 1154 Tabula Rogeriana: Seven Concentric Climatic Zones (Iqlim I-VII) in Gold
    ctx.save();
    for (let cl = 1; cl <= 7; cl++) {
      const lat = -5 + cl * 11.5;
      const rr = ((90 - lat) / 180) * C;
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.56)';
      ctx.lineWidth = 2.2;
      ctx.setLineDash([14, 8]);
      ctx.beginPath();
      ctx.arc(C, C, rr, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    const [nileX, nileY] = llToXY(30, 0.5);
    drawMountainHachures(ctx, nileX, nileY, 5, 26, '#fbbf24');

    drawLabel('AL-IDRISI TABULA ROGERIANA (PALERMO · 1154)', 35, 65, 'bold 25px Georgia, serif', '#fbbf24', 'Nuzhat al-Mushtaq · Seven Climes (Iqlim I–VII)');
    drawLabel('AL-ANDALUS & SICILIA', 6, 38, 'bold 20px Georgia, serif', '#fef08a');
    drawLabel('JABAL AL-QAMAR (MOUNTAINS OF THE MOON)', 30, -3, 'bold 19px Georgia, serif', '#fbbf24', 'Twin Nile Source Lakes');
    drawLabel('BAGHDAD & KHORASAN (IQLIM III–IV)', 52, 34, 'bold 21px Georgia, serif', '#fef08a');
    drawLabel('BAHR AL-HIND (INDIAN SEA)', 74, 7, 'italic bold 21px Georgia, serif', '#fcd34d');
    drawLabel('SIN & KHATA (CHINA)', 110, 32, 'bold 22px Georgia, serif', '#fef08a');
  } else if (mapId === 'ptolemy150') {
    // Claudius Ptolemy Geographia (c. 150 AD / 1482 Ulm): Fortunate Isles 0° Meridian + 12 Classical Winds
    const [p1x, p1y] = llToXY(-18, 72);
    const [p2x, p2y] = llToXY(-18, -32);
    ctx.strokeStyle = pal.accentInk;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(p1x, p1y);
    ctx.lineTo(p2x, p2y);
    ctx.stroke();

    // 12 Wind Directions around Earth circumference rim
    const winds = [
      'APARCTIAS', 'BOREAS', 'CAECIAS', 'SUBSOLANUS', 'VULTURNUS', 'EURUS',
      'AUSTER', 'LIBONOTUS', 'AFRICUS', 'FAVONIUS', 'CORUS', 'THRASCIAS',
    ];
    for (let i = 0; i < 12; i++) {
      const ang = (i * Math.PI * 2) / 12;
      const wx = C + (C - 48) * Math.sin(ang);
      const wy = C + (C - 48) * Math.cos(ang);
      ctx.save();
      ctx.translate(wx, wy);
      ctx.font = 'bold 15px Georgia, serif';
      ctx.fillStyle = pal.accentInk;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(winds[i], 0, 0);
      ctx.restore();
    }

    drawLabel("PTOLEMY'S GEOGRAPHIA WORLD MAP (c. 150 AD)", 30, 68, 'bold 25px Georgia, serif', pal.accentInk, 'Canary Prime Meridian · Curved Conic Parallels');
    drawLabel('FORTUNATAE INSULAE (0°)', -18, 25, 'italic bold 18px Georgia, serif', pal.accentInk);
    drawLabel('ALEXANDRIA', 30, 31, 'bold 20px Georgia, serif', pal.accentInk);
    drawLabel('ULTIMA THULE (63°N)', -2, 62, 'bold 19px Georgia, serif');
    drawLabel('SARMATIA & SCYTHIA', 55, 52, 'bold 22px Georgia, serif');
    drawLabel('TAPROBANA INSULA', 81, 8, 'bold 21px Georgia, serif', pal.accentInk);
    drawLabel('SINUS MAGNUS & SERICA', 112, 34, 'bold 22px Georgia, serif');
    drawLabel('TERRA INCOGNITA (INDIAN SEA RIM)', 60, -18, 'italic bold 20px Georgia, serif', pal.accentInk);
  } else if (mapId === 'tartaria1587') {
    const roses: Array<[number, number]> = [
      [-35, 32],
      [-145, 18],
      [75, -28],
      [-120, -45],
    ];
    for (const [lon, lat] of roses) {
      const [rx, ry] = llToXY(lon, lat);
      ctx.save();
      ctx.strokeStyle = 'rgba(110, 58, 22, 0.22)';
      ctx.lineWidth = 1.2;
      for (let i = 0; i < 16; i++) {
        const a = (i * Math.PI) / 8;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx + Math.cos(a) * 950, ry + Math.sin(a) * 950);
        ctx.stroke();
      }
      ctx.restore();
      drawCompassRose(ctx, rx, ry, 48, pal.coastInk, pal.accentInk);
    }

    for (const [lon, lat, n] of [
      [84, 30, 6],
      [96, 48, 5],
      [74, 41, 4],
      [112, 54, 4],
      [44, 42, 4],
    ] as Array<[number, number, number]>) {
      const [mx, my] = llToXY(lon, lat);
      drawMountainHachures(ctx, mx, my, n, 26, pal.coastInk);
    }

    drawLabel('GRAND TARTARIA (TARTARIA MAGNA)', 92, 58, 'bold 30px Georgia, serif', pal.accentInk, 'Urbano Monte · 1587 Polar Atlas');
    drawLabel('TARTARIA DESERTA', 66, 49, 'bold 23px Georgia, serif');
    drawLabel('KARAKORUM', 102.8, 47.2, 'bold 21px Georgia, serif', pal.accentInk, 'Imperial Horde');
    drawLabel('SAMARKAND', 67.0, 39.6, 'bold 20px Georgia, serif');
    drawLabel('CATHAY / CAMBALUC', 116.4, 39.9, 'bold 22px Georgia, serif', pal.accentInk);
    drawLabel('TIBET / IMAUS MONS', 87.0, 32.0, 'bold 21px Georgia, serif');
    drawLabel('MARE TARTARICUM', 124, 74, 'italic bold 21px Georgia, serif', pal.subLabelInk);
    drawLabel('HYPERBOREA · RUPES NIGRA', 25, 84, 'bold 20px Georgia, serif', pal.accentInk);
    drawLabel('GROENLANDIA', -42, 72, 'bold 21px Georgia, serif');
    drawLabel('EUROPA', 14, 50, 'bold 24px Georgia, serif');
    drawLabel('AMERICA SEPTENTRIONALIS', -100, 44, 'bold 23px Georgia, serif');
    drawLabel('TERRA AUSTRALIS INCOGNITA', 150, -73, 'bold 24px Georgia, serif', pal.accentInk);
  } else {
    const antRanges: Array<{ name: string; sub: string; lon: number; lat: number; peaks: number }> = [
      { name: 'VINSON MASSIF · 4,892 m', sub: 'Ellsworth Range', lon: -85.6, lat: -78.5, peaks: 5 },
      { name: 'GAMBURTSEV SUBGLACIAL MTS', sub: 'Dome A Core · ~2,700 m relief', lon: 77.0, lat: -80.5, peaks: 6 },
      { name: 'TRANSANTARCTIC MOUNTAINS', sub: '3,500 km Spine', lon: 158.0, lat: -81.5, peaks: 7 },
      { name: 'QUEEN MAUD MOUNTAINS', sub: 'Mühlig-Hofmann & Wohlthat', lon: 8.0, lat: -72.2, peaks: 6 },
      { name: 'MT. EREBUS · 3,794 m', sub: 'Ross Volcanic Rift', lon: 167.2, lat: -77.5, peaks: 4 },
      { name: 'SHACKLETON RANGE', sub: 'Coats Land Escarpment', lon: -25.0, lat: -80.5, peaks: 4 },
      { name: 'LAMBERT RIFT & PRINCE CHARLES MTS', sub: 'Amery Graben', lon: 68.0, lat: -72.5, peaks: 5 },
      { name: 'ANTARCTIC PENINSULA CORDILLERA', sub: 'Graham & Palmer Land', lon: -63.0, lat: -67.5, peaks: 5 },
      { name: 'WILKES SUBGLACIAL BASIN', sub: 'Aurora Rim', lon: 132.0, lat: -71.5, peaks: 4 },
    ];

    ctx.strokeStyle = 'rgba(251, 191, 36, 0.52)';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(C, C, ((90 - -60) / 180) * C, 0, Math.PI * 2);
    ctx.stroke();

    for (const r of antRanges) {
      const [mx, my] = llToXY(r.lon, r.lat);
      drawMountainHachures(ctx, mx, my, r.peaks, 24, '#fcd34d');
      drawLabel(r.name, r.lon, r.lat - 2.4, 'bold 19px Georgia, serif', '#fef08a', r.sub);
    }

    drawLabel('TERRA AUSTRALIS NONDUM COGNITA', 0, -64, 'bold 26px Georgia, serif', '#fbbf24', 'Pre-Ice Cartography (1570/1737) vs. Subglacial Relief');
    drawLabel('SOUTH POLE DOME', 0, -88.2, 'bold 21px Georgia, serif', '#ffffff');
    drawCompassRose(ctx, C - 480, C + 480, 56, '#d97706', '#fbbf24');
    drawCompassRose(ctx, C + 480, C - 480, 56, '#d97706', '#fbbf24');
  }

  ctx.restore();

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.flipY = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}
