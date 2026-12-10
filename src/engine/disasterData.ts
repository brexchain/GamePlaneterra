import { ACTIVE_VOLCANOES, isNearRingOfFire } from '../data/disasters';
import { DisasterEvent } from '../types/earth';

const USGS_FEED_URL =
  'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_week.geojson';

interface UsgsFeature {
  id: string;
  properties: {
    mag: number | null;
    place: string | null;
    time: number | null;
    tsunami: number | null;
    url: string | null;
    title: string | null;
  };
  geometry: {
    coordinates: [number, number, number?]; // [lon, lat, depthKm]
  } | null;
}

interface UsgsResponse {
  features?: UsgsFeature[];
}

export function formatUtcDateTime(ms: number): string {
  const iso = new Date(ms).toISOString();
  return `${iso.slice(0, 10)} · ${iso.slice(11, 16)} UTC`;
}

export async function fetchLiveUsgsEarthquakes(): Promise<DisasterEvent[]> {
  const res = await fetch(USGS_FEED_URL);
  if (!res.ok) {
    throw new Error(`USGS feed returned HTTP ${res.status}`);
  }
  const data = (await res.json()) as UsgsResponse;
  const features = Array.isArray(data.features) ? data.features : [];

  const events: DisasterEvent[] = [];
  for (const f of features) {
    if (!f.geometry || !Array.isArray(f.geometry.coordinates) || f.geometry.coordinates.length < 2) {
      continue;
    }
    const [lon, lat, rawDepth] = f.geometry.coordinates;
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
    const mag = typeof f.properties.mag === 'number' && Number.isFinite(f.properties.mag)
      ? f.properties.mag
      : 4.5;
    const depthKm = typeof rawDepth === 'number' && Number.isFinite(rawDepth) ? Math.max(0, rawDepth) : 10;
    const timeMs = typeof f.properties.time === 'number' ? f.properties.time : Date.now();
    const place = f.properties.place?.trim() || `${lat.toFixed(2)}°, ${lon.toFixed(2)}°`;
    const tsunami = Boolean(f.properties.tsunami);
    const ringOfFire = isNearRingOfFire(lat, lon);
    const dateLabel = formatUtcDateTime(timeMs);

    events.push({
      id: `eq-${f.id}`,
      kind: 'earthquake',
      title: `M${mag.toFixed(1)} · ${place}`,
      place,
      lat,
      lon,
      timeMs,
      dateLabel,
      magnitude: mag,
      depthKm: Math.round(depthKm * 10) / 10,
      elevationM: null,
      tsunami,
      ringOfFire,
      statusText: `M${mag.toFixed(1)} · ${Math.round(depthKm)} km deep${tsunami ? ' · Tsunami Alert' : ''}`,
      url: f.properties.url ?? undefined,
    });
  }

  // Sort strongest / newest first and keep up to 110 real events for clean 3D rendering
  events.sort((a, b) => (b.magnitude ?? 0) - (a.magnitude ?? 0) || (b.timeMs ?? 0) - (a.timeMs ?? 0));
  return events.slice(0, 110);
}

export function getStaticVolcanoes(): DisasterEvent[] {
  return ACTIVE_VOLCANOES;
}
