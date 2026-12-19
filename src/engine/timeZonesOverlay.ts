import * as THREE from 'three';
import {
  ACTUAL_TIME_ZONE_BOUNDARIES,
  ACTUAL_TIME_ZONE_CALLOUTS,
  RADIAL_TIME_ZONES,
} from '../data/timeZones';
import { DISK_RAD, RAD_DEG, morphNormal, morphPos } from './astronomy';
import { describeSubsolarClock } from './solarClock';

export interface TimeZonesOverlay {
  group: THREE.Group;
  setVisible: (radialOn: boolean, actualOn: boolean) => void;
  update: (
    gK: number,
    gY: number,
    sunLon: number,
    camera: THREE.PerspectiveCamera,
    diskMatrixWorld: THREE.Matrix4,
    winW: number,
    winH: number,
    underside: boolean,
    sunLat?: number
  ) => void;
  dispose: () => void;
}

const SPOKE_LAT_STEPS = 20;
const WEDGE_LAT_STEPS = 12;
const NOON_LAT_STEPS = 24;
const BOUNDARY_SUBDIV_DEG = 4.0;

interface LabelEntry {
  el: HTMLDivElement;
  lon: number;
  lat: number;
  lift: number;
  localPos: THREE.Vector3;
  localNorm: THREE.Vector3;
  groupKind: 'radial' | 'actual';
  lastVis: boolean;
  lastTransform: string;
}

