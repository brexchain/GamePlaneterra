import {
  LocalFeaturePoint,
  LocalSavedAreaMeta,
  LocalWaterway,
} from '../types/earth';
import { haversineKm } from './astronomy';

export interface GlobalDemCacheRecord {
  id: 'merc-z3';
  merc: Float32Array;
  avN: number;
  avS: number;
  savedAtIso: string;
}

export interface LocalGroundPackRecord {
  key: string;
  label: string;
  centerLat: number;
  centerLon: number;
  radiusKm: number;
  resolutionM: number;
  minAltM: number;
  maxAltM: number;
  gridSize: number;
  elev: Float32Array;
  valleyFlow: Float32Array;
  features: LocalFeaturePoint[];
  waterways: LocalWaterway[];
  savedAtIso: string;
  pinnedOffline: boolean;
}

const DB_NAME = 'earth-disk-offline-db';
const DB_VERSION = 1;
const STORE_GLOBAL = 'globalDem';
const STORE_LOCAL = 'localPacks';

let dbPromise: Promise<IDBDatabase | null> | null = null;

function openOfflineDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_GLOBAL)) {
          db.createObjectStore(STORE_GLOBAL, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORE_LOCAL)) {
          db.createObjectStore(STORE_LOCAL, { keyPath: 'key' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return dbPromise;
}

export function localPackKey(lat: number, lon: number): string {
  const latBin = (Math.round(lat / 0.04) * 0.04).toFixed(2);
  const lonBin = (Math.round(lon / 0.04) * 0.04).toFixed(2);
  return `loc:${latBin},${lonBin}`;
}

export async function saveGlobalDemCache(
  merc: Float32Array,
  avN: number,
  avS: number
): Promise<void> {
  const db = await openOfflineDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_GLOBAL, 'readwrite');
      const store = tx.objectStore(STORE_GLOBAL);
      const record: GlobalDemCacheRecord = {
        id: 'merc-z3',
        merc,
        avN,
        avS,
        savedAtIso: new Date().toISOString(),
      };
      store.delete('merc-z4');
      store.put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function loadGlobalDemCache(): Promise<GlobalDemCacheRecord | null> {
  const db = await Promise.race([
    openOfflineDb(),
    new Promise<null>((resolve) => window.setTimeout(() => resolve(null), 2500)),
  ]);
  if (!db) return null;
  return new Promise((resolve) => {
    let settled = false;
    const finish = (val: GlobalDemCacheRecord | null) => {
      if (settled) return;
      settled = true;
      resolve(val);
    };
    const timer = window.setTimeout(() => finish(null), 3000);
    try {
      const tx = db.transaction(STORE_GLOBAL, 'readonly');
      const store = tx.objectStore(STORE_GLOBAL);
      const req = store.get('merc-z3');
      req.onsuccess = () => {
        window.clearTimeout(timer);
        const res = req.result as GlobalDemCacheRecord | undefined;
        finish(res && res.merc instanceof Float32Array ? res : null);
      };
      req.onerror = () => {
        window.clearTimeout(timer);
        finish(null);
      };
    } catch {
      window.clearTimeout(timer);
      finish(null);
    }
  });
}

export async function saveLocalPack(pack: LocalGroundPackRecord): Promise<void> {
  const db = await openOfflineDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_LOCAL, 'readwrite');
      const store = tx.objectStore(STORE_LOCAL);
      store.put(pack);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function loadLocalPackByKey(key: string): Promise<LocalGroundPackRecord | null> {
  const db = await openOfflineDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_LOCAL, 'readonly');
      const store = tx.objectStore(STORE_LOCAL);
      const req = store.get(key);
      req.onsuccess = () => resolve((req.result as LocalGroundPackRecord | undefined) ?? null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function loadNearestLocalPack(
  lat: number,
  lon: number,
  maxDistKm = 5.5
): Promise<LocalGroundPackRecord | null> {
  const exact = await loadLocalPackByKey(localPackKey(lat, lon));
  if (exact) return exact;

  const db = await openOfflineDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_LOCAL, 'readonly');
      const store = tx.objectStore(STORE_LOCAL);
      const req = store.getAll();
      req.onsuccess = () => {
        const all = (req.result as LocalGroundPackRecord[]) ?? [];
        let best: LocalGroundPackRecord | null = null;
        let bestKm = maxDistKm;
        for (const p of all) {
          const d = haversineKm(lat, lon, p.centerLat, p.centerLon);
          if (d <= bestKm) {
            bestKm = d;
            best = p;
          }
        }
        resolve(best);
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function listSavedLocalPacks(): Promise<LocalSavedAreaMeta[]> {
  const db = await openOfflineDb();
  if (!db) return [];
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_LOCAL, 'readonly');
      const store = tx.objectStore(STORE_LOCAL);
      const req = store.getAll();
      req.onsuccess = () => {
        const all = (req.result as LocalGroundPackRecord[]) ?? [];
        const sorted = [...all].sort(
          (a, b) => new Date(b.savedAtIso).getTime() - new Date(a.savedAtIso).getTime()
        );
        resolve(
          sorted.map((p) => ({
            key: p.key,
            label: p.label,
            lat: p.centerLat,
            lon: p.centerLon,
            savedAtIso: p.savedAtIso,
            featureCount: p.features.length + p.waterways.length,
            pinnedOffline: Boolean(p.pinnedOffline),
          }))
        );
      };
      req.onerror = () => resolve([]);
    } catch {
      resolve([]);
    }
  });
}

export async function deleteLocalPack(key: string): Promise<void> {
  const db = await openOfflineDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_LOCAL, 'readwrite');
      const store = tx.objectStore(STORE_LOCAL);
      store.delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}
