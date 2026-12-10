import { WeatherCloudForm, WeatherPrecipKind, WeatherStationLive } from '../types/earth';

export interface WeatherStationSeed {
  id: string;
  name: string;
  region: string;
  lat: number;
  lon: number;
}

// 42 globally distributed atmospheric observation hubs spanning continents, ocean storm tracks,
// ITCZ tropics, Himalayas, jet stream corridors, and Antarctica
export const GLOBAL_WEATHER_STATIONS: WeatherStationSeed[] = [
  { id: 'wx-zurich', name: 'Zurich', region: 'Central Europe / Alps', lat: 47.37, lon: 8.54 },
  { id: 'wx-london', name: 'London', region: 'North Atlantic Rim', lat: 51.51, lon: -0.13 },
  { id: 'wx-reykjavik', name: 'Reykjavik', region: 'Icelandic Low', lat: 64.15, lon: -21.94 },
  { id: 'wx-madrid', name: 'Madrid', region: 'Iberian Plateau', lat: 40.42, lon: -3.7 },
  { id: 'wx-rome', name: 'Rome', region: 'Mediterranean', lat: 41.9, lon: 12.5 },
  { id: 'wx-oslo', name: 'Tromsø', region: 'Arctic Circle', lat: 69.65, lon: 18.96 },
  { id: 'wx-moscow', name: 'Moscow', region: 'Eurasian Plain', lat: 55.76, lon: 37.62 },
  { id: 'wx-cairo', name: 'Cairo', region: 'Eastern Sahara', lat: 30.04, lon: 31.24 },
  { id: 'wx-dubai', name: 'Dubai', region: 'Arabian Gulf', lat: 25.2, lon: 55.27 },
  { id: 'wx-nairobi', name: 'Nairobi', region: 'East African Highlands', lat: -1.29, lon: 36.82 },
  { id: 'wx-lagos', name: 'Lagos', region: 'Gulf of Guinea Monsoon', lat: 6.52, lon: 3.38 },
  { id: 'wx-capetown', name: 'Cape Town', region: 'Roaring Forties Cape', lat: -33.92, lon: 18.42 },
  { id: 'wx-mumbai', name: 'Mumbai', region: 'Arabian Sea Coast', lat: 19.08, lon: 72.88 },
  { id: 'wx-kathmandu', name: 'Kathmandu / Everest', region: 'Himalayan Ridge', lat: 27.9, lon: 86.8 },
  { id: 'wx-yakutsk', name: 'Yakutsk', region: 'Siberian High', lat: 62.03, lon: 129.73 },
  { id: 'wx-beijing', name: 'Beijing', region: 'North China Plain', lat: 39.9, lon: 116.4 },
  { id: 'wx-singapore', name: 'Singapore', region: 'ITCZ Equatorial Belt', lat: 1.35, lon: 103.82 },
  { id: 'wx-tokyo', name: 'Tokyo', region: 'Kuroshio / NW Pacific', lat: 35.68, lon: 139.69 },
  { id: 'wx-manila', name: 'Manila', region: 'Philippine Sea', lat: 14.6, lon: 120.98 },
  { id: 'wx-darwin', name: 'Darwin', region: 'Tropical North Australia', lat: -12.46, lon: 130.84 },
  { id: 'wx-perth', name: 'Perth', region: 'SW Indian Ocean', lat: -31.95, lon: 115.86 },
  { id: 'wx-sydney', name: 'Sydney', region: 'Tasman Sea Coast', lat: -33.87, lon: 151.21 },
  { id: 'wx-auckland', name: 'Auckland', region: 'SW Pacific Front', lat: -36.85, lon: 174.76 },
  { id: 'wx-honolulu', name: 'Honolulu', region: 'Central Pacific Trades', lat: 21.31, lon: -157.86 },
  { id: 'wx-anchorage', name: 'Anchorage', region: 'Gulf of Alaska Low', lat: 61.22, lon: -149.9 },
  { id: 'wx-vancouver', name: 'Vancouver', region: 'NE Pacific Storm Track', lat: 49.28, lon: -123.12 },
  { id: 'wx-denver', name: 'Denver', region: 'Rocky Mountain Front', lat: 39.74, lon: -104.99 },
  { id: 'wx-chicago', name: 'Chicago', region: 'Great Lakes', lat: 41.88, lon: -87.63 },
  { id: 'wx-newyork', name: 'New York', region: 'NW Atlantic Coast', lat: 40.71, lon: -74.01 },
  { id: 'wx-miami', name: 'Miami', region: 'Subtropical Atlantic', lat: 25.76, lon: -80.19 },
  { id: 'wx-mexico', name: 'Mexico City', region: 'Central Mexican Plateau', lat: 19.43, lon: -99.13 },
  { id: 'wx-bogota', name: 'Bogotá', region: 'Andes ITCZ', lat: 4.71, lon: -74.07 },
  { id: 'wx-manaus', name: 'Manaus', region: 'Amazon Basin Convection', lat: -3.12, lon: -60.02 },
  { id: 'wx-lima', name: 'Lima', region: 'Humboldt Coastal Stratus', lat: -12.05, lon: -77.04 },
  { id: 'wx-saopaulo', name: 'São Paulo', region: 'South Atlantic Convergence', lat: -23.55, lon: -46.63 },
  { id: 'wx-buenosaires', name: 'Buenos Aires', region: 'Río de la Plata', lat: -34.6, lon: -58.38 },
  { id: 'wx-ushuaia', name: 'Ushuaia', region: 'Drake Passage / Furious 50s', lat: -54.8, lon: -68.3 },
  { id: 'wx-azores', name: 'Ponta Delgada', region: 'Azores High (N. Atlantic)', lat: 37.74, lon: -25.67 },
  { id: 'wx-aleutians', name: 'Aleutian Low', region: 'North Pacific Storm Hub', lat: 52.8, lon: -173.2 },
  { id: 'wx-kerguelen', name: 'Kerguelen Islands', region: 'Southern Indian Storm Track', lat: -49.35, lon: 70.22 },
  { id: 'wx-mcmurdo', name: 'McMurdo Sound', region: 'Ross Ice Shelf (Antarctica)', lat: -77.85, lon: 166.67 },
  { id: 'wx-southpole', name: 'Amundsen-Scott', region: 'Antarctic Plateau', lat: -89.9, lon: 0.0 },
];