export function createTimeZonesOverlay(labelLayer: HTMLElement): TimeZonesOverlay {
  const group = new THREE.Group();
  const radialGroup = new THREE.Group();
  const actualGroup = new THREE.Group();
  radialGroup.visible = false;
  actualGroup.visible = false;
  group.add(radialGroup, actualGroup);

  // 1) Flat-Earth Radial Time Zones: 24 alternating translucent wedges + 24 meridian spokes + live solar noon beam
  const wedgeVertsPerHour = WEDGE_LAT_STEPS * 6; // 2 triangles per quad step
  const totalWedgeVerts = 24 * wedgeVertsPerHour;
  const wedgePositions = new Float32Array(totalWedgeVerts * 3);
  const wedgeColors = new Float32Array(totalWedgeVerts * 3);
  for (let h = 0; h < 24; h++) {
    const even = h % 2 === 0;
    const isUtc0 = RADIAL_TIME_ZONES[h].utcOffset === 0;
    const isIdl = RADIAL_TIME_ZONES[h].utcOffset === 12;
    const r = isIdl ? 0.96 : isUtc0 ? 0.98 : even ? 0.95 : 0.35;
    const g = isIdl ? 0.38 : isUtc0 ? 0.85 : even ? 0.68 : 0.56;
    const b = isIdl ? 0.45 : isUtc0 ? 0.25 : even ? 0.22 : 0.86;
    const base = h * wedgeVertsPerHour * 3;
    for (let v = 0; v < wedgeVertsPerHour; v++) {
      wedgeColors[base + v * 3] = r;
      wedgeColors[base + v * 3 + 1] = g;
      wedgeColors[base + v * 3 + 2] = b;
    }
  }
  const wedgeGeo = new THREE.BufferGeometry();
  wedgeGeo.setAttribute('position', new THREE.BufferAttribute(wedgePositions, 3));
  wedgeGeo.setAttribute('color', new THREE.BufferAttribute(wedgeColors, 3));
  const wedgeMesh = new THREE.Mesh(
    wedgeGeo,
    new THREE.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  wedgeMesh.frustumCulled = false;

  // 24 radial boundary lines (LineSegments)
  const spokeSegCount = 24 * SPOKE_LAT_STEPS;
  const spokePositions = new Float32Array(spokeSegCount * 2 * 3);
  const spokeColors = new Float32Array(spokeSegCount * 2 * 3);
  for (let h = 0; h < 24; h++) {
    const edgeLon = RADIAL_TIME_ZONES[h].westEdgeLon;
    const isPrimeEdge = Math.abs(edgeLon + 7.5) < 0.1 || Math.abs(edgeLon - 7.5) < 0.1;
    const isAntimeridian = Math.abs(Math.abs(edgeLon) - 172.5) < 0.1;
    const r = isAntimeridian ? 0.98 : isPrimeEdge ? 1.0 : 0.96;
    const g = isAntimeridian ? 0.48 : isPrimeEdge ? 0.88 : 0.72;
    const b = isAntimeridian ? 0.42 : isPrimeEdge ? 0.35 : 0.28;
    const base = h * SPOKE_LAT_STEPS * 6;
    for (let i = 0; i < SPOKE_LAT_STEPS * 2; i++) {
      spokeColors[base + i * 3] = r;
      spokeColors[base + i * 3 + 1] = g;
      spokeColors[base + i * 3 + 2] = b;
    }
  }
  const spokeGeo = new THREE.BufferGeometry();
  spokeGeo.setAttribute('position', new THREE.BufferAttribute(spokePositions, 3));
  spokeGeo.setAttribute('color', new THREE.BufferAttribute(spokeColors, 3));
  const spokeLines = new THREE.LineSegments(
    spokeGeo,
    new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    })
  );
  spokeLines.frustumCulled = false;

  // Live Solar Noon Radial Beam
  const noonPositions = new Float32Array((NOON_LAT_STEPS + 1) * 3);
  const noonGeo = new THREE.BufferGeometry();
  noonGeo.setAttribute('position', new THREE.BufferAttribute(noonPositions, 3));
  const noonLine = new THREE.Line(
    noonGeo,
    new THREE.LineBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
    })
  );
  noonLine.frustumCulled = false;
  noonLine.visible = false;

  radialGroup.add(wedgeMesh, spokeLines);
  group.add(noonLine);

  // 2) Actual Political Time Zones Overlay: subdivided segment buffers for standard, anomaly & dateline boundaries
  interface SubdividedSegment {
    lon0: number;
    lat0: number;
    lon1: number;
    lat1: number;
    kind: 'standard' | 'anomaly' | 'dateline';
  }
  const actualSegs: SubdividedSegment[] = [];
  for (const b of ACTUAL_TIME_ZONE_BOUNDARIES) {
    for (let i = 0; i < b.points.length - 1; i++) {
      const [lon0, lat0] = b.points[i];
      const [lon1, lat1] = b.points[i + 1];
      let dLon = lon1 - lon0;
      // Avoid spanning across the entire globe if segment crosses antimeridian cleanly unless explicit
      if (Math.abs(dLon) > 180) {
        dLon = dLon > 0 ? dLon - 360 : dLon + 360;
      }
      const dLat = lat1 - lat0;
      const dist = Math.hypot(dLon, dLat);
      const steps = Math.max(1, Math.ceil(dist / BOUNDARY_SUBDIV_DEG));
      for (let s = 0; s < steps; s++) {
        const t0 = s / steps;
        const t1 = (s + 1) / steps;
        actualSegs.push({
          lon0: lon0 + dLon * t0,
          lat0: lat0 + dLat * t0,
          lon1: lon0 + dLon * t1,
          lat1: lat0 + dLat * t1,
          kind: b.kind,
        });
      }
    }
  }

  const standardSegs = actualSegs.filter((s) => s.kind === 'standard');
  const anomalySegs = actualSegs.filter((s) => s.kind === 'anomaly');
  const datelineSegs = actualSegs.filter((s) => s.kind === 'dateline');

  const makeLineMesh = (segCount: number, colorHex: number, opacity: number) => {
    const pos = new Float32Array(Math.max(1, segCount) * 2 * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const lines = new THREE.LineSegments(
      geo,
      new THREE.LineBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity,
        depthWrite: false,
      })
    );
    lines.frustumCulled = false;
    return lines;
  };

  const stdLines = makeLineMesh(standardSegs.length, 0x22d3ee, 0.92);
  const anomLines = makeLineMesh(anomalySegs.length, 0xf43f5e, 0.95);
  const idlLines = makeLineMesh(datelineSegs.length, 0xc084fc, 0.98);
  actualGroup.add(stdLines, anomLines, idlLines);

  // 3) DOM Labels
  const labels: LabelEntry[] = [];
  const makeLabelEl = (
    text: string,
    subtext: string | null,
    styleKind: 'radial' | 'utc0' | 'anomaly' | 'standard' | 'dateline'
  ) => {
    const el = document.createElement('div');
    el.className = 'map-label';
    el.style.display = 'none';
    el.style.pointerEvents = 'none';
    el.style.whiteSpace = 'nowrap';
    el.style.fontWeight = '700';
    el.style.fontSize = subtext ? '9.5px' : '9px';
    el.style.lineHeight = '1.15';
    el.style.padding = subtext ? '2px 6px' : '1px 4px';
    el.style.borderRadius = '5px';
    el.style.textAlign = 'center';
    if (styleKind === 'utc0') {
      el.style.backgroundColor = 'rgba(245,158,11,0.92)';
      el.style.color = '#020617';
      el.style.border = '1px solid #fef08a';
    } else if (styleKind === 'radial') {
      el.style.backgroundColor = 'rgba(15,23,42,0.78)';
      el.style.color = '#fde68a';
      el.style.border = '1px solid rgba(251,191,36,0.45)';
    } else if (styleKind === 'anomaly') {
      el.style.backgroundColor = 'rgba(76,5,25,0.88)';
      el.style.color = '#fecdd3';
      el.style.border = '1px solid rgba(251,113,133,0.75)';
    } else if (styleKind === 'dateline') {
      el.style.backgroundColor = 'rgba(59,7,100,0.88)';
      el.style.color = '#e9d5ff';
      el.style.border = '1px solid rgba(192,132,252,0.75)';
    } else {
      el.style.backgroundColor = 'rgba(8,51,68,0.88)';
      el.style.color = '#a5f3fc';
      el.style.border = '1px solid rgba(34,211,238,0.7)';
    }
    el.style.textShadow = styleKind === 'utc0' ? 'none' : '0 1px 3px rgba(2,6,23,0.95)';
    if (subtext) {
      el.innerHTML = `<div>${text}</div><div style="font-weight:500;font-size:8px;opacity:0.88">${subtext}</div>`;
    } else {
      el.textContent = text;
    }
    labelLayer.appendChild(el);
    return el;
  };

  for (const sector of RADIAL_TIME_ZONES) {
    // Label every 2 hours so the ring stays crisp and uncrowded
    if (Math.abs(sector.utcOffset) % 2 !== 0) continue;
    const isUtc0 = sector.utcOffset === 0;
    const el = makeLabelEl(sector.label, null, isUtc0 ? 'utc0' : 'radial');
    labels.push({
      el,
      lon: sector.centerLon,
      lat: 16,
      lift: 3.4,
      localPos: new THREE.Vector3(),
      localNorm: new THREE.Vector3(),
      groupKind: 'radial',
      lastVis: false,
      lastTransform: '',
    });
  }

  for (const c of ACTUAL_TIME_ZONE_CALLOUTS) {
    const el = makeLabelEl(c.label, c.sublabel, c.kind);
    labels.push({
      el,
      lon: c.lon,
      lat: c.lat,
      lift: 4.5,
      localPos: new THREE.Vector3(),
      localNorm: new THREE.Vector3(),
      groupKind: 'actual',
      lastVis: false,
      lastTransform: '',
    });
  }

  // Live 12:00 Solar Noon clock hand badge positioned under the Sun along noonLine
  const noonEl = document.createElement('div');
  noonEl.className = 'map-label';
  noonEl.style.display = 'none';
  noonEl.style.pointerEvents = 'none';
  noonEl.style.whiteSpace = 'nowrap';
  noonEl.style.fontWeight = '800';
  noonEl.style.fontSize = '10px';
  noonEl.style.lineHeight = '1.2';
  noonEl.style.padding = '3px 7px';
  noonEl.style.borderRadius = '7px';
  noonEl.style.textAlign = 'center';
  noonEl.style.backgroundColor = 'rgba(250,204,21,0.94)';
  noonEl.style.color = '#020617';
  noonEl.style.border = '1.5px solid #fef9c3';
  noonEl.style.boxShadow = '0 4px 14px rgba(2,6,23,0.65)';
  const noonTitleEl = document.createElement('div');
  noonTitleEl.textContent = '☀ 12:00 Noon';
  const noonSubEl = document.createElement('div');
  noonSubEl.style.fontWeight = '600';
  noonSubEl.style.fontSize = '8.5px';
  noonSubEl.style.opacity = '0.9';
  noonEl.appendChild(noonTitleEl);
  noonEl.appendChild(noonSubEl);
  labelLayer.appendChild(noonEl);

  let radialOn = false;
  let actualOn = false;
  let lastMorphKey = '';
  let lastNoonLon = 9999;
  let lastNoonLat = 9999;
  let lastNoonTextLon = 9999;
  let lastNoonTextLat = 9999;
  let lastNoonVis = false;
  let lastNoonTransform = '';
  const _noonLocalPos = new THREE.Vector3();

  // Scratch vectors (zero per-frame allocations)
  const _p0 = new THREE.Vector3();
  const _p1 = new THREE.Vector3();
  const _p2 = new THREE.Vector3();
  const _p3 = new THREE.Vector3();
  const _worldPos = new THREE.Vector3();
  const _globeCenter = new THREE.Vector3();
  const _dirFromCenter = new THREE.Vector3();
  const _dirToCam = new THREE.Vector3();
  const _proj = new THREE.Vector3();

  const writeSegments = (
    lines: THREE.LineSegments,
    segs: SubdividedSegment[],
    gK: number,
    gY: number,
    lift: number
  ) => {
    const attr = lines.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < segs.length; i++) {
      const seg = segs[i];
      const s0 = ((90 - seg.lat0) / 180) * DISK_RAD;
      const s1 = ((90 - seg.lat1) / 180) * DISK_RAD;
      morphPos(s0, seg.lon0, lift, gK, gY, _p0);
      morphPos(s1, seg.lon1, lift, gK, gY, _p1);
      attr.setXYZ(i * 2, _p0.x, _p0.y, _p0.z);
      attr.setXYZ(i * 2 + 1, _p1.x, _p1.y, _p1.z);
    }
    attr.needsUpdate = true;
  };

  const rebuildMorphGeometry = (gK: number, gY: number) => {
    const liftBase = gK > 1e-4 ? 2.8 : 2.3;

    if (radialOn) {
      // 1) Alternating radial wedges from lat +88 down to -82
      const wAttr = wedgeGeo.attributes.position as THREE.BufferAttribute;
      let wIdx = 0;
      for (let h = 0; h < 24; h++) {
        const sector = RADIAL_TIME_ZONES[h];
        for (let i = 0; i < WEDGE_LAT_STEPS; i++) {
          const lat0 = 88 - (i / WEDGE_LAT_STEPS) * 170;
          const lat1 = 88 - ((i + 1) / WEDGE_LAT_STEPS) * 170;
          const s0 = ((90 - lat0) / 180) * DISK_RAD;
          const s1 = ((90 - lat1) / 180) * DISK_RAD;
          morphPos(s0, sector.westEdgeLon, liftBase - 0.6, gK, gY, _p0);
          morphPos(s0, sector.eastEdgeLon, liftBase - 0.6, gK, gY, _p1);
          morphPos(s1, sector.westEdgeLon, liftBase - 0.6, gK, gY, _p2);
          morphPos(s1, sector.eastEdgeLon, liftBase - 0.6, gK, gY, _p3);
          wAttr.setXYZ(wIdx++, _p0.x, _p0.y, _p0.z);
          wAttr.setXYZ(wIdx++, _p2.x, _p2.y, _p2.z);
          wAttr.setXYZ(wIdx++, _p1.x, _p1.y, _p1.z);
          wAttr.setXYZ(wIdx++, _p1.x, _p1.y, _p1.z);
          wAttr.setXYZ(wIdx++, _p2.x, _p2.y, _p2.z);
          wAttr.setXYZ(wIdx++, _p3.x, _p3.y, _p3.z);
        }
      }
      wAttr.needsUpdate = true;

      // 2) Radial spokes
      const spAttr = spokeGeo.attributes.position as THREE.BufferAttribute;
      let sIdx = 0;
      for (let h = 0; h < 24; h++) {
        const edgeLon = RADIAL_TIME_ZONES[h].westEdgeLon;
        for (let i = 0; i < SPOKE_LAT_STEPS; i++) {
          const lat0 = 89 - (i / SPOKE_LAT_STEPS) * 173;
          const lat1 = 89 - ((i + 1) / SPOKE_LAT_STEPS) * 173;
          morphPos(((90 - lat0) / 180) * DISK_RAD, edgeLon, liftBase, gK, gY, _p0);
          morphPos(((90 - lat1) / 180) * DISK_RAD, edgeLon, liftBase, gK, gY, _p1);
          spAttr.setXYZ(sIdx++, _p0.x, _p0.y, _p0.z);
          spAttr.setXYZ(sIdx++, _p1.x, _p1.y, _p1.z);
        }
      }
      spAttr.needsUpdate = true;
    }

    if (actualOn) {
      const actualLift = radialOn ? liftBase + 1.1 : liftBase + 0.5;
      writeSegments(stdLines, standardSegs, gK, gY, actualLift);
      writeSegments(anomLines, anomalySegs, gK, gY, actualLift + 0.35);
      writeSegments(idlLines, datelineSegs, gK, gY, actualLift + 0.65);
    }

    // Update cached label anchors
    for (const lbl of labels) {
      const s = ((90 - lbl.lat) / 180) * DISK_RAD;
      morphPos(s, lbl.lon, lbl.lift, gK, gY, lbl.localPos);
      morphNormal(s, lbl.lon, gK, lbl.localNorm);
    }
  };

  const rebuildSolarNoonRay = (gK: number, gY: number, sunLon: number) => {
    const nAttr = noonGeo.attributes.position as THREE.BufferAttribute;
    const lift = gK > 1e-4 ? 3.8 : 3.2;
    for (let i = 0; i <= NOON_LAT_STEPS; i++) {
      const lat = 89 - (i / NOON_LAT_STEPS) * 173;
      const s = ((90 - lat) / 180) * DISK_RAD;
      morphPos(s, sunLon, lift, gK, gY, _p0);
      nAttr.setXYZ(i, _p0.x, _p0.y, _p0.z);
    }
    nAttr.needsUpdate = true;
  };

  const hideAllLabels = () => {
    for (const lbl of labels) {
      if (lbl.lastVis) {
        lbl.el.style.display = 'none';
        lbl.lastVis = false;
      }
    }
    if (lastNoonVis) {
      noonEl.style.display = 'none';
      lastNoonVis = false;
    }
  };

  return {
    group,
    setVisible(rOn: boolean, aOn: boolean) {
      if (radialOn !== rOn || actualOn !== aOn) {
        lastMorphKey = '';
      }
      radialOn = rOn;
      actualOn = aOn;
      radialGroup.visible = rOn;
      actualGroup.visible = aOn;
      noonLine.visible = rOn || aOn;
      group.visible = rOn || aOn;
      if (!rOn && !aOn && lastNoonVis) {
        noonEl.style.display = 'none';
        lastNoonVis = false;
      }
      if (!rOn || !aOn) {
        for (const lbl of labels) {
          const allow = (lbl.groupKind === 'radial' && rOn) || (lbl.groupKind === 'actual' && aOn);
          if (!allow && lbl.lastVis) {
            lbl.el.style.display = 'none';
            lbl.lastVis = false;
          }
        }
      }
    },
    update(gK, gY, sunLon, camera, diskMatrixWorld, winW, winH, underside, sunLat = 0) {
      if ((!radialOn && !actualOn) || underside) {
        group.visible = false;
        noonLine.visible = false;
        hideAllLabels();
        return;
      }
      group.visible = true;
      noonLine.visible = true;
      const morphKey = `${Math.round(gK * 1e5)}:${radialOn ? 1 : 0}:${actualOn ? 1 : 0}`;
      if (morphKey !== lastMorphKey) {
        lastMorphKey = morphKey;
        rebuildMorphGeometry(gK, gY);
        lastNoonLon = 9999;
        lastNoonLat = 9999;
      }
      if (
        Math.abs(sunLon - lastNoonLon) > 0.08 ||
        Math.abs(sunLat - lastNoonLat) > 0.08 ||
        lastNoonLon === 9999
      ) {
        lastNoonLon = sunLon;
        lastNoonLat = sunLat;
        rebuildSolarNoonRay(gK, gY, sunLon);
        const sNoon = ((90 - sunLat) / 180) * DISK_RAD;
        morphPos(sNoon, sunLon, gK > 1e-4 ? 5.8 : 5.0, gK, gY, _noonLocalPos);
      }
      if (
        Math.abs(sunLon - lastNoonTextLon) > 0.35 ||
        Math.abs(sunLat - lastNoonTextLat) > 0.35 ||
        lastNoonTextLon === 9999
      ) {
        lastNoonTextLon = sunLon;
        lastNoonTextLat = sunLat;
        const clock = describeSubsolarClock(sunLon, sunLat);
        noonSubEl.textContent = `${clock.flag} ${clock.countryOrBasin} · ${clock.utcZoneLabel}`;
      }

      // Project DOM badges with back-face globe culling
      const isGlobe = gK > 0.002;
      _globeCenter.set(0, gY, 0).applyMatrix4(diskMatrixWorld);
      const minY = 94;
      const maxY = winH - 58;
      for (const lbl of labels) {
        const allow =
          (lbl.groupKind === 'radial' && radialOn) || (lbl.groupKind === 'actual' && actualOn);
        if (!allow) {
          if (lbl.lastVis) {
            lbl.el.style.display = 'none';
            lbl.lastVis = false;
          }
          continue;
        }
        _worldPos.copy(lbl.localPos).applyMatrix4(diskMatrixWorld);
        let frontFacing = true;
        if (isGlobe) {
          _dirFromCenter.copy(_worldPos).sub(_globeCenter).normalize();
          _dirToCam.copy(camera.position).sub(_worldPos).normalize();
          frontFacing = _dirFromCenter.dot(_dirToCam) > 0.08;
        }
        _proj.copy(_worldPos).project(camera);
        const px = (_proj.x * 0.5 + 0.5) * winW;
        const py = (-_proj.y * 0.5 + 0.5) * winH;
        const vis =
          frontFacing &&
          _proj.z < 1 &&
          Math.abs(_proj.x) < 1.02 &&
          Math.abs(_proj.y) < 1.02 &&
          py >= minY &&
          py <= maxY;
        if (vis !== lbl.lastVis) {
          lbl.el.style.display = vis ? 'block' : 'none';
          lbl.lastVis = vis;
        }
        if (vis) {
          const xf = `translate(${px.toFixed(1)}px,${py.toFixed(1)}px) translate(-50%,-50%)`;
          if (xf !== lbl.lastTransform) {
            lbl.el.style.transform = xf;
            lbl.lastTransform = xf;
          }
        }
      }

      // Project live 12:00 Solar Noon badge along the sun meridian
      _worldPos.copy(_noonLocalPos).applyMatrix4(diskMatrixWorld);
      let noonFront = true;
      if (isGlobe) {
        _dirFromCenter.copy(_worldPos).sub(_globeCenter).normalize();
        _dirToCam.copy(camera.position).sub(_worldPos).normalize();
        noonFront = _dirFromCenter.dot(_dirToCam) > 0.05;
      }
      _proj.copy(_worldPos).project(camera);
      const npx = (_proj.x * 0.5 + 0.5) * winW;
      const npy = (-_proj.y * 0.5 + 0.5) * winH;
      const noonVis =
        noonFront &&
        _proj.z < 1 &&
        Math.abs(_proj.x) < 1.02 &&
        Math.abs(_proj.y) < 1.02 &&
        npy >= 78 &&
        npy <= winH - 52;
      if (noonVis !== lastNoonVis) {
        noonEl.style.display = noonVis ? 'block' : 'none';
        lastNoonVis = noonVis;
      }
      if (noonVis) {
        const nxf = `translate(${npx.toFixed(1)}px,${npy.toFixed(1)}px) translate(-50%,-50%)`;
        if (nxf !== lastNoonTransform) {
          noonEl.style.transform = nxf;
          lastNoonTransform = nxf;
        }
      }
    },
    dispose() {
      wedgeGeo.dispose();
      (wedgeMesh.material as THREE.Material).dispose();
      spokeGeo.dispose();
      (spokeLines.material as THREE.Material).dispose();
      noonGeo.dispose();
      (noonLine.material as THREE.Material).dispose();
      stdLines.geometry.dispose();
      (stdLines.material as THREE.Material).dispose();
      anomLines.geometry.dispose();
      (anomLines.material as THREE.Material).dispose();
      idlLines.geometry.dispose();
      (idlLines.material as THREE.Material).dispose();
      noonEl.remove();
      for (const lbl of labels) lbl.el.remove();
    },
  };
}
