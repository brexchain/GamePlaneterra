export interface LidarArchaeologySite {
  id: string;
  name: string;
  region: string;
  lat: number;
  lon: number;
  alt: number;
  surveyYear: string;
  program: string;
  areaSurveyed: string;
  summary: string;
  findings: string[];
}

export const LIDAR_ARCHAEOLOGY_SITES: LidarArchaeologySite[] = [
  {
    id: 'lidar-caracol',
    name: 'Caracol Maya Metropolis',
    region: 'Chiquibul Forest, Belize',
    lat: 16.7639,
    lon: -89.1178,
    alt: 520,
    surveyYear: '2009 / 2013',
    program: 'NASA / NCALM Airborne LiDAR',
    areaSurveyed: '200 km² under 30 m broadleaf canopy',
    summary:
      'Penetrated dense rainforest canopy to reveal 200 km² of terraced fields, causeways (sacbeob), reservoirs, and previously unknown Maya urban wards.',
    findings: [
      'Continuous agricultural terracing spanning valley slopes between civic plazas.',
      'Elevated stone causeways (sacbeob) radiating up to 10 km from the Caana acropolis.',
      'Thousands of hidden house-mound groups and engineered hilltop water reservoirs.',
    ],
  },
  {
    id: 'lidar-tikal-mirador',
    name: 'Tikal & El Mirador Basin',
    region: 'Petén Biosphere, Guatemala',
    lat: 17.222,
    lon: -89.6237,
    alt: 280,
    surveyYear: '2018',
    program: 'PACUNAM / NCALM LiDAR Consortium',
    areaSurveyed: '2,144 km² multi-sector scan',
    summary:
      'Mapped 2,144 km² beneath Petén jungle, uncovering over 61,000 hidden Maya structures, defensive fortresses, raised wetlands, and inter-city highways.',
    findings: [
      '61,480 ancient Maya structures detected beneath unbroken rainforest foliage.',
      'A 9-meter-high earth-and-stone rampart and moat defending Tikal’s northern flank.',
      'Previously unknown seven-story pyramid concealed inside vegetation near Mundo Perdido.',
    ],
  },
  {
    id: 'lidar-angkor',
    name: 'Angkor & Mahendraparvata',
    region: 'Siem Reap, Cambodia',
    lat: 13.562,
    lon: 104.018,
    alt: 310,
    surveyYear: '2012 / 2015',
    program: 'KALC Airborne Laser Scanning',
    areaSurveyed: '1,910 km² Khmer heartland',
    summary:
      'Stripped dense tropical forest atop Phnom Kulen to expose the lost Khmer capital of Mahendraparvata, geometric urban grids, and hydraulic canals.',
    findings: [
      'Orthogonal city blocks, shrines, and sunken ponds forming the 9th-century capital of Mahendraparvata.',
      'Spiral geometric earthwork enclosures surrounding Angkor Wat’s outer moat.',
      'Complex baray reservoirs, dykes, and canal networks managing monsoon floodwaters.',
    ],
  },
  {
    id: 'lidar-upano',
    name: 'Upano Valley Garden Cities',
    region: 'Morona-Santiago, Ecuador',
    lat: -2.288,
    lon: -78.121,
    alt: 1180,
    surveyYear: '2024',
    program: 'CNRS / IGM Airborne LiDAR',
    areaSurveyed: '300 km² Andean-Amazon foothills',
    summary:
      'Discovered an unexpected 2,500-year-old Amazonian urban network of >6,000 rectangular earthen platforms linked by straight ceremonial roads.',
    findings: [
      'Over 6,000 rectangular earthen residential and ceremonial platforms across 15 settlements.',
      'Wide, ruler-straight sunken roads extending 10–25 km linking valleys without curving for terrain.',
      'Dense drained-field agricultural plots integrated between urban clusters.',
    ],
  },
  {
    id: 'lidar-casarabe',
    name: 'Casarabe Earthwork Mounds',
    region: 'Llanos de Moxos, Bolivia',
    lat: -14.88,
    lon: -64.45,
    alt: 162,
    surveyYear: '2022',
    program: 'DAI / Exeter Helicopter LiDAR',
    areaSurveyed: '200 km² seasonal savanna forest islands',
    summary:
      'Revealed pre-Columbian low-density urban centers with 22 m stepped earthen pyramids, hexagonal enclosures, reservoirs, and kilometers of raised causeways.',
    findings: [
      'Monumental 22-meter-tall conical earthen pyramids atop stepped civic platforms (500–1400 CE).',
      'Polygonal moats, ring ditches, and raised straight causeways spanning flooded savannas.',
      '26 hierarchical settlements connected across a planned regional landscape.',
    ],
  },
  {
    id: 'lidar-ciudad-blanca',
    name: 'Ciudad Blanca (Mosquitia)',
    region: 'La Mosquitia, Honduras',
    lat: 15.26,
    lon: -84.94,
    alt: 245,
    surveyYear: '2012',
    program: 'NCALM / Univ. of Houston LiDAR',
    areaSurveyed: '140 km² triple-canopy valley',
    summary:
      'Detected geometrically aligned plazas, earthen pyramids, and river terraces hidden under triple-canopy rainforest in eastern Honduras.',
    findings: [
      'Geometrically squared plazas, mounds, and an earthen pyramid along an untouched river valley.',
      'Artificial levees, canals, and terraced agricultural earthworks carved into hill flanks.',
      'Ceremonial stone caches later verified at ground level matching LiDAR elevation signatures.',
    ],
  },
  {
    id: 'lidar-cahokia',
    name: 'Cahokia & Emerald Acropolis',
    region: 'Illinois, USA',
    lat: 38.6551,
    lon: -90.0618,
    alt: 130,
    surveyYear: '2015–2019',
    program: 'USGS 3DEP High-Density LiDAR',
    areaSurveyed: '420 km² American Bottom floodplain',
    summary:
      'Sub-decimeter bare-earth laser scans exposed subtle eroded borrow pits, ritual avenues, and palisade alignments surrounding Monks Mound.',
    findings: [
      'Plowed-down ceremonial ridge-top mounds and sunken earth-borrow pits invisible to the eye.',
      'Lunar-aligned Emerald Acropolis shrine terraces 24 km east of Monks Mound.',
      'Stockade bastions and woodhenge solar-post pits mapped across the central precinct.',
    ],
  },
  {
    id: 'lidar-nan-madol',
    name: 'Nan Madol Basalt Islets',
    region: 'Pohnpei, Micronesia',
    lat: 6.8444,
    lon: 158.3358,
    alt: 18,
    surveyYear: '2017',
    program: 'USGS / Pacific Airborne LiDAR',
    areaSurveyed: '18 km² coastal lagoon & island interior',
    summary:
      'Mapped nearly 100 artificial megalithic basalt-log islets, mangrove-choked canals, and cultivated terrace systems across the coastal lagoon.',
    findings: [
      'Precise elevation profiles of ~100 coral-filled basalt-log platforms and Nandauwas tomb walls.',
      'Intertidal canal grid and seawall breakwaters previously hidden by dense mangrove growth.',
      'Inland agricultural terraces feeding the Saudeleur ceremonial lagoon capital.',
    ],
  },
  {
    id: 'lidar-stonehenge',
    name: 'Durrington Shafts & Cursus',
    region: 'Salisbury Plain, UK',
    lat: 51.1789,
    lon: -1.8262,
    alt: 102,
    surveyYear: '2014–2020',
    program: 'UK Environment Agency LiDAR + Geophysics',
    areaSurveyed: '12 km² chalk downland landscape',
    summary:
      'Combined sub-meter bare-earth elevation with magnetometry to trace Bronze Age barrows, Neolithic cursus ditches, and massive ritual shaft rings.',
    findings: [
      'Over 20 massive 10 m-wide Neolithic pits forming a 2 km circle around Durrington Walls.',
      'Subtle millimetric earthwork banks of the 3 km Greater Cursus and Bronze Age round barrows.',
      'Processional Avenue banks linking Stonehenge directly to the River Avon.',
    ],
  },
  {
    id: 'lidar-velikij-preslav',
    name: 'Bokoni Stone Terraces',
    region: 'Mpumalanga Escarpment, South Africa',
    lat: -25.49,
    lon: 30.36,
    alt: 1380,
    surveyYear: '2018',
    program: 'Wits / Airborne LiDAR Survey',
    areaSurveyed: '150 km² escarpment grasslands',
    summary:
      'Revealed sprawling centuries-old stone-walled agricultural terraces, sunken cattle tracks, and circular homesteads obscured by tall savanna scrub.',
    findings: [
      'Dense 150-year+ overgrown stone-walled homestead complexes across escarpment ridges.',
      'Sunken walled cattle-driving lanes threading cleanly between terraced crop fields.',
      'Over 4× more residential enclosures than prior aerial photography had detected.',
    ],
  },
];
