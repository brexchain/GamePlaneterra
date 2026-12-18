import { ANTARCTICA_STATIONS } from './antarcticaStations';
import { LIDAR_ARCHAEOLOGY_SITES } from './lidarSites';
import { CITIES_BY_CONTINENT, PEAKS } from './places';
import { WORLD_PYRAMIDS } from './pyramids';
import {
  FreeFlightAircraftId,
  FreeFlightAircraftSpec,
  FreeFlightBadgeDef,
  FreeFlightQuestLandmark,
} from '../types/earth';

export const FREE_FLIGHT_AIRCRAFT: ReadonlyArray<FreeFlightAircraftSpec> = [
  {
    id: 'cessna',
    name: 'Cessna Skyhawk',
    shortLabel: 'Cessna',
    tagline: 'Slow & steady sightseer — perfect with Belly Cam',
    accentHex: '#34d399',
    minSpeedKmh: 90,
    cruiseSpeedKmh: 220,
    maxSpeedKmh: 340,
    boostSpeedKmh: 460,
    turnRateDegS: 56,
    climbRateMs: 420,
    minAltM: 80,
    maxAltM: 12000,
    defaultAltM: 2200,
    hoverCapable: false,
    chaseDist: 28,
    chaseHeight: 9,
    audioBaseHz: 78,
  },
  {
    id: 'airliner',
    name: 'Commercial Airliner',
    shortLabel: 'Airliner',
    tagline: 'Smooth continent hopper with sweeping contrails',
    accentHex: '#38bdf8',
    minSpeedKmh: 240,
    cruiseSpeedKmh: 880,
    maxSpeedKmh: 1080,
    boostSpeedKmh: 1450,
    turnRateDegS: 34,
    climbRateMs: 900,
    minAltM: 180,
    maxAltM: 25000,
    defaultAltM: 10500,
    hoverCapable: false,
    chaseDist: 40,
    chaseHeight: 13,
    audioBaseHz: 112,
  },
  {
    id: 'fighter',
    name: 'Supersonic Fighter',
    shortLabel: 'Fighter',
    tagline: 'Mach-speed thrill jet with crisp rolls & boost',
    accentHex: '#f59e0b',
    minSpeedKmh: 320,
    cruiseSpeedKmh: 1850,
    maxSpeedKmh: 3200,
    boostSpeedKmh: 4600,
    turnRateDegS: 74,
    climbRateMs: 2200,
    minAltM: 120,
    maxAltM: 42000,
    defaultAltM: 12000,
    hoverCapable: false,
    chaseDist: 30,
    chaseHeight: 8.5,
    audioBaseHz: 155,
  },
  {
    id: 'helicopter',
    name: 'Explorer Helicopter',
    shortLabel: 'Heli',
    tagline: 'True hover & spin-in-place landmark scout',
    accentHex: '#a78bfa',
    minSpeedKmh: 0,
    cruiseSpeedKmh: 240,
    maxSpeedKmh: 390,
    boostSpeedKmh: 560,
    turnRateDegS: 88,
    climbRateMs: 650,
    minAltM: 50,
    maxAltM: 9000,
    defaultAltM: 1200,
    hoverCapable: true,
    chaseDist: 26,
    chaseHeight: 10,
    audioBaseHz: 46,
  },
  {
    id: 'shuttle',
    name: 'Space Shuttle',
    shortLabel: 'Shuttle',
    tagline: 'High-altitude sky skimmer above the clouds',
    accentHex: '#f472b6',
    minSpeedKmh: 650,
    cruiseSpeedKmh: 4200,
    maxSpeedKmh: 11000,
    boostSpeedKmh: 16500,
    turnRateDegS: 44,
    climbRateMs: 6500,
    minAltM: 1200,
    maxAltM: 220000,
    defaultAltM: 48000,
    hoverCapable: false,
    chaseDist: 48,
    chaseHeight: 16,
    audioBaseHz: 62,
  },
];

export const AIRCRAFT_BY_ID: Record<FreeFlightAircraftId, FreeFlightAircraftSpec> =
  Object.fromEntries(FREE_FLIGHT_AIRCRAFT.map((a) => [a.id, a])) as Record<
    FreeFlightAircraftId,
    FreeFlightAircraftSpec
  >;

