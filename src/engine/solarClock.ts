import { WORLD_CITY_POPULATIONS } from '../data/worldGeography';
import { RAD_DEG, haversineKm, normLon } from './astronomy';

export interface SubsolarClockInfo {
  placeLabel: string;
  countryOrBasin: string;
  flag: string;
  utcOffsetHours: number;
  utcZoneLabel: string;
  groundSpeedKmh: number;
  equatorSpeedKmh: number;
  latStr: string;
  lonStr: string;
}

export interface LocalUserClockInfo {
  timeStr: string;
  tzShort: string;
  utcOffsetLabel: string;
}

interface LandAnchor {
  name: string;
  country: string;
  flag: string;
  lat: number;
  lon: number;
  radiusKm: number;
}

const TROPICAL_LAND_ANCHORS: ReadonlyArray<LandAnchor> = [
  { name: 'Central Brazil', country: 'Brazil', flag: '🇧🇷', lat: -12.5, lon: -50.5, radiusKm: 1350 },
  { name: 'Amazon Basin', country: 'Brazil', flag: '🇧🇷', lat: -4.0, lon: -61.5, radiusKm: 1050 },
  { name: 'Northeast Brazil', country: 'Brazil', flag: '🇧🇷', lat: -8.5, lon: -39.5, radiusKm: 750 },
  { name: 'Andes / Peru', country: 'Peru', flag: '🇵🇪', lat: -10.5, lon: -74.5, radiusKm: 750 },
  { name: 'Gran Chaco / Paraguay', country: 'Paraguay', flag: '🇵🇾', lat: -22.5, lon: -59.5, radiusKm: 750 },
  { name: 'Colombia / Venezuela', country: 'Colombia', flag: '🇨🇴', lat: 5.5, lon: -70.0, radiusKm: 800 },
  { name: 'Central Mexico', country: 'Mexico', flag: '🇲🇽', lat: 21.0, lon: -101.5, radiusKm: 800 },
  { name: 'Sahara / West Africa', country: 'Mali', flag: '🇲🇱', lat: 18.0, lon: -3.0, radiusKm: 1250 },
  { name: 'Sahel / Chad', country: 'Chad', flag: '🇹🇩', lat: 14.5, lon: 18.5, radiusKm: 1100 },
  { name: 'Congo Basin', country: 'DR Congo', flag: '🇨🇩', lat: -2.0, lon: 22.0, radiusKm: 1050 },
  { name: 'Southern Africa', country: 'Namibia', flag: '🇳🇦', lat: -21.5, lon: 19.5, radiusKm: 1050 },
  { name: 'East Africa', country: 'Tanzania', flag: '🇹🇿', lat: -5.5, lon: 35.5, radiusKm: 900 },
  { name: 'Madagascar', country: 'Madagascar', flag: '🇲🇬', lat: -19.0, lon: 46.5, radiusKm: 550 },
  { name: 'Arabian Peninsula', country: 'Saudi Arabia', flag: '🇸🇦', lat: 22.0, lon: 46.5, radiusKm: 950 },
  { name: 'Central India', country: 'India', flag: '🇮🇳', lat: 21.0, lon: 79.0, radiusKm: 950 },
  { name: 'Indochina', country: 'Thailand', flag: '🇹🇭', lat: 15.5, lon: 102.5, radiusKm: 750 },
  { name: 'Borneo / Indonesia', country: 'Indonesia', flag: '🇮🇩', lat: -1.5, lon: 114.5, radiusKm: 950 },
  { name: 'Northern Australia', country: 'Australia', flag: '🇦🇺', lat: -20.5, lon: 133.5, radiusKm: 1250 },
];

export function formatUtcOffsetLabel(offsetHours: number): string {
  const rounded = Math.round(offsetHours);
  if (rounded === 0) return 'UTC 0';
  if (rounded === 12 || rounded === -12) return 'UTC±12';
  return rounded > 0 ? `UTC+${rounded}` : `UTC−${Math.abs(rounded)}`;
}

function classifyOceanBasin(lon: number, lat: number): { label: string; short: string } {
  if (lon >= 20 && lon <= 118 && lat <= 25) {
    return { label: 'the Indian Ocean', short: 'Indian Ocean' };
  }
  if (lon > -70 && lon < 20) {
    return lat >= 0
      ? { label: 'the North Atlantic Ocean', short: 'North Atlantic' }
      : { label: 'the South Atlantic Ocean', short: 'South Atlantic' };
  }
  return lat >= 0
    ? { label: 'the North Pacific Ocean', short: 'North Pacific' }
    : { label: 'the South Pacific Ocean', short: 'South Pacific' };
}

