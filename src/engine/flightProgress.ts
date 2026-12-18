import { FREE_FLIGHT_AIRCRAFT, QUEST_BY_ID } from '../data/flightCatalog';
import {
  FreeFlightAircraftId,
  FreeFlightBadgeId,
  FreeFlightProgress,
  FreeFlightQuestLandmark,
} from '../types/earth';

const STORAGE_KEY = 'gtairoplane_progress_v1';

const VALID_AIRCRAFT = new Set<FreeFlightAircraftId>(FREE_FLIGHT_AIRCRAFT.map((a) => a.id));

export function createDefaultProgress(): FreeFlightProgress {
  return {
    xp: 0,
    discoveredIds: [],
    unlockedBadgeIds: [],
    usedAircraftIds: ['cessna'],
    usedBellyCam: false,
    maxSpeedKmh: 0,
    maxAltKm: 0,
    activeQuestId: 'union-glacier',
    selectedAircraftId: 'cessna',
    muted: false,
  };
}

export function loadFreeFlightProgress(): FreeFlightProgress {
  const base = createDefaultProgress();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<FreeFlightProgress>;
    const aircraft =
      parsed.selectedAircraftId && VALID_AIRCRAFT.has(parsed.selectedAircraftId)
        ? parsed.selectedAircraftId
        : base.selectedAircraftId;
    const quest =
      parsed.activeQuestId && QUEST_BY_ID[parsed.activeQuestId]
        ? parsed.activeQuestId
        : base.activeQuestId;
    const usedAircraft = Array.isArray(parsed.usedAircraftIds)
      ? Array.from(
          new Set(parsed.usedAircraftIds.filter((id): id is FreeFlightAircraftId => VALID_AIRCRAFT.has(id)))
        )
      : [aircraft];
    return {
      xp: typeof parsed.xp === 'number' && Number.isFinite(parsed.xp) ? Math.max(0, Math.round(parsed.xp)) : 0,
      discoveredIds: Array.isArray(parsed.discoveredIds)
        ? Array.from(new Set(parsed.discoveredIds.filter((id): id is string => typeof id === 'string')))
        : [],
      unlockedBadgeIds: Array.isArray(parsed.unlockedBadgeIds)
        ? Array.from(
            new Set(parsed.unlockedBadgeIds.filter((id): id is FreeFlightBadgeId => typeof id === 'string'))
          )
        : [],
      usedAircraftIds: usedAircraft.length > 0 ? usedAircraft : [aircraft],
      usedBellyCam: Boolean(parsed.usedBellyCam),
      maxSpeedKmh: typeof parsed.maxSpeedKmh === 'number' ? Math.max(0, parsed.maxSpeedKmh) : 0,
      maxAltKm: typeof parsed.maxAltKm === 'number' ? Math.max(0, parsed.maxAltKm) : 0,
      activeQuestId: quest,
      selectedAircraftId: aircraft,
      muted: Boolean(parsed.muted),
    };
  } catch {
    return base;
  }
}

export function saveFreeFlightProgress(progress: FreeFlightProgress): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota / private mode errors
  }
}

function addBadgeIfMissing(
  progress: FreeFlightProgress,
  badgeId: FreeFlightBadgeId,
  newlyUnlocked: FreeFlightBadgeId[]
): void {
  if (!progress.unlockedBadgeIds.includes(badgeId)) {
    progress.unlockedBadgeIds.push(badgeId);
    newlyUnlocked.push(badgeId);
  }
}

export function recordAircraftUsed(
  progress: FreeFlightProgress,
  aircraftId: FreeFlightAircraftId
): FreeFlightBadgeId[] {
  const newlyUnlocked: FreeFlightBadgeId[] = [];
  progress.selectedAircraftId = aircraftId;
  if (!progress.usedAircraftIds.includes(aircraftId)) {
    progress.usedAircraftIds.push(aircraftId);
  }
  if (progress.usedAircraftIds.length >= FREE_FLIGHT_AIRCRAFT.length) {
    addBadgeIfMissing(progress, 'master-aviator', newlyUnlocked);
  }
  saveFreeFlightProgress(progress);
  return newlyUnlocked;
}

export function recordBellyCamUsed(progress: FreeFlightProgress): FreeFlightBadgeId[] {
  const newlyUnlocked: FreeFlightBadgeId[] = [];
  if (!progress.usedBellyCam) {
    progress.usedBellyCam = true;
    addBadgeIfMissing(progress, 'slow-sightseer', newlyUnlocked);
    saveFreeFlightProgress(progress);
  }
  return newlyUnlocked;
}

export function recordFlightTelemetryMilestones(
  progress: FreeFlightProgress,
  speedKmh: number,
  altKm: number
): FreeFlightBadgeId[] {
  const newlyUnlocked: FreeFlightBadgeId[] = [];
  let changed = false;
  if (speedKmh > progress.maxSpeedKmh) {
    progress.maxSpeedKmh = speedKmh;
    changed = true;
  }
  if (altKm > progress.maxAltKm) {
    progress.maxAltKm = altKm;
    changed = true;
  }
  if (speedKmh >= 2500) {
    addBadgeIfMissing(progress, 'speed-demon', newlyUnlocked);
  }
  if (altKm >= 60) {
    addBadgeIfMissing(progress, 'space-cadet', newlyUnlocked);
  }
  if (changed || newlyUnlocked.length > 0) {
    saveFreeFlightProgress(progress);
  }
  return newlyUnlocked;
}

export function recordLandmarkDiscovery(
  progress: FreeFlightProgress,
  landmark: FreeFlightQuestLandmark
): { isNew: boolean; xpGained: number; newlyUnlockedBadges: FreeFlightBadgeId[] } {
  const newlyUnlockedBadges: FreeFlightBadgeId[] = [];
  const isNew = !progress.discoveredIds.includes(landmark.id);
  let xpGained = 0;

  if (isNew) {
    progress.discoveredIds.push(landmark.id);
    xpGained = landmark.xpReward;
    progress.xp += xpGained;
    addBadgeIfMissing(progress, landmark.badgeId, newlyUnlockedBadges);
    saveFreeFlightProgress(progress);
  }

  return { isNew, xpGained, newlyUnlockedBadges };
}