export const FREE_FLIGHT_BADGES: ReadonlyArray<FreeFlightBadgeDef> = [
  {
    id: 'polar-pilot',
    name: 'Polar Pilot',
    description: 'Reach Union Glacier or another Antarctic science station.',
    accentHex: '#38bdf8',
    iconKey: 'snowflake',
  },
  {
    id: 'skyline-climber',
    name: 'Skyline Climber',
    description: 'Fly over Mount Everest or a towering world mountain peak.',
    accentHex: '#fbbf24',
    iconKey: 'mountain',
  },
  {
    id: 'outback-flyer',
    name: 'Outback Flyer',
    description: 'Explore Australia & Oceania across the southern ocean.',
    accentHex: '#fb923c',
    iconKey: 'sun',
  },
  {
    id: 'ancient-detective',
    name: 'Ancient Detective',
    description: 'Spot a Great Pyramid or hidden LiDAR jungle city.',
    accentHex: '#2dd4bf',
    iconKey: 'landmark',
  },
  {
    id: 'world-explorer',
    name: 'World Explorer',
    description: 'Visit major cities and continents around the Plane of Inertia.',
    accentHex: '#60a5fa',
    iconKey: 'globe',
  },
  {
    id: 'speed-demon',
    name: 'Speed Demon',
    description: 'Break 2,500 km/h in the Supersonic Fighter or Space Shuttle.',
    accentHex: '#f59e0b',
    iconKey: 'zap',
  },
  {
    id: 'space-cadet',
    name: 'Space Cadet',
    description: 'Climb above 60 km altitude in the Space Shuttle.',
    accentHex: '#f472b6',
    iconKey: 'rocket',
  },
  {
    id: 'slow-sightseer',
    name: 'Slow Sightseer',
    description: 'Switch to Belly Cam to peek straight down at the terrain.',
    accentHex: '#34d399',
    iconKey: 'eye',
  },
  {
    id: 'master-aviator',
    name: 'Master Aviator',
    description: 'Fly all 5 aircraft: Cessna, Airliner, Fighter, Heli & Shuttle.',
    accentHex: '#c084fc',
    iconKey: 'award',
  },
];

function findStation(id: string) {
  return ANTARCTICA_STATIONS.find((s) => s.id === id);
}

function findPeak(namePrefix: string) {
  return PEAKS.find(([name]) => name.toLowerCase().startsWith(namePrefix.toLowerCase()));
}

function findPyramid(id: string) {
  return WORLD_PYRAMIDS.find((p) => p.id === id);
}

function findLidar(id: string) {
  return LIDAR_ARCHAEOLOGY_SITES.find((s) => s.id === id);
}

function findCity(continent: keyof typeof CITIES_BY_CONTINENT, cityName: string) {
  return CITIES_BY_CONTINENT[continent].find(([n]) => n === cityName);
}

const unionGlacier = findStation('union-glacier');
const mcmurdo = findStation('mcmurdo');
const southPole = findStation('amundsen-scott');
const everest = findPeak('Everest');
const k2 = findPeak('K2');
const kilimanjaro = findPeak('Kilimanjaro');
const aconcagua = findPeak('Aconcagua');
const montBlanc = findPeak('Mont Blanc');
const denali = findPeak('Denali');
const giza = findPyramid('giza-khufu');
const tikal = findLidar('lidar-tikal-mirador');
const angkor = findLidar('lidar-angkor');
const upano = findLidar('lidar-upano');
const sydney = findCity('Oceania', 'Sydney');
const perth = findCity('Oceania', 'Perth');
const auckland = findCity('Oceania', 'Auckland');
const tokyo = findCity('Asia', 'Tokyo');
const paris = findCity('Europe', 'Paris');
const newYork = findCity('North America', 'New York');
const rio = findCity('South America', 'Rio de Janeiro');
const capeTown = findCity('Africa', 'Cape Town');
const cairo = findCity('Africa', 'Cairo');
const dubai = findCity('Asia', 'Dubai');
const kathmandu = findCity('Asia', 'Kathmandu');

