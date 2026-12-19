export interface RadialTimeZoneSector {
  utcOffset: number;
  centerLon: number;
  westEdgeLon: number;
  eastEdgeLon: number;
  label: string;
}

export interface ActualTimeZoneBoundary {
  id: string;
  kind: 'standard' | 'anomaly' | 'dateline';
  points: Array<[number, number]>; // [lon, lat]
}

export interface ActualTimeZoneCallout {
  id: string;
  label: string;
  sublabel: string;
  lon: number;
  lat: number;
  kind: 'standard' | 'anomaly' | 'dateline';
}

/**
 * 24 idealized 15° radial sectors centered at the North Pole (Flat-Earth Radial Solar Model).
 * Each hour offset h in [-11..+12] spans [h*15 - 7.5°, h*15 + 7.5°].
 */
export const RADIAL_TIME_ZONES: RadialTimeZoneSector[] = Array.from({ length: 24 }, (_, idx) => {
  const utcOffset = idx - 11; // -11 .. +12
  const centerLon = utcOffset * 15;
  const westEdgeLon = centerLon - 7.5;
  const eastEdgeLon = centerLon + 7.5;
  const label =
    utcOffset === 0
      ? 'UTC 0'
      : utcOffset === 12
        ? 'UTC±12'
        : utcOffset > 0
          ? `UTC+${utcOffset}`
          : `UTC−${Math.abs(utcOffset)}`;
  return {
    utcOffset,
    centerLon,
    westEdgeLon,
    eastEdgeLon,
    label,
  };
});

/**
 * Real-world political time-zone boundary polylines & anomalous single/half-hour zones
 * overlaid against the 15° radial solar model.
 */