export function describeWmoCode(code: number): string {
  if (code === 0) return 'Clear Sky';
  if (code === 1) return 'Mainly Clear';
  if (code === 2) return 'Partly Cloudy';
  if (code === 3) return 'Overcast';
  if (code === 45 || code === 48) return 'Fog / Freezing Fog';
  if (code === 51) return 'Light Drizzle';
  if (code === 53 || code === 55) return 'Moderate / Dense Drizzle';
  if (code === 56 || code === 57) return 'Freezing Drizzle';
  if (code === 61) return 'Light Rain';
  if (code === 63) return 'Moderate Rain';
  if (code === 65) return 'Heavy Rain';
  if (code === 66 || code === 67) return 'Freezing Rain';
  if (code === 71) return 'Light Snow';
  if (code === 73) return 'Moderate Snowfall';
  if (code === 75 || code === 77) return 'Heavy Snow / Grains';
  if (code === 80) return 'Light Rain Showers';
  if (code === 81 || code === 82) return 'Rain Showers';
  if (code === 85 || code === 86) return 'Snow Showers';
  if (code === 95) return 'Thunderstorm';
  if (code === 96 || code === 99) return 'Thunderstorm + Hail';
  return 'Variable Sky';
}

export function classifyCloudsAndPrecip(c: {
  wmoCode: number;
  cloudTotal: number;
  cloudLow: number;
  cloudMid: number;
  cloudHigh: number;
  rainMm: number;
  snowCm: number;
  precipMm: number;
  tempC: number;
}): {
  cloudForm: WeatherCloudForm;
  cloudName: string;
  cloudCode: string;
  cloudBaseM: number;
  cloudTopM: number;
  precipKind: WeatherPrecipKind;
} {
  const code = c.wmoCode;

  // Determine precipitation classification first
  let precipKind: WeatherPrecipKind = 'none';
  if (code >= 95) {
    precipKind = 'thunderstorm';
  } else if (code === 71 || code === 85 || (c.snowCm > 0 && c.snowCm <= 0.4)) {
    precipKind = 'lightSnow';
  } else if (code === 73 || code === 75 || code === 77 || code === 86 || c.snowCm > 0.4) {
    precipKind = 'heavySnow';
  } else if (code === 51 || code === 53 || code === 55 || code === 56 || code === 57) {
    precipKind = 'drizzle';
  } else if (code === 61 || code === 80 || (c.rainMm > 0 && c.rainMm <= 2.5)) {
    precipKind = 'lightRain';
  } else if (code === 63 || code === 65 || code === 66 || code === 67 || code === 81 || code === 82 || c.rainMm > 2.5) {
    precipKind = 'heavyRain';
  } else if (c.precipMm > 0.05) {
    precipKind = c.tempC <= 0.5 ? 'lightSnow' : 'lightRain';
  }

  // Classify cloud genus + realistic base/top altitude (meters above local ground)
  if (code >= 95) {
    return {
      cloudForm: 'cumulonimbus',
      cloudName: 'Cumulonimbus',
      cloudCode: 'Cb',
      cloudBaseM: 950,
      cloudTopM: 12400,
      precipKind,
    };
  }

  if (code === 80 || code === 81 || code === 82 || code === 85 || code === 86) {
    return {
      cloudForm: 'cumulonimbus',
      cloudName: 'Towering Cumulus / Cumulonimbus',
      cloudCode: 'TCu / Cb',
      cloudBaseM: 1050,
      cloudTopM: 8800,
      precipKind,
    };
  }

  if (
    code === 61 ||
    code === 63 ||
    code === 65 ||
    code === 66 ||
    code === 67 ||
    code === 71 ||
    code === 73 ||
    code === 75 ||
    code === 77
  ) {
    return {
      cloudForm: 'nimbostratus',
      cloudName: 'Nimbostratus',
      cloudCode: 'Ns',
      cloudBaseM: 650,
      cloudTopM: 4300,
      precipKind,
    };
  }

  if (code === 45 || code === 48 || code === 51 || code === 53 || code === 55 || code === 56 || code === 57) {
    return {
      cloudForm: 'stratus',
      cloudName: code <= 48 ? 'Stratus / Ground Fog' : 'Stratus Nebulosus',
      cloudCode: 'St',
      cloudBaseM: code <= 48 ? 140 : 480,
      cloudTopM: 1450,
      precipKind,
    };
  }

  if (c.cloudHigh >= 32 && c.cloudLow < 22 && c.cloudMid < 28) {
    return {
      cloudForm: 'cirrus',
      cloudName: c.cloudHigh > 70 ? 'Cirrostratus' : 'Cirrus',
      cloudCode: c.cloudHigh > 70 ? 'Cs' : 'Ci',
      cloudBaseM: 7400,
      cloudTopM: 11600,
      precipKind,
    };
  }

  if (c.cloudMid >= 42 && c.cloudLow < 32) {
    return {
      cloudForm: 'altostratus',
      cloudName: c.cloudMid > 72 ? 'Altostratus' : 'Altocumulus',
      cloudCode: c.cloudMid > 72 ? 'As' : 'Ac',
      cloudBaseM: 2800,
      cloudTopM: 5600,
      precipKind,
    };
  }

  if (c.cloudLow >= 72) {
    return {
      cloudForm: 'stratus',
      cloudName: 'Stratocumulus / Stratus',
      cloudCode: 'Sc / St',
      cloudBaseM: 750,
      cloudTopM: 2150,
      precipKind,
    };
  }

  if (c.cloudLow >= 18 || c.cloudTotal >= 25) {
    return {
      cloudForm: 'cumulus',
      cloudName: c.cloudLow >= 48 ? 'Cumulus Mediocris' : 'Cumulus Humilis',
      cloudCode: 'Cu',
      cloudBaseM: 1150,
      cloudTopM: 2950,
      precipKind,
    };
  }

  if (c.cloudHigh >= 12 || c.cloudMid >= 12) {
    return {
      cloudForm: 'cirrus',
      cloudName: 'Fair-Weather Cirrus',
      cloudCode: 'Ci',
      cloudBaseM: 8200,
      cloudTopM: 11200,
      precipKind,
    };
  }

  return {
    cloudForm: 'clear',
    cloudName: 'Clear Sky',
    cloudCode: 'SKC',
    cloudBaseM: 0,
    cloudTopM: 0,
    precipKind,
  };
}