export const FREE_FLIGHT_QUESTS: ReadonlyArray<FreeFlightQuestLandmark> = [
  {
    id: 'union-glacier',
    name: unionGlacier?.name ?? 'Union Glacier Camp',
    shortName: 'Union Glacier',
    region: unionGlacier?.region ?? 'Ellsworth Mountains, Antarctica',
    continent: 'Antarctica',
    category: 'polar',
    lat: unionGlacier?.lat ?? -79.77,
    lon: unionGlacier?.lon ?? -82.87,
    elevationLabel: `${unionGlacier?.elevationM ?? 700} m ice runway`,
    captureRadiusKm: 650,
    xpReward: 150,
    badgeId: 'polar-pilot',
    recommendedAircraft: 'airliner',
    starterHub: true,
    facts: [
      'Airplanes land directly on a gleaming natural blue-ice runway smoothed by polar winds.',
      'In December, the Sun circles overhead for 24 hours straight without setting!',
      'It is the famous jumping-off camp for expeditions near Antarctica’s Ellsworth Mountains.',
    ],
  },
  {
    id: 'everest-himalayas',
    name: 'Mount Everest · Himalayas',
    shortName: 'Everest',
    region: 'Nepal / Tibet Border',
    continent: 'Asia',
    category: 'peaks',
    lat: everest?.[2] ?? 27.988,
    lon: everest?.[1] ?? 86.925,
    elevationLabel: '8,849 m summit',
    captureRadiusKm: 520,
    xpReward: 150,
    badgeId: 'skyline-climber',
    recommendedAircraft: 'fighter',
    starterHub: true,
    facts: [
      'At 8,849 meters tall, Everest stands higher above sea level than any other mountain on Earth.',
      'In Nepali it is called Sagarmatha, and in Tibetan it is Chomolungma.',
      'The Himalayas grew taller as giant land plates slowly pressed together over millions of years.',
    ],
  },
  {
    id: 'sydney-australia',
    name: 'Sydney & Eastern Australia',
    shortName: 'Sydney',
    region: 'New South Wales, Australia',
    continent: 'Oceania',
    category: 'australia',
    lat: sydney?.[2] ?? -33.87,
    lon: sydney?.[1] ?? 151.21,
    elevationLabel: 'Harbor coast · 19 m',
    captureRadiusKm: 560,
    xpReward: 120,
    badgeId: 'outback-flyer',
    recommendedAircraft: 'cessna',
    starterHub: true,
    facts: [
      'Sydney Harbour is one of the largest natural harbors in the world, famous for its sail-shaped Opera House.',
      'Australia is both a country and an entire continent—home to kangaroos, koalas, and platypuses!',
      'Fly west across Australia to cross the vast red Outback toward Perth.',
    ],
  },
  {
    id: 'giza-pyramids',
    name: giza?.name ?? 'Great Pyramid of Giza',
    shortName: 'Giza',
    region: giza?.location ?? 'Giza Plateau, Egypt',
    continent: 'Africa',
    category: 'pyramids',
    lat: giza?.lat ?? 29.9792,
    lon: giza?.lon ?? 31.1342,
    elevationLabel: '146.6 m original height',
    captureRadiusKm: 480,
    xpReward: 140,
    badgeId: 'ancient-detective',
    recommendedAircraft: 'helicopter',
    starterHub: true,
    facts: [
      'Built over 4,500 years ago from roughly 2.3 million giant limestone blocks.',
      'It was the tallest human-made structure on Earth for nearly 3,800 years!',
      'Its four sides point almost exactly north, south, east, and west.',
    ],
  },
  {
    id: 'uluru-outback',
    name: 'Uluru · Red Center',
    shortName: 'Uluru',
    region: 'Northern Territory, Australia',
    continent: 'Oceania',
    category: 'australia',
    lat: -25.3444,
    lon: 131.0369,
    elevationLabel: '348 m sandstone rock',
    captureRadiusKm: 520,
    xpReward: 130,
    badgeId: 'outback-flyer',
    recommendedAircraft: 'cessna',
    facts: [
      'Uluru is a gigantic single block of sandstone in the middle of Australia that glows bright red at sunset.',
      'Most of the rock actually extends deep underground beneath the desert sand.',
      'It is a sacred cultural landmark cared for by the Anangu people for tens of thousands of years.',
    ],
  },
  {
    id: 'perth-australia',
    name: 'Perth · Western Australia',
    shortName: 'Perth',
    region: 'Western Australia Coast',
    continent: 'Oceania',
    category: 'australia',
    lat: perth?.[2] ?? -31.95,
    lon: perth?.[1] ?? 115.86,
    elevationLabel: 'Indian Ocean coast',
    captureRadiusKm: 560,
    xpReward: 110,
    badgeId: 'outback-flyer',
    recommendedAircraft: 'airliner',
    facts: [
      'Perth is one of the sunniest big cities in the world and sits right beside the Indian Ocean.',
      'It is one of the most remote major cities—far from Sydney across the Nullarbor Plain.',
    ],
  },
  {
    id: 'auckland-nz',
    name: 'Auckland · New Zealand',
    shortName: 'Auckland',
    region: 'North Island, New Zealand',
    continent: 'Oceania',
    category: 'australia',
    lat: auckland?.[2] ?? -36.85,
    lon: auckland?.[1] ?? 174.76,
    elevationLabel: 'Volcanic harbor · 48 m',
    captureRadiusKm: 540,
    xpReward: 110,
    badgeId: 'outback-flyer',
    recommendedAircraft: 'airliner',
    facts: [
      'Known as the "City of Sails" because thousands of sailboats cruise between its two sparkling harbors.',
      'Auckland is built across more than 50 ancient dormant volcanic cones!',
    ],
  },
  {
    id: 'angkor-lidar',
    name: angkor?.name ?? 'Angkor & Lost Jungle City',
    shortName: 'Angkor',
    region: angkor?.region ?? 'Siem Reap, Cambodia',
    continent: 'Asia',
    category: 'archaeology',
    lat: angkor?.lat ?? 13.562,
    lon: angkor?.lon ?? 104.018,
    elevationLabel: 'LiDAR jungle scan',
    captureRadiusKm: 500,
    xpReward: 140,
    badgeId: 'ancient-detective',
    recommendedAircraft: 'helicopter',
    facts: [
      'Scientists used laser scans from airplanes (LiDAR) to peek through thick forest and find hidden city grids!',
      'Angkor was once the largest stone city network in the ancient world, connected by giant water reservoirs.',
    ],
  },
  {
    id: 'tikal-lidar',
    name: tikal?.name ?? 'Tikal Maya Metropolis',
    shortName: 'Tikal',
    region: tikal?.region ?? 'Petén Rainforest, Guatemala',
    continent: 'North America',
    category: 'archaeology',
    lat: tikal?.lat ?? 17.222,
    lon: tikal?.lon ?? -89.6237,
    elevationLabel: '61,000+ LiDAR structures',
    captureRadiusKm: 500,
    xpReward: 140,
    badgeId: 'ancient-detective',
    recommendedAircraft: 'cessna',
    facts: [
      'Airborne LiDAR uncovered over 61,000 ancient Maya homes, roads, and pyramids hiding under jungle trees.',
      'Tall limestone temples at Tikal peek right above the treetops where howler monkeys live.',
    ],
  },
  {
    id: 'upano-lidar',
    name: upano?.name ?? 'Upano Valley Garden Cities',
    shortName: 'Upano Valley',
    region: upano?.region ?? 'Amazon Foothills, Ecuador',
    continent: 'South America',
    category: 'archaeology',
    lat: upano?.lat ?? -2.288,
    lon: upano?.lon ?? -78.121,
    elevationLabel: '2,500-year-old network',
    captureRadiusKm: 520,
    xpReward: 140,
    badgeId: 'ancient-detective',
    recommendedAircraft: 'helicopter',
    facts: [
      'Over 6,000 earthen platforms linked by ruler-straight ancient roads were discovered here in 2024!',
      'The cities sat nestled in lush foothills near the towering Andes mountains.',
    ],
  },
  {
    id: 'machu-picchu',
    name: 'Machu Picchu · Inca Citadel',
    shortName: 'Machu Picchu',
    region: 'Andes Mountains, Peru',
    continent: 'South America',
    category: 'archaeology',
    lat: -13.1631,
    lon: -72.545,
    elevationLabel: '2,430 m cloud ridge',
    captureRadiusKm: 500,
    xpReward: 150,
    badgeId: 'ancient-detective',
    recommendedAircraft: 'helicopter',
    facts: [
      'The Inca built this stone city high on a sharp mountain ridge where clouds drift through the doorways.',
      'Its giant granite blocks fit together so tightly without mortar that even a thin blade cannot slide between them.',
    ],
  },
  {
    id: 'k2-peak',
    name: 'K2 · Karakoram Giant',
    shortName: 'K2',
    region: 'Pakistan / China Border',
    continent: 'Asia',
    category: 'peaks',
    lat: k2?.[2] ?? 35.88,
    lon: k2?.[1] ?? 76.515,
    elevationLabel: '8,611 m summit',
    captureRadiusKm: 480,
    xpReward: 130,
    badgeId: 'skyline-climber',
    recommendedAircraft: 'fighter',
    facts: [
      'K2 is the second-highest mountain on Earth and is famous for its steep, icy pyramid shape.',
      'It earned its short name from the 1856 map survey where "K" stood for the Karakoram range.',
    ],
  },
  {
    id: 'kilimanjaro',
    name: 'Mount Kilimanjaro',
    shortName: 'Kilimanjaro',
    region: 'Tanzania, East Africa',
    continent: 'Africa',
    category: 'peaks',
    lat: kilimanjaro?.[2] ?? -3.067,
    lon: kilimanjaro?.[1] ?? 37.356,
    elevationLabel: '5,895 m volcano',
    captureRadiusKm: 500,
    xpReward: 130,
    badgeId: 'skyline-climber',
    recommendedAircraft: 'cessna',
    facts: [
      'Even though Kilimanjaro sits close to the warm equator, its towering volcanic peak wears a snow cap!',
      'It is the highest mountain in all of Africa.',
    ],
  },
  {
    id: 'aconcagua',
    name: 'Aconcagua · Andes Peak',
    shortName: 'Aconcagua',
    region: 'Argentina / Chile Andes',
    continent: 'South America',
    category: 'peaks',
    lat: aconcagua?.[2] ?? -32.653,
    lon: aconcagua?.[1] ?? -70.011,
    elevationLabel: '6,961 m summit',
    captureRadiusKm: 520,
    xpReward: 130,
    badgeId: 'skyline-climber',
    recommendedAircraft: 'fighter',
    facts: [
      'Aconcagua is the tallest mountain in both South America and the entire Western Hemisphere.',
      'Look along the spine of the Andes running north-to-south down the edge of South America.',
    ],
  },
  {
    id: 'mont-blanc',
    name: 'Mont Blanc · European Alps',
    shortName: 'Mont Blanc',
    region: 'France / Italy Border',
    continent: 'Europe',
    category: 'peaks',
    lat: montBlanc?.[2] ?? 45.833,
    lon: montBlanc?.[1] ?? 6.865,
    elevationLabel: '4,808 m summit',
    captureRadiusKm: 440,
    xpReward: 110,
    badgeId: 'skyline-climber',
    recommendedAircraft: 'cessna',
    facts: [
      'Its name means "White Mountain" in French because glaciers blanket its peak all year long.',
      'An 11.6 km road tunnel passes straight through the rock beneath the mountain!',
    ],
  },
  {
    id: 'denali',
    name: 'Denali · Alaska Peak',
    shortName: 'Denali',
    region: 'Alaska, North America',
    continent: 'North America',
    category: 'peaks',
    lat: denali?.[2] ?? 63.069,
    lon: denali?.[1] ?? -151.007,
    elevationLabel: '6,190 m summit',
    captureRadiusKm: 540,
    xpReward: 120,
    badgeId: 'skyline-climber',
    recommendedAircraft: 'cessna',
    facts: [
      'Denali means "The High One" in the Koyukon Athabascan language and is North America’s tallest peak.',
      'Because it rises from low plains, it looks even taller from base to summit than Mount Everest!',
    ],
  },
  {
    id: 'south-pole',
    name: southPole?.name ?? 'Amundsen–Scott South Pole',
    shortName: 'South Pole',
    region: 'East Antarctic Plateau',
    continent: 'Antarctica',
    category: 'polar',
    lat: southPole?.lat ?? -89.8,
    lon: southPole?.lon ?? 0.0,
    elevationLabel: '2,835 m ice cap',
    captureRadiusKm: 700,
    xpReward: 160,
    badgeId: 'polar-pilot',
    recommendedAircraft: 'shuttle',
    facts: [
      'At the South Pole, every single direction you face points north!',
      'Scientists here study deep-space neutrinos with sensors buried over a mile down in crystal-clear ice.',
    ],
  },
  {
    id: 'mcmurdo',
    name: mcmurdo?.name ?? 'McMurdo Station',
    shortName: 'McMurdo',
    region: 'Ross Island, Antarctica',
    continent: 'Antarctica',
    category: 'polar',
    lat: mcmurdo?.lat ?? -77.85,
    lon: mcmurdo?.lon ?? 166.67,
    elevationLabel: 'Coastal ice base',
    captureRadiusKm: 650,
    xpReward: 130,
    badgeId: 'polar-pilot',
    recommendedAircraft: 'airliner',
    facts: [
      'McMurdo is the biggest science town in Antarctica, hosting up to 1,000 researchers in summer.',
      'It sits right next to Mount Erebus, the southernmost active volcano on Earth!',
    ],
  },
  {
    id: 'tokyo-japan',
    name: 'Tokyo · Japan',
    shortName: 'Tokyo',
    region: 'Honshu Island, Japan',
    continent: 'Asia',
    category: 'cities',
    lat: tokyo?.[2] ?? 35.69,
    lon: tokyo?.[1] ?? 139.69,
    elevationLabel: 'Tokyo Bay · 40 m',
    captureRadiusKm: 520,
    xpReward: 100,
    badgeId: 'world-explorer',
    recommendedAircraft: 'airliner',
    facts: [
      'Greater Tokyo is the largest city metro area on Earth, lit up like a glowing circuit board at night.',
      'On clear mornings you can spot snow-capped Mount Fuji rising gracefully to the west.',
    ],
  },
  {
    id: 'paris-europe',
    name: 'Paris · France',
    shortName: 'Paris',
    region: 'Île-de-France, Europe',
    continent: 'Europe',
    category: 'cities',
    lat: paris?.[2] ?? 48.86,
    lon: paris?.[1] ?? 2.35,
    elevationLabel: 'Seine River · 35 m',
    captureRadiusKm: 480,
    xpReward: 100,
    badgeId: 'world-explorer',
    recommendedAircraft: 'cessna',
    facts: [
      'The Eiffel Tower grows about 15 centimeters taller in warm summer weather as its iron expands!',
      'Paris is nicknamed the "City of Light" for its bright boulevards and historic museums.',
    ],
  },
  {
    id: 'new-york',
    name: 'New York City · USA',
    shortName: 'New York',
    region: 'Atlantic Coast, North America',
    continent: 'North America',
    category: 'cities',
    lat: newYork?.[2] ?? 40.71,
    lon: newYork?.[1] ?? -74.01,
    elevationLabel: 'Harbor islands · 10 m',
    captureRadiusKm: 520,
    xpReward: 100,
    badgeId: 'world-explorer',
    recommendedAircraft: 'fighter',
    facts: [
      'More than 800 languages are spoken across New York City’s five lively boroughs!',
      'Central Park gives millions of city residents a giant green forest right in the middle of skyscrapers.',
    ],
  },
  {
    id: 'rio-brazil',
    name: 'Rio de Janeiro · Brazil',
    shortName: 'Rio',
    region: 'Atlantic Coast, South America',
    continent: 'South America',
    category: 'cities',
    lat: rio?.[2] ?? -22.91,
    lon: rio?.[1] ?? -43.17,
    elevationLabel: 'Sugarloaf Bay · 11 m',
    captureRadiusKm: 540,
    xpReward: 100,
    badgeId: 'world-explorer',
    recommendedAircraft: 'helicopter',
    facts: [
      'Rio combines golden beaches, lush green mountains, and dramatic granite peaks rising right from the ocean.',
      'It is home to one of the largest urban rainforests on Earth, Tijuca National Park.',
    ],
  },
  {
    id: 'cape-town',
    name: 'Cape Town · South Africa',
    shortName: 'Cape Town',
    region: 'Western Cape, Africa',
    continent: 'Africa',
    category: 'cities',
    lat: capeTown?.[2] ?? -33.92,
    lon: capeTown?.[1] ?? 18.42,
    elevationLabel: 'Table Mountain Bay',
    captureRadiusKm: 540,
    xpReward: 100,
    badgeId: 'world-explorer',
    recommendedAircraft: 'cessna',
    facts: [
      'Table Mountain rises behind the city with a flat rocky top where clouds pour down like a tablecloth.',
      'Wild African penguins waddle right along the sandy beaches near Cape Town!',
    ],
  },
  {
    id: 'dubai-uae',
    name: 'Dubai · Arabian Gulf',
    shortName: 'Dubai',
    region: 'United Arab Emirates',
    continent: 'Asia',
    category: 'cities',
    lat: dubai?.[2] ?? 25.2,
    lon: dubai?.[1] ?? 55.27,
    elevationLabel: 'Desert coast · 5 m',
    captureRadiusKm: 480,
    xpReward: 100,
    badgeId: 'world-explorer',
    recommendedAircraft: 'fighter',
    facts: [
      'Dubai sits between golden desert dunes and bright turquoise water, home to the world’s tallest tower.',
      'Its palm-shaped coastal islands are so large you can easily recognize them from space!',
    ],
  },
  {
    id: 'cairo-nile',
    name: 'Cairo & Nile Delta',
    shortName: 'Cairo',
    region: 'Egypt, North Africa',
    continent: 'Africa',
    category: 'continents',
    lat: cairo?.[2] ?? 30.04,
    lon: cairo?.[1] ?? 31.24,
    elevationLabel: 'Nile River Valley',
    captureRadiusKm: 480,
    xpReward: 100,
    badgeId: 'world-explorer',
    recommendedAircraft: 'shuttle',
    facts: [
      'Seen from the Space Shuttle, the Nile River winds like a bright green ribbon across the golden Sahara.',
      'Its fan-shaped delta feeds millions of people where the river meets the Mediterranean Sea.',
    ],
  },
  {
    id: 'kathmandu',
    name: 'Kathmandu Valley',
    shortName: 'Kathmandu',
    region: 'Himalayan Foothills, Nepal',
    continent: 'Asia',
    category: 'continents',
    lat: kathmandu?.[2] ?? 27.72,
    lon: kathmandu?.[1] ?? 85.32,
    elevationLabel: '1,400 m bowl valley',
    captureRadiusKm: 460,
    xpReward: 100,
    badgeId: 'world-explorer',
    recommendedAircraft: 'helicopter',
    facts: [
      'Kathmandu sits inside a sunlit mountain valley surrounded by snow-covered Himalayan ridges.',
      'It is the bustling gateway for explorers heading toward Mount Everest.',
    ],
  },
];

export const QUEST_BY_ID: Record<string, FreeFlightQuestLandmark> = Object.fromEntries(
  FREE_FLIGHT_QUESTS.map((q) => [q.id, q])
);

export const STARTER_HUB_QUESTS = FREE_FLIGHT_QUESTS.filter((q) => q.starterHub);

export function getNextUndiscoveredQuest(
  discoveredIds: string[],
  currentQuestId?: string
): FreeFlightQuestLandmark {
  const discovered = new Set(discoveredIds);
  const startIdx = currentQuestId
    ? Math.max(0, FREE_FLIGHT_QUESTS.findIndex((q) => q.id === currentQuestId))
    : 0;
  for (let offset = 1; offset <= FREE_FLIGHT_QUESTS.length; offset++) {
    const candidate = FREE_FLIGHT_QUESTS[(startIdx + offset) % FREE_FLIGHT_QUESTS.length];
    if (!discovered.has(candidate.id)) return candidate;
  }
  return FREE_FLIGHT_QUESTS[(startIdx + 1) % FREE_FLIGHT_QUESTS.length];
}