export const ACTUAL_TIME_ZONE_BOUNDARIES: ActualTimeZoneBoundary[] = [
  // International Date Line (real zig-zag around Bering Strait, Aleutians, Kiribati +14, Fiji/Tonga +13, Chatham)
  {
    id: 'idl-main',
    kind: 'dateline',
    points: [
      [-168.9, 68.5],
      [-169.0, 65.5],
      [-172.0, 60.0],
      [172.0, 52.8],
      [179.9, 48.0],
      [179.9, 20.0],
      [-179.9, 5.5],
      [-160.0, 4.8], // Kiribati Line Islands (+14) massive eastward loop
      [-150.2, 2.2],
      [-150.2, -11.4],
      [-161.5, -11.5],
      [-172.5, -12.8], // Samoa (+13) vs American Samoa (-11)
      [-173.2, -21.8], // Tonga (+13)
      [-176.0, -32.0],
      [-175.0, -44.0], // Chatham (+12:45)
      [-179.8, -52.0],
      [-179.9, -78.0],
    ],
  },

  // China Unified UTC+8 (stretches from 73.5°E Xinjiang across 5 solar zones to 135°E Heilongjiang)
  {
    id: 'china-utc8',
    kind: 'anomaly',
    points: [
      [73.6, 39.5],
      [75.5, 42.0],
      [80.2, 45.0],
      [87.5, 49.0],
      [96.0, 44.5],
      [112.0, 45.0],
      [120.5, 52.8],
      [134.8, 48.2],
      [130.6, 42.6],
      [124.2, 40.0],
      [121.5, 31.2],
      [114.2, 22.3],
      [108.0, 21.5],
      [101.8, 21.4],
      [97.5, 24.5],
      [92.0, 27.6],
      [78.5, 32.5],
      [73.6, 39.5],
    ],
  },

  // Western Europe CET (UTC+1) expanded border: Spain/France shifted 1h ahead of solar UTC 0
  {
    id: 'cet-west',
    kind: 'anomaly',
    points: [
      [28.5, 71.0], // Norway Finnmark (+1)
      [20.8, 69.0],
      [24.0, 65.8], // Sweden/Finland (+1/+2 border)
      [19.2, 59.5],
      [18.0, 54.4],
      [14.2, 53.8],
      [7.2, 53.4],
      [3.3, 51.3],
      [1.8, 50.9], // English Channel separating UK (UTC 0) from France (UTC+1)
      [-4.8, 48.4],
      [-2.0, 43.4],
      [-9.3, 43.0], // Galicia Spain (solar -1 inside UTC+1!)
      [-7.2, 41.8], // Spain-Portugal border (Portugal stays UTC 0)
      [-7.4, 37.2],
      [-5.6, 36.0],
    ],
  },
  {
    id: 'cet-east',
    kind: 'standard',
    points: [
      [19.6, 54.3], // Poland-Russia/Lithuania
      [23.8, 53.2], // Poland-Belarus
      [22.6, 49.0], // Slovakia-Ukraine
      [22.9, 47.9], // Hungary-Romania (+1 / +2)
      [20.4, 45.2], // Serbia-Romania
      [22.3, 42.2], // North Macedonia-Bulgaria
      [20.1, 39.7], // Albania-Greece
    ],
  },
  {
    id: 'uk-ireland-utc0',
    kind: 'standard',
    points: [
      [-10.5, 51.5],
      [-10.2, 54.3],
      [-6.5, 58.6],
      [-1.0, 60.8],
      [1.8, 52.5],
      [-5.5, 50.0],
      [-10.5, 51.5],
    ],
  },

  // Iceland UTC 0 (sits at -24°W.. -14°W, 1.5h ahead of local solar time)
  {
    id: 'iceland-utc0',
    kind: 'anomaly',
    points: [
      [-24.5, 65.5],
      [-18.0, 66.6],
      [-13.5, 65.0],
      [-20.5, 63.4],
      [-24.5, 65.5],
    ],
  },

  // India IST (+5:30) & Nepal (+5:45) half/quarter-hour block
  {
    id: 'india-ist-530',
    kind: 'anomaly',
    points: [
      [74.0, 34.5],
      [78.5, 34.0],
      [80.8, 30.2],
      [88.1, 27.6],
      [97.2, 28.1],
      [94.2, 23.0],
      [89.0, 22.0],
      [85.2, 19.3],
      [77.5, 8.1],
      [72.8, 19.0],
      [68.2, 23.7],
      [71.0, 28.5],
      [74.0, 34.5],
    ],
  },

  // Iran (+3:30) & Afghanistan (+4:30)
  {
    id: 'iran-330',
    kind: 'anomaly',
    points: [
      [44.2, 39.4],
      [54.0, 37.5],
      [61.2, 35.6],
      [61.5, 25.3],
      [56.3, 27.1],
      [48.5, 30.0],
      [45.6, 34.2],
      [44.2, 39.4],
    ],
  },

  // Russia 11 Actual Zones (+3 Moscow westward expansion, +5 Urals, +6/+7/+8/+9/+10/+11/+12)
  {
    id: 'ru-moscow-3',
    kind: 'standard',
    points: [
      [30.8, 69.5], // Kola / Finland border
      [29.8, 61.5],
      [31.5, 55.0],
      [39.5, 47.0],
      [46.0, 44.0],
    ],
  },
  {
    id: 'ru-urals-5',
    kind: 'standard',
    points: [
      [60.0, 69.5],
      [59.0, 60.5],
      [57.5, 54.0],
      [53.5, 51.0],
      [50.0, 46.5],
    ],
  },
  {
    id: 'ru-omsk-kras-7',
    kind: 'standard',
    points: [
      [83.0, 73.0],
      [85.0, 61.5],
      [88.0, 53.0],
      [92.0, 50.0],
    ],
  },
  {
    id: 'ru-irkutsk-8',
    kind: 'standard',
    points: [
      [108.0, 76.0],
      [107.0, 62.0],
      [108.5, 52.0],
      [115.0, 49.8],
    ],
  },
  {
    id: 'ru-yakutsk-9',
    kind: 'standard',
    points: [
      [134.0, 71.5],
      [135.5, 62.5],
      [134.0, 54.5],
    ],
  },
  {
    id: 'ru-magadan-11',
    kind: 'standard',
    points: [
      [158.0, 69.0],
      [159.0, 61.5],
      [154.0, 59.0],
    ],
  },

  // North America Actual Zones (-5 EST, -6 CST, -7 MST, -8 PST, -9 AKST)
  {
    id: 'na-est-cst',
    kind: 'standard',
    points: [
      [-85.0, 52.0], // Ontario / Manitoba shift
      [-88.8, 48.2],
      [-87.6, 45.2], // Lake Michigan / Indiana zig-zag
      [-87.5, 41.7],
      [-87.9, 37.9],
      [-85.4, 34.8],
      [-85.0, 30.0],
    ],
  },
  {
    id: 'na-cst-mst',
    kind: 'standard',
    points: [
      [-102.0, 60.0],
      [-101.6, 49.0], // Saskatchewan anomaly (CST year-round)
      [-103.5, 46.5],
      [-104.0, 41.0],
      [-104.8, 32.0],
      [-104.0, 29.0],
      [-98.5, 22.0],
    ],
  },
  {
    id: 'na-mst-pst',
    kind: 'standard',
    points: [
      [-120.0, 60.0],
      [-117.0, 49.0],
      [-116.5, 45.5], // Idaho Panhandle
      [-114.2, 41.8], // Nevada/Utah
      [-114.6, 35.0],
      [-114.8, 32.5],
    ],
  },
  {
    id: 'na-akst-9',
    kind: 'standard',
    points: [
      [-141.0, 69.6],
      [-141.0, 60.2],
      [-130.0, 54.8],
    ],
  },

  // South America: Argentina (UTC-3 stretched far west into solar -4/-5) & Brazil/Andes
  {
    id: 'sa-argentina-utc3',
    kind: 'anomaly',
    points: [
      [-62.5, -22.2],
      [-67.5, -23.0],
      [-70.0, -32.0],
      [-71.8, -42.0],
      [-73.5, -50.5],
      [-68.0, -54.8],
      [-64.0, -42.0],
      [-57.5, -38.0],
      [-53.6, -26.0],
      [-62.5, -22.2],
    ],
  },
  {
    id: 'sa-brt-amt',
    kind: 'standard',
    points: [
      [-52.0, 4.0],
      [-55.0, -2.5],
      [-58.0, -10.0],
      [-57.8, -18.0],
      [-58.5, -25.0],
    ],
  },
  {
    id: 'sa-pet-amt',
    kind: 'standard',
    points: [
      [-69.5, -1.0],
      [-70.5, -7.0],
      [-69.0, -14.0],
      [-69.5, -18.0],
    ],
  },

  // Africa standard political zones (West/Central/East Africa)
  {
    id: 'af-west-central',
    kind: 'standard',
    points: [
      [8.5, 36.8],
      [11.8, 33.0],
      [14.5, 23.0],
      [15.8, 14.0],
      [13.5, 9.0],
      [9.5, 4.0],
    ],
  },
  {
    id: 'af-central-east',
    kind: 'standard',
    points: [
      [25.0, 31.6], // Egypt/Libya (+2)
      [25.0, 20.0],
      [23.8, 15.0],
      [28.5, 9.5],
      [30.5, 3.5],
      [29.5, -4.5],
      [29.8, -12.0],
      [33.0, -17.5],
      [32.8, -26.0],
    ],
  },

  // Australia: AWST (+8), ACST (+9:30 half-hour central belt), AEST (+10)
  {
    id: 'au-8-930',
    kind: 'anomaly',
    points: [
      [129.0, -14.8],
      [129.0, -31.7],
    ],
  },
  {
    id: 'au-930-10',
    kind: 'anomaly',
    points: [
      [138.0, -16.8],
      [138.0, -26.0],
      [141.0, -26.0],
      [141.0, -38.0],
    ],
  },
];