interface OpenMeteoItem {
  latitude: number;
  longitude: number;
  elevation?: number;
  current?: {
    time?: string;
    temperature_2m?: number;
    relative_humidity_2m?: number;
    precipitation?: number;
    rain?: number;
    snowfall?: number;
    weather_code?: number;
    cloud_cover?: number;
    cloud_cover_low?: number;
    cloud_cover_mid?: number;
    cloud_cover_high?: number;
    wind_speed_10m?: number;
    wind_direction_10m?: number;
    wind_speed_80m?: number;
    wind_direction_80m?: number;
    surface_pressure?: number;
  };
}

const CURRENT_WEATHER_FIELDS = [
  'temperature_2m',
  'relative_humidity_2m',
  'precipitation',
  'rain',
  'snowfall',
  'weather_code',
  'cloud_cover',
  'cloud_cover_low',
  'cloud_cover_mid',
  'cloud_cover_high',
  'wind_speed_10m',
  'wind_direction_10m',
  'wind_speed_80m',
  'wind_direction_80m',
  'surface_pressure',
].join(',');

function mapOpenMeteoItem(
  seed: WeatherStationSeed,
  item: OpenMeteoItem
): WeatherStationLive {
  const cur = item.current ?? {};
  const tempC = cur.temperature_2m ?? 15;
  const humidityPct = cur.relative_humidity_2m ?? 60;
  const precipMm = cur.precipitation ?? 0;
  const rainMm = cur.rain ?? 0;
  const snowCm = cur.snowfall ?? 0;
  const wmoCode = cur.weather_code ?? 0;
  const cloudTotalPct = cur.cloud_cover ?? 0;
  const cloudLowPct = cur.cloud_cover_low ?? 0;
  const cloudMidPct = cur.cloud_cover_mid ?? 0;
  const cloudHighPct = cur.cloud_cover_high ?? 0;
  const windKmh = cur.wind_speed_10m ?? 12;
  const windDirDeg = cur.wind_direction_10m ?? 260;
  const wind80mKmh = cur.wind_speed_80m ?? windKmh * 1.25;
  const wind80mDirDeg = cur.wind_direction_80m ?? windDirDeg;
  const pressureHpa = cur.surface_pressure ?? 1013;

  const classified = classifyCloudsAndPrecip({
    wmoCode,
    cloudTotal: cloudTotalPct,
    cloudLow: cloudLowPct,
    cloudMid: cloudMidPct,
    cloudHigh: cloudHighPct,
    rainMm,
    snowCm,
    precipMm,
    tempC,
  });

  return {
    id: seed.id,
    name: seed.name,
    region: seed.region,
    lat: seed.lat,
    lon: seed.lon,
    elevationM: Math.round(item.elevation ?? 0),
    tempC,
    humidityPct,
    pressureHpa,
    windKmh,
    windDirDeg,
    wind80mKmh,
    wind80mDirDeg,
    cloudTotalPct,
    cloudLowPct,
    cloudMidPct,
    cloudHighPct,
    precipMm,
    rainMm,
    snowCm,
    wmoCode,
    wmoLabel: describeWmoCode(wmoCode),
    ...classified,
  };
}

