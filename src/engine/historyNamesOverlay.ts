import * as THREE from 'three';
import { HISTORICAL_NAMES, HistoricalNameEntry } from '../data/historicalNames';
import { DISK_RAD, morphNormal, morphPos } from './astronomy';

export interface HistoryNamesOverlay {
  group: THREE.Group;
  setVisible: (visible: boolean) => void;
  update: (
    gK: number,
    gY: number,
    camera: THREE.PerspectiveCamera,
    diskMatrixWorld: THREE.Matrix4,
    winW: number,
    winH: number,
    underside: boolean
  ) => void;
  dispose: () => void;
}

interface PinEntry {
  data: HistoricalNameEntry;
  mesh: THREE.Mesh;
  el: HTMLDivElement;
  localPos: THREE.Vector3;
  localNorm: THREE.Vector3;
  lastVis: boolean;
  lastTransform: string;
}

export function createHistoryNamesOverlay(
  labelLayer: HTMLElement,
  onSelect: (entry: HistoricalNameEntry) => void
): HistoryNamesOverlay {
  const group = new THREE.Group();
  group.visible = false;

  const pinGeo = new THREE.OctahedronGeometry(1.45, 0);
  const cityMat = new THREE.MeshBasicMaterial({ color: 0xf5c451 });
  const countryMat = new THREE.MeshBasicMaterial({ color: 0xe29848 });

  const entries: PinEntry[] = [];
  const tmpWorld = new THREE.Vector3();
  const tmpNorm = new THREE.Vector3();
  const tmpProj = new THREE.Vector3();
  const toCam = new THREE.Vector3();
  const normMat = new THREE.Matrix3();
  const placedRects: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];

  let isVisible = false;

  for (const data of HISTORICAL_NAMES) {
    const isCountry = data.kind === 'country';
    const mesh = new THREE.Mesh(pinGeo, isCountry ? countryMat : cityMat);
    mesh.scale.set(isCountry ? 1.25 : 0.9, isCountry ? 1.5 : 1.15, isCountry ? 1.25 : 0.9);
    group.add(mesh);

    const el = document.createElement('div');
    el.style.cssText =
      'position:fixed;left:0;top:0;transform:translate(-50%,-100%);white-space:nowrap;' +
      'font-family:"Georgia","Times New Roman",serif;font-size:11px;line-height:1.15;' +
      'padding:2px 6px;border-radius:6px;display:none;pointer-events:auto;cursor:pointer;' +
      'user-select:none;z-index:12;transition:border-color 120ms ease,background-color 120ms ease;' +
      (isCountry
        ? 'background:rgba(28,18,8,0.92);border:1px solid rgba(235,168,68,0.82);color:#fde68a;'
        : 'background:rgba(20,16,12,0.92);border:1px solid rgba(245,196,81,0.72);color:#fef3c7;') +
      'box-shadow:0 2px 10px rgba(0,0,0,0.68);';

    const shortAntique =
      data.antiqueName.length > 26 ? `${data.antiqueName.slice(0, 24).trim()}…` : data.antiqueName;
    el.innerHTML =
      `<span style="display:inline-flex;align-items:center;gap:4px;">` +
      `<span style="color:${isCountry ? '#fb923c' : '#fbbf24'};font-size:8px;">◆</span>` +
      `<span style="font-style:italic;font-weight:700;letter-spacing:0.01em;">${shortAntique}</span>` +
      `<span style="font-family:'Plus Jakarta Sans',sans-serif;font-size:9px;color:#d6cbb8;font-style:normal;">→ ${data.modernName}</span>` +
      `</span>`;

    el.title = `${data.antiqueName} → ${data.modernName} (${data.eraLabel}) · Click for story`;
    el.addEventListener('pointerdown', (e) => e.stopPropagation());
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      onSelect(data);
    });
    labelLayer.appendChild(el);

    entries.push({
      data,
      mesh,
      el,
      localPos: new THREE.Vector3(),
      localNorm: new THREE.Vector3(),
      lastVis: false,
      lastTransform: '',
    });
  }

  // Sort high priority first for clean collision culling
  const sorted = [...entries].sort((a, b) => b.data.priority - a.data.priority);

  const hideAll = () => {
    for (const e of entries) {
      if (e.lastVis) {
        e.el.style.display = 'none';
        e.lastVis = false;
      }
    }
  };

  return {
    group,
    setVisible(v: boolean) {
      isVisible = v;
      group.visible = v;
      if (!v) hideAll();
    },
    update(gK, gY, camera, diskMatrixWorld, winW, winH, underside) {
      if (!isVisible || underside) {
        hideAll();
        return;
      }

      normMat.getNormalMatrix(diskMatrixWorld);
      const liftBase = gK > 0.5 ? 2.4 : 3.2;
      placedRects.length = 0;

      const camDist = camera.position.length();
      const isMobile = winW < 640;
      const maxShown = camDist > 1200 ? (isMobile ? 10 : 18) : camDist > 600 ? (isMobile ? 14 : 26) : 44;
      let shown = 0;

      for (const item of sorted) {
        const s = ((90 - item.data.lat) / 180) * DISK_RAD;
        morphPos(s, item.data.lon, liftBase, gK, gY, item.localPos);
        morphNormal(s, item.data.lon, gK, item.localNorm);
        item.mesh.position.copy(item.localPos);

        tmpWorld.copy(item.localPos).applyMatrix4(diskMatrixWorld);
        tmpNorm.copy(item.localNorm).applyMatrix3(normMat).normalize();

        // Back-face cull on globe
        if (gK > 0.35) {
          toCam.copy(camera.position).sub(tmpWorld);
          if (tmpNorm.dot(toCam) <= 0) {
            if (item.lastVis) {
              item.el.style.display = 'none';
              item.lastVis = false;
            }
            continue;
          }
        }

        tmpProj.copy(tmpWorld).project(camera);
        if (tmpProj.z < -1 || tmpProj.z > 1 || Math.abs(tmpProj.x) > 1.02 || Math.abs(tmpProj.y) > 1.02) {
          if (item.lastVis) {
            item.el.style.display = 'none';
            item.lastVis = false;
          }
          continue;
        }

        const sx = (tmpProj.x * 0.5 + 0.5) * winW;
        const sy = (-tmpProj.y * 0.5 + 0.5) * winH - 6;

        if (sx < 40 || sx > winW - 40 || sy < 72 || sy > winH - 72 || shown >= maxShown) {
          if (item.lastVis) {
            item.el.style.display = 'none';
            item.lastVis = false;
          }
          continue;
        }

        const estHalfW = Math.min(115, Math.max(60, (item.data.antiqueName.length + item.data.modernName.length) * 3.4));
        const rect = { x1: sx - estHalfW, y1: sy - 24, x2: sx + estHalfW, y2: sy + 4 };
        let hits = false;
        for (const r of placedRects) {
          if (rect.x1 < r.x2 && rect.x2 > r.x1 && rect.y1 < r.y2 && rect.y2 > r.y1) {
            hits = true;
            break;
          }
        }
        if (hits) {
          if (item.lastVis) {
            item.el.style.display = 'none';
            item.lastVis = false;
          }
          continue;
        }

        placedRects.push(rect);
        const transform = `translate(-50%, -100%) translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px)`;
        if (!item.lastVis) {
          item.el.style.display = 'block';
          item.el.style.left = '0';
          item.el.style.top = '0';
          item.lastVis = true;
        }
        if (item.lastTransform !== transform) {
          item.el.style.transform = transform;
          item.lastTransform = transform;
        }
        shown += 1;
      }
    },
    dispose() {
      for (const e of entries) {
        e.el.remove();
      }
      pinGeo.dispose();
      cityMat.dispose();
      countryMat.dispose();
    },
  };
}