export const ACTUAL_TIME_ZONE_CALLOUTS: ActualTimeZoneCallout[] = [
  {
    id: 'cn',
    label: 'China UTC+8',
    sublabel: '1 zone across 5 solar belts',
    lon: 104.0,
    lat: 35.5,
    kind: 'anomaly',
  },
  {
    id: 'cet',
    label: 'CET UTC+1',
    sublabel: 'Spain → Poland (+1h west)',
    lon: 4.5,
    lat: 47.0,
    kind: 'anomaly',
  },
  {
    id: 'ist',
    label: 'India +5:30',
    sublabel: 'Half-hour (Nepal +5:45)',
    lon: 79.0,
    lat: 21.5,
    kind: 'anomaly',
  },
  {
    id: 'ir',
    label: 'Iran +3:30',
    sublabel: 'Half-hour offset',
    lon: 53.7,
    lat: 32.4,
    kind: 'anomaly',
  },
  {
    id: 'au930',
    label: 'AU +9:30',
    sublabel: 'Central half-hour',
    lon: 134.0,
    lat: -25.0,
    kind: 'anomaly',
  },
  {
    id: 'ar',
    label: 'Argentina −3',
    sublabel: 'Sits in solar −4/−5',
    lon: -64.5,
    lat: -36.5,
    kind: 'anomaly',
  },
  {
    id: 'is',
    label: 'Iceland 0',
    sublabel: 'Sits in solar −2',
    lon: -19.0,
    lat: 65.0,
    kind: 'anomaly',
  },
  {
    id: 'idl',
    label: 'Date Line +14/−12',
    sublabel: 'Kiribati bulge east',
    lon: -158.0,
    lat: 1.5,
    kind: 'dateline',
  },
  {
    id: 'ru',
    label: 'Russia +3..+12',
    sublabel: '11 political zones',
    lon: 90.0,
    lat: 62.0,
    kind: 'standard',
  },
  {
    id: 'us',
    label: 'N. America −5..−9',
    sublabel: 'Stepped state borders',
    lon: -97.0,
    lat: 41.0,
    kind: 'standard',
  },
];