export async function fetchGlobalLiveWeather(): Promise<{
  stations: WeatherStationLive[];
  fetchedAtIso: string;
}> {
  const lats = GLOBAL_WEATHER_STATIONS.map((s) => s.lat.toFixed(3)).join(',');
  const lons = GLOBAL_WEATHER_STATIONS.map((s) => s.lon.toFixed(3)).join(',');
  const params = new URLSearchParams({
    latitude: lats,
    longitude: lons,
    current: CURRENT_WEATHER_FIELDS,
    forecast_days: '1',
  });

  const resp = await fetch(`https://api.open-meteo.com/v1/forecast?${params.toString()}`);
  if (!resp.ok) {
    throw new Error(`Open-Meteo HTTP ${resp.status}`);
  }
  const json = (await resp.json()) as OpenMeteoItem | OpenMeteoItem[];
  const arr = Array.isArray(json) ? json : [json];

  const stations: WeatherStationLive[] = GLOBAL_WEATHER_STATIONS.map((seed, idx) =>
    mapOpenMeteoItem(seed, arr[idx] ?? {})
  );

  return {
    stations,
    fetchedAtIso: new Date().toISOString(),
  };
}

export async function fetchPointLiveWeather(
  id: string,
  name: string,
  region: string,
  lat: number,
  lon: number
): Promise<WeatherStationLive> {
  const params = new URLSearchParams({
    latitude: lat.toFixed(3),
    longitude: lon.toFixed(3),
    current: CURRENT_WEATHER_FIELDS,
    forecast_days: '1',
  });
  const resp = await fetch(`https://api.open-meteo.com/v1/forecast?${params.toString()}`);
  if (!resp.ok) {
    throw new Error(`Open-Meteo HTTP ${resp.status}`);
  }
  const json = (await resp.json()) as OpenMeteoItem;
  return mapOpenMeteoItem({ id, name, region, lat, lon }, json);
}