export function describeSubsolarClock(sunLonDeg: number, sunLatDeg: number): SubsolarClockInfo {
  const lon = normLon(sunLonDeg);
  const lat = Math.max(-24, Math.min(24, sunLatDeg));

  const rawOffset = Math.round(lon / 15);
  const utcOffsetHours = rawOffset <= -12 ? 12 : rawOffset;
  const utcZoneLabel = formatUtcOffsetLabel(utcOffsetHours);

  const equatorSpeedKmh = 1670;
  const groundSpeedKmh = Math.round(1669.8 * Math.cos(lat * RAD_DEG));

  const latStr = `${Math.abs(lat).toFixed(1)}°${lat >= 0 ? 'N' : 'S'}`;
  const lonStr = `${Math.abs(lon).toFixed(1)}°${lon >= 0 ? 'E' : 'W'}`;

  let bestCityDist = Infinity;
  let bestCityCountry = '';
  let bestCityName = '';
  let bestCityFlag = '';

  for (const c of WORLD_CITY_POPULATIONS) {
    const d = haversineKm(lat, lon, c.lat, c.lon);
    if (d < bestCityDist) {
      bestCityDist = d;
      bestCityCountry = c.country;
      bestCityName = c.name;
      bestCityFlag = c.flag;
    }
  }

  let bestAnchorDist = Infinity;
  let bestAnchor: LandAnchor | null = null;
  for (const a of TROPICAL_LAND_ANCHORS) {
    const d = haversineKm(lat, lon, a.lat, a.lon);
    if (d <= a.radiusKm && d < bestAnchorDist) {
      bestAnchorDist = d;
      bestAnchor = a;
    }
  }

  let placeLabel: string;
  let countryOrBasin: string;
  let flag = '☀️';

  if (bestCityDist <= 550) {
    placeLabel = `${bestCityCountry} (near ${bestCityName})`;
    countryOrBasin = bestCityCountry;
    flag = bestCityFlag || '☀️';
  } else if (bestAnchor) {
    placeLabel =
      bestCityDist <= 950 && bestCityCountry === bestAnchor.country
        ? `${bestAnchor.country} (near ${bestCityName})`
        : bestAnchor.name === bestAnchor.country
          ? bestAnchor.country
          : `${bestAnchor.country} (${bestAnchor.name})`;
    countryOrBasin = bestAnchor.country;
    flag = bestAnchor.flag;
  } else if (bestCityDist <= 950) {
    placeLabel = bestCityCountry;
    countryOrBasin = bestCityCountry;
    flag = bestCityFlag || '☀️';
  } else {
    const ocean = classifyOceanBasin(lon, lat);
    placeLabel = ocean.label;
    countryOrBasin = ocean.short;
    flag = '🌊';
  }

  return {
    placeLabel,
    countryOrBasin,
    flag,
    utcOffsetHours,
    utcZoneLabel,
    groundSpeedKmh,
    equatorSpeedKmh,
    latStr,
    lonStr,
  };
}

export function describeSublunarClock(moonLonDeg: number, moonLatDeg: number): SubsolarClockInfo {
  const lon = normLon(moonLonDeg);
  const lat = Math.max(-30, Math.min(30, moonLatDeg));

  const rawOffset = Math.round(lon / 15);
  const utcOffsetHours = rawOffset <= -12 ? 12 : rawOffset;
  const utcZoneLabel = formatUtcOffsetLabel(utcOffsetHours);
  const groundSpeedKmh = Math.round(1609.4 * Math.cos(lat * RAD_DEG));

  const latStr = `${Math.abs(lat).toFixed(1)}°${lat >= 0 ? 'N' : 'S'}`;
  const lonStr = `${Math.abs(lon).toFixed(1)}°${lon >= 0 ? 'E' : 'W'}`;

  let bestCityDist = Infinity;
  let bestCityCountry = '';
  let bestCityName = '';
  let bestCityFlag = '';

  for (const c of WORLD_CITY_POPULATIONS) {
    const d = haversineKm(lat, lon, c.lat, c.lon);
    if (d < bestCityDist) {
      bestCityDist = d;
      bestCityCountry = c.country;
      bestCityName = c.name;
      bestCityFlag = c.flag;
    }
  }

  let bestAnchorDist = Infinity;
  let bestAnchor: LandAnchor | null = null;
  for (const a of TROPICAL_LAND_ANCHORS) {
    const d = haversineKm(lat, lon, a.lat, a.lon);
    if (d <= a.radiusKm + 250 && d < bestAnchorDist) {
      bestAnchorDist = d;
      bestAnchor = a;
    }
  }

  let placeLabel: string;
  let countryOrBasin: string;
  let flag = '🌙';

  if (bestCityDist <= 600) {
    placeLabel = `${bestCityCountry} (near ${bestCityName})`;
    countryOrBasin = bestCityCountry;
    flag = bestCityFlag || '🌙';
  } else if (bestAnchor) {
    placeLabel =
      bestCityDist <= 950 && bestCityCountry === bestAnchor.country
        ? `${bestAnchor.country} (near ${bestCityName})`
        : bestAnchor.name === bestAnchor.country
          ? bestAnchor.country
          : `${bestAnchor.country} (${bestAnchor.name})`;
    countryOrBasin = bestAnchor.country;
    flag = bestAnchor.flag;
  } else if (bestCityDist <= 1050) {
    placeLabel = bestCityCountry;
    countryOrBasin = bestCityCountry;
    flag = bestCityFlag || '🌙';
  } else {
    const ocean = classifyOceanBasin(lon, lat);
    placeLabel = ocean.label;
    countryOrBasin = ocean.short;
    flag = '🌊';
  }

  return {
    placeLabel,
    countryOrBasin,
    flag,
    utcOffsetHours,
    utcZoneLabel,
    groundSpeedKmh,
    equatorSpeedKmh: 1609,
    latStr,
    lonStr,
  };
}

export function getUserLocalClockSummary(nowMs = Date.now()): LocalUserClockInfo {
  const d = new Date(nowMs);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const timeStr = `${hh}:${mm}`;

  const offsetMin = -d.getTimezoneOffset();
  const sign = offsetMin >= 0 ? '+' : '−';
  const absMin = Math.abs(offsetMin);
  const oh = Math.floor(absMin / 60);
  const om = absMin % 60;
  const utcOffsetLabel =
    offsetMin === 0
      ? 'UTC 0'
      : om === 0
        ? `UTC${sign}${oh}`
        : `UTC${sign}${oh}:${String(om).padStart(2, '0')}`;

  let tzShort = 'Local';
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz) {
      const seg = tz.split('/').pop() ?? tz;
      tzShort = seg.replace(/_/g, ' ');
    }
  } catch {
    // Fallback to Local
  }

  return {
    timeStr,
    tzShort,
    utcOffsetLabel,
  };
}
