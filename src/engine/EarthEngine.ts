import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ECLIPSES } from '../data/eclipses';
import {
  computeDiversionComparison,
  EMERGENCY_DIVERSION_CASES,
  interpolateFlatDiskLonLat,
  slerpLonLat,
} from '../data/emergencyDiversions';
import { COMMERCIAL_FLIGHTS } from '../data/flights';
import { AIRCRAFT_BY_ID } from '../data/flightCatalog';
import { LIDAR_ARCHAEOLOGY_SITES, LidarArchaeologySite } from '../data/lidarSites';
import { buildAllPlaces } from '../data/places';
import { ANTARCTICA_STATIONS, AntarcticaStation } from '../data/antarcticaStations';
import {
  KOBAYASHI_INNER_ICE_R,
  KOBAYASHI_OUTER_LANDS,
  KOBAYASHI_OUTER_RING_R,
  KobayashiLandDef,
} from '../data/kobayashiLands';
import { SUBSEA_CABLES } from '../data/subseaCables';
import { GeoInfoCardData } from '../data/worldGeography';
import { WORLD_RECORD_YACHTS } from '../data/yachts';
import {
  CernMagneticMode,
  CityPairEndpoint,
  CityPairFlightCameraMode,
  ContextMenuState,
  EclipseCauseMode,
  EclipseEntry,
  EngineSnapshot,
  EyeAltitudePreset,
  FlightRadarMode,
  FlightRadarPlane,
  FlipAxis,
  FreeFlightAircraftId,
  FreeFlightCameraMode,
  HistoricalMapId,
  LayerToggles,
  LocalFeaturePoint,
  LocalGroundSnapshot,
  MagneticFlowMode,
  MagneticPresetId,
  ObsWeatherInfo,
  PlaceEntry,
  RaceCameraMode,
  RaceDifficulty,
  RaceTrackId,
  RideSpeedMode,
  RulerPoint,
  SphereControlMode,
  SubseaCableSnapshot,
  TerrainMode,
  VisionDomeStationId,
  WasdTarget,
} from '../types/earth';
import { createFreeFlightSystem, FreeFlightSystem } from './freeFlightSystem';
import { createGeoOverlay3D, GeoOverlay3D } from './geoOverlay3D';
const STARTER_CITY_NAMES = new Set([
  'Vienna',
  'Punta Arenas',
  'São Paulo',
  'Sao Paulo',
  'Tokyo',
  'Mexico City',
  'Cape Town',
  'Singapore',
]);
import { createTimeZonesOverlay, TimeZonesOverlay } from './timeZonesOverlay';
import { createHistoryNamesOverlay, HistoryNamesOverlay } from './historyNamesOverlay';
import { HistoricalNameEntry } from '../data/historicalNames';
import { fetchNasaLidarTileScan } from './nasaLidarScan';
import { LOCAL_STAGE_SPAN, LocalGroundStage } from './localStage';
import {
  buildImmediateLocalPreviewPack,
  LOCAL_RADIUS_KM,
  loadLocalGroundPack,
} from './localTerrainLoader';
import {
  deleteLocalPack,
  listSavedLocalPacks,
  loadGlobalDemCache,
  saveGlobalDemCache,
} from './offlineCache';
import {
  aglToSliderValue,
  astro,
  azAlt,
  computeAnalemmaTropicEvents,
  computeAnalemmaTropicState,
  computeFlatDiskSightline,
  computeTfeUnionTelemetry,
  computeVitaminDInfo,
  DEFAULT_WIREFRAME_COLOR,
  DISK_RAD,
  EARTH_RADIUS_KM,
  findLocalSolarNoonMs,
  findLunarPhaseTime,
  gpos,
  haversineKm,
  HMOON,
  HSUN,
  lonLatToPlaneXY,
  LUNAR_DAY_MS,
  M_PER_UNIT,
  MAX_WARP_SPS,
  MERC_W,
  MOON_DIST,
  MOON_RADIUS,
  morphNormal,
  morphPos,
  normLon,
  NPC_MAX_AGL_M,
  NPC_MOON_AGL_M,
  NPC_SUN_AGL_M,
  OMEGA_MOON_REL_DEG_PER_DAY,
  phaseName,
  PLANE_W,
  planeXYToLonLat,
  PUNTA_ARENAS_LAT,
  PUNTA_ARENAS_LON,
  RAD_DEG,
  findStationSolarEvents,
  sliderValueToAgl,
  sphDir,
  SUN_DIST,
  SUN_RADIUS,
  TFE_EVENT_UTC_MS,
  TILE_Z,
  UNION_GLACIER_LAT,
  UNION_GLACIER_LON,
  utcYearStartMs,
} from './astronomy';
import { createAuroraSystem, AuroraSystem, getAuroraLatRange } from './aurora';
import {
  CountryFlagBundle,
  disposeCountryFlagCache,
  getCountryFlagBundle,
} from './antarcticaFlags';
import { createBathymetryFlowSystem, BathymetryFlowSystem } from './bathymetryFlow';
import { createConstellationSystem, ConstellationSystem } from './constellations';
import { createDisasterSystem, DisasterSystem } from './disasters';
import {
  DEFAULT_DOME_CONVEXITY,
  DEFAULT_DOME_HEIGHT,
  DEFAULT_FIRMAMENT_SHAPE,
  DEFAULT_FIRMAMENT_SHELL_THICKNESS,
  DEFAULT_FIRMAMENT_WATER_IOR,
  FirmamentShapeMode,
  MAX_DOME_CONVEXITY,
  MAX_DOME_HEIGHT,
  MAX_SHELL_THICKNESS,
  MAX_WATER_IOR,
  MIN_DOME_CONVEXITY,
  MIN_DOME_HEIGHT,
  MIN_SHELL_THICKNESS,
  MIN_WATER_IOR,
  solveDomeCausticFocus,
} from './domeRaytracer';
import { createFlightSystem, createJetMesh, FlightSystem } from './flightRoutes';
import { createFlightRadarLayer, FlightRadarLayer } from './flightRadarLayer';
import { buildHistoricalMapTexture } from './historicalMaps';
import { createIssSystem, IssSystem } from './issOrbit';
import {
  createKobayashiOuterWorldsSystem,
  KobayashiOuterWorldsSystem,
} from './kobayashiOuterWorlds';
import { createLeuchtturm, LeuchtturmHandle } from './lighthouse';
import { createMagneticSystem, MagneticSystem } from './magnetism';
import {
  computeLunarEclipseState,
  computeLunarParallacticAngleDeg,
  computePolarVortexAlignment,
  computeSolarEclipseState,
  getLunarSurfaceTexture,
} from './moonSurface';
import { createRaceSystem, RaceSystem } from './raceGame';
import { createSubseaCableSystem, SubseaCableSystem } from './subseaCables';
import {
  createWanderingStarsSystem,
  WanderingStarsSystem,
} from './wanderingStars';
import { createWeatherSystem, WeatherSystem } from './weatherClouds';
import { fetchPointLiveWeather } from './weatherData';
import { createYachtSystem, YachtSystem } from './yachtRoutes';

interface LabelItem {
  entry: PlaceEntry;
  el: HTMLDivElement;
  p: THREE.Vector3;
  lastVis: boolean;
  lastOpacity: string;
  lastZ: string;
  lastTransform: string;
}

interface CameraGoal {
  pos: THREE.Vector3;
  tgt: THREE.Vector3;
  n: number;
}

const MORPH_GLSL = `
vec3 morphP(vec2 q, float hh) {
  float s = min(length(q), 1000.0);
  vec2 hd = s > 1e-3 ? vec2(q.x, -q.y) / s : vec2(0.0);
  float th = uK * s;
  float horiz = uK < 1e-5 ? s : sin(th) / uK;
  float vert = uK < 1e-5 ? 0.0 : (cos(th) - 1.0) / uK;
  vec3 G = vec3(
    horiz * hd.x + sin(th) * hd.x * hh,
    vert + uYoff + cos(th) * hh,
    horiz * hd.y + sin(th) * hd.y * hh
  );
  return vec3(G.x, -G.z, G.y);
}`;

const TERRAIN_VERT = `
precision highp float;
uniform sampler2D uTex;
uniform float uN, uHS, uK, uYoff, uFlatOcean, uMode, uUnderside;
varying vec2 vUv;
varying float vH;
varying vec3 vP;
${MORPH_GLSL}
vec2 tuv(vec2 uv) { return (uv * (uN - 1.0) + 0.5) / uN; }
void main() {
  vUv = uv;
  float h = texture2D(uTex, tuv(uv)).r;
  vH = h;
  float hEff = (uFlatOcean > 0.5 && uUnderside < 0.5 && (uMode < 3.5 || uMode > 4.5)) ? max(h, 0.0) : h;
  vec3 p = position;
  p.z = hEff * uHS;
  vP = p;
  p = morphP(position.xy, hEff * uHS);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;

const TERRAIN_FRAG = `
precision highp float;
uniform sampler2D uTex, uHistTex;
uniform float uN, uHS, uCell, uMoonK, uGrat, uDN, uTermLine, uMode, uLOS, uObsAlt, uBand, uFacet, uSnow, uDecLag, uFlatOcean, uHistAlpha, uUnderside, uCamDist;
uniform vec2 uSun, uMoon, uObsUv;
varying vec2 vUv;
varying float vH;
varying vec3 vP;

vec2 tuv(vec2 uv) { return (uv * (uN - 1.0) + 0.5) / uN; }
float H(vec2 uv) { return texture2D(uTex, tuv(uv)).r; }
float Heff(vec2 uv) {
  float v = H(uv);
  return (uFlatOcean > 0.5 && uUnderside < 0.5 && (uMode < 3.5 || uMode > 4.5)) ? max(v, 0.0) : v;
}

vec3 landCol(float h) {
  vec3 c = vec3(0.08, 0.50, 0.18);
  c = mix(c, vec3(0.55, 0.80, 0.25), smoothstep(0.0, 500.0, h));
  c = mix(c, vec3(0.98, 0.88, 0.25), smoothstep(500.0, 1500.0, h));
  c = mix(c, vec3(1.00, 0.50, 0.12), smoothstep(1500.0, 2800.0, h));
  c = mix(c, vec3(0.96, 0.15, 0.30), smoothstep(2800.0, 4200.0, h));
  c = mix(c, vec3(1.00, 0.08, 0.78), smoothstep(4200.0, 5600.0, h));
  return mix(c, vec3(1.00, 0.45, 1.00), smoothstep(5600.0, 7500.0, h));
}

// White-and-pink topographic gradient for Antarctica (ice shelves -> blush -> sakura pink -> deep rose -> white-pink peaks)
vec3 antarcticaCol(float h) {
  vec3 c = vec3(0.98, 0.95, 0.97);
  c = mix(c, vec3(0.98, 0.80, 0.88), smoothstep(0.0, 450.0, h));
  c = mix(c, vec3(0.96, 0.58, 0.76), smoothstep(450.0, 1400.0, h));
  c = mix(c, vec3(0.89, 0.34, 0.62), smoothstep(1400.0, 2500.0, h));
  c = mix(c, vec3(0.74, 0.15, 0.46), smoothstep(2500.0, 3500.0, h));
  c = mix(c, vec3(0.96, 0.52, 0.78), smoothstep(3500.0, 4200.0, h));
  return mix(c, vec3(1.00, 0.94, 0.98), smoothstep(4200.0, 4950.0, h));
}

vec3 seaCol(float h) {
  float d = -h;
  vec3 c = vec3(0.35, 0.80, 0.97);
  c = mix(c, vec3(0.15, 0.55, 0.90), smoothstep(0.0, 300.0, d));
  c = mix(c, vec3(0.07, 0.32, 0.75), smoothstep(300.0, 2500.0, d));
  c = mix(c, vec3(0.04, 0.14, 0.45), smoothstep(2500.0, 5500.0, d));
  c = mix(c, vec3(0.12, 0.02, 0.30), smoothstep(5500.0, 8500.0, d));
  return mix(c, vec3(0.45, 0.00, 0.55), smoothstep(8500.0, 11000.0, d));
}

// Bottom-side sea topography shading: shallower shelves light azure -> deeper trenches deep dark blue
vec3 undersideSeaCol(float h) {
  float d = max(-h, 0.0);
  vec3 c = vec3(0.42, 0.84, 0.98);
  c = mix(c, vec3(0.18, 0.62, 0.94), smoothstep(0.0, 500.0, d));
  c = mix(c, vec3(0.08, 0.36, 0.78), smoothstep(500.0, 2600.0, d));
  c = mix(c, vec3(0.035, 0.17, 0.50), smoothstep(2600.0, 5400.0, d));
  c = mix(c, vec3(0.015, 0.075, 0.30), smoothstep(5400.0, 8200.0, d));
  return mix(c, vec3(0.008, 0.032, 0.17), smoothstep(8200.0, 11000.0, d));
}

vec3 irPal(float i) {
  if (i < 0.5) return vec3(1.00, 0.88, 0.15);
  if (i < 1.5) return vec3(1.00, 0.55, 0.08);
  if (i < 2.5) return vec3(0.95, 0.15, 0.15);
  if (i < 3.5) return vec3(0.85, 0.10, 0.60);
  if (i < 4.5) return vec3(0.50, 0.20, 0.90);
  return vec3(0.92, 0.96, 1.00);
}

float visible(float h) {
  if (uLOS < 0.5) return 1.0;
  for (int i = 1; i < 400; i++) {
    float t = float(i) / 400.0;
    if (H(mix(uObsUv, vUv, t)) > mix(uObsAlt, h, t) + 2.0) return 0.0;
  }
  return 1.0;
}

float tempC(float lat, float lonD, float h) {
  float la = radians(lat);
  float dc = uDecLag;
  float c = max(cos(la), 1e-4);
  float Hh = acos(clamp(-(sin(la) / c) * tan(dc), -1.0, 1.0));
  float Qn = max(Hh * sin(la) * sin(dc) + cos(la) * cos(dc) * sin(Hh), 0.0);
  // Eurasian winter continentality so Europe & Asia blanket white in Dec–Feb and thaw completely when the Sun returns to the Tropic of Cancer
  float winterFactor = clamp(-dc / 0.409, 0.0, 1.0);
  float eurasiaBand = smoothstep(35.0, 46.0, lat) * (1.0 - smoothstep(70.0, 78.0, lat))
    * smoothstep(-12.0, 6.0, lonD) * (1.0 - smoothstep(138.0, 162.0, lonD));
  float winterChill = -4.2 * winterFactor * eurasiaBand;
  return -40.0 + 72.0 * pow(Qn, 0.6) + winterChill - 6.5 * max(h, 0.0) / 1000.0;
}

float gln(float g) { return 1.0 - smoothstep(0.0, 1.3 * fwidth(g), abs(fract(g - 0.5) - 0.5)); }
float ln(float v, float w) { return 1.0 - smoothstep(0.0, w * fwidth(v), abs(v)); }

void main() {
  vec2 p = (vUv - 0.5) * 2.0;
  float r = length(p);
  if (r > 1.0) discard;

  float h = vH;
  bool flatOceanActive = (uFlatOcean > 0.5 && uUnderside < 0.5 && (uMode < 3.5 || uMode > 4.5));
  float hDisp = flatOceanActive ? max(h, 0.0) : h;
  float lat = 90.0 - 180.0 * r;
  float lonD = degrees(atan(p.x, -p.y));
  vec2 px = 1.0 / vec2(uN);
  float dx = (Heff(vUv + vec2(px.x, 0.0)) - Heff(vUv - vec2(px.x, 0.0))) * uHS;
  float dy = (Heff(vUv + vec2(0.0, px.y)) - Heff(vUv - vec2(0.0, px.y))) * uHS;
  vec3 n = normalize(vec3(-dx, -dy, 2.0 * uCell));
  if (uFacet > 0.5) {
    n = normalize(cross(dFdx(vP), dFdy(vP)));
    if (n.z < 0.0) n = -n;
  }
  if (!gl_FrontFacing) n = -n;

  float relief = clamp(0.62 + 0.6 * dot(n, normalize(vec3(-0.4, -0.5, 0.75))), 0.25, 1.4);

  // Mode 3: Dimmed terrain silhouette for Magnetic Field Only inspection
  if (uMode > 2.5 && uMode < 3.5) {
    vec3 sil = h <= 0.0 ? vec3(0.045, 0.065, 0.105) : vec3(0.115, 0.145, 0.205);
    float coast = ln(h, 1.35);
    sil = mix(sil, vec3(0.26, 0.34, 0.48), coast * 0.55);
    sil *= relief * 0.9;
    if (uGrat > 0.5) {
      float g = max(gln(lat / 30.0), gln(lonD / 30.0)) * 0.16;
      sil = mix(sil, vec3(0.32, 0.44, 0.62), g);
      sil = mix(sil, vec3(0.55, 0.62, 0.75), ln(lat, 1.2) * 0.42);
    }
    gl_FragColor = vec4(sil, 1.0);
    return;
  }

  bool undersideFace = (uUnderside > 0.5 || !gl_FrontFacing);
  vec3 col = h <= 0.0
    ? (flatOceanActive
        ? vec3(0.11, 0.30, 0.56)
        : (undersideFace ? undersideSeaCol(h) : seaCol(h)))
    : (undersideFace
        ? mix(vec3(0.14, 0.20, 0.28), vec3(0.22, 0.28, 0.38), smoothstep(0.0, 4500.0, h))
        : mix(landCol(h), antarcticaCol(h), smoothstep(-60.0, -64.0, lat)));

  if ((flatOceanActive || undersideFace) && h <= 0.0) {
    // Crisp shoreline rim so islands & coastlines read clearly on flat oceans or bottom-side sea topography
    col = mix(col, vec3(0.55, 0.90, 1.00), ln(h, 1.5) * 0.72);
  }

  // Mode 4: Bathymetry / Sea Depths Topographic Explorer
  if (uMode > 3.5 && uMode < 4.5) {
    if (h <= 0.0) {
      float d = -h;
      vec3 bc = vec3(0.26, 0.85, 0.88);
      bc = mix(bc, vec3(0.10, 0.58, 0.92), smoothstep(0.0, 450.0, d));
      bc = mix(bc, vec3(0.05, 0.32, 0.76), smoothstep(450.0, 2400.0, d));
      bc = mix(bc, vec3(0.06, 0.14, 0.52), smoothstep(2400.0, 5000.0, d));
      bc = mix(bc, vec3(0.34, 0.08, 0.64), smoothstep(5000.0, 7400.0, d));
      bc = mix(bc, vec3(0.86, 0.16, 0.58), smoothstep(7400.0, 9400.0, d));
      bc = mix(bc, vec3(1.00, 0.60, 0.24), smoothstep(9400.0, 11000.0, d));
      float contour = gln(d / 500.0) * 0.28;
      col = mix(bc, bc * 0.52, contour);
    } else {
      col = mix(vec3(0.19, 0.22, 0.27), vec3(0.32, 0.35, 0.40), smoothstep(0.0, 3500.0, h));
    }
    col = mix(col, vec3(0.65, 0.92, 1.00), ln(h, 1.3) * 0.55);
  } else if (uMode > 5.5 && uMode < 6.5) {
    // Mode 6: NASA LiDAR Super X-Ray (Canopy-Stripped Bare-Earth Local Relief Model)
    float ring1 = (
      Heff(vUv + vec2(px.x * 2.0, 0.0)) + Heff(vUv - vec2(px.x * 2.0, 0.0)) +
      Heff(vUv + vec2(0.0, px.y * 2.0)) + Heff(vUv - vec2(0.0, px.y * 2.0))
    ) * 0.25;
    float ring2 = (
      Heff(vUv + vec2(px.x * 4.5, px.y * 4.5)) + Heff(vUv + vec2(-px.x * 4.5, px.y * 4.5)) +
      Heff(vUv + vec2(px.x * 4.5, -px.y * 4.5)) + Heff(vUv - vec2(px.x * 4.5, px.y * 4.5))
    ) * 0.25;
    float localAvg = 0.55 * ring1 + 0.45 * ring2;
    float lrm = hDisp - localAvg;
    float dhx = Heff(vUv + vec2(px.x, 0.0)) - Heff(vUv - vec2(px.x, 0.0));
    float dhy = Heff(vUv + vec2(0.0, px.y)) - Heff(vUv - vec2(0.0, px.y));
    float edge = clamp(length(vec2(dhx, dhy)) / 950.0, 0.0, 1.0);
    float posRel = clamp(lrm / 180.0, 0.0, 1.0);
    float negRel = clamp(-lrm / 180.0, 0.0, 1.0);

    vec3 xr = h <= 0.0
      ? (flatOceanActive ? vec3(0.018, 0.045, 0.095) : mix(vec3(0.015, 0.035, 0.075), vec3(0.05, 0.20, 0.34), edge))
      : mix(vec3(0.025, 0.10, 0.17), vec3(0.08, 0.48, 0.64), smoothstep(0.0, 1600.0, h));
    xr = mix(xr, vec3(0.55, 0.96, 1.00), posRel * 0.75);
    xr += vec3(0.95, 0.68, 0.16) * pow(edge, 1.4) * (h > 0.0 ? 0.55 : 0.15);
    xr = mix(xr, vec3(0.02, 0.06, 0.14), negRel * 0.55);
    float xrContour = (flatOceanActive && h <= 0.0) ? 0.0 : gln(h / (h <= 0.0 ? 600.0 : 250.0)) * 0.32;
    xr = mix(xr, vec3(0.75, 0.98, 1.00), xrContour);
    xr = mix(xr, vec3(0.30, 0.95, 0.90), ln(h, 1.35) * 0.72);
    col = xr;
  } else if (uMode > 4.5 && uMode < 5.5) {
    // Mode 5: Slope Steepness & Tectonic Relief
    float dhx = Heff(vUv + vec2(px.x, 0.0)) - Heff(vUv - vec2(px.x, 0.0));
    float dhy = Heff(vUv + vec2(0.0, px.y)) - Heff(vUv - vec2(0.0, px.y));
    float slope = clamp(length(vec2(dhx, dhy)) / 2400.0, 0.0, 1.0);
    vec3 sc = vec3(0.07, 0.12, 0.22);
    sc = mix(sc, vec3(0.10, 0.52, 0.55), smoothstep(0.04, 0.22, slope));
    sc = mix(sc, vec3(0.96, 0.72, 0.18), smoothstep(0.22, 0.55, slope));
    sc = mix(sc, vec3(0.98, 0.26, 0.18), smoothstep(0.55, 0.85, slope));
    sc = mix(sc, vec3(1.00, 0.88, 0.72), smoothstep(0.85, 1.0, slope));
    col = mix(sc, vec3(0.70, 0.92, 1.00), ln(h, 1.2) * 0.45);
  } else if (uMode > 0.5 && uMode < 2.5) {
    if (uMode < 1.5) {
      col = h >= uObsAlt ? irPal(floor((h - uObsAlt) / uBand)) : col * vec3(0.42, 0.50, 0.70);
    } else {
      float vis = visible(hDisp);
      float dist = length(p - (uObsUv - 0.5) * 2.0) * 1000.0;
      vec3 sn;
      if (h <= 0.0) {
        sn = vec3(0.35, 0.78, 0.97);
      } else {
        sn = mix(vec3(0.72, 0.84, 0.30), vec3(1.00, 0.80, 0.25), smoothstep(0.0, 800.0, h));
        sn = mix(sn, vec3(1.00, 0.55, 0.20), smoothstep(800.0, 2200.0, h));
        sn = mix(sn, vec3(1.00, 0.94, 0.84), smoothstep(2200.0, 3800.0, h));
        sn *= vec3(1.10, 1.05, 0.90);
      }
      sn = mix(sn, vec3(1.00, 0.83, 0.62), 0.4 * (1.0 - exp(-dist / 700.0)));
      col = vis > 0.5 ? sn : col * vec3(0.30, 0.36, 0.55);
    }
  } else {
    float stepH = h <= 0.0 ? 1000.0 : (lat < -60.0 ? 400.0 : 500.0);
    float contourZoom = 1.0 - 0.65 * smoothstep(200.0, 1100.0, uCamDist);
    float contourAmp = (flatOceanActive && h <= 0.0) ? 0.0 : gln(h / stepH) * 0.34 * contourZoom;
    col = mix(col, col * 0.56, contourAmp);
    if (h > 0.0 && h < 450.0) {
      col = mix(col, vec3(0.70, 0.98, 0.82), ln(h, 1.3) * 0.45 * (0.45 + 0.55 * contourZoom));
    }
  }

  if (uSnow > 0.5 && (uMode < 0.5 || uMode > 6.5) && !undersideFace) {
    float T = tempC(lat, lonD, h);
    float nz = fract(sin(dot(floor(vUv * uN * 0.5), vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
    float antarcticMask = smoothstep(-60.0, -64.0, lat);
    if (h > 1.0) {
      float perm = ((lat > 58.0 && h > 1200.0) || h > 4600.0) ? 1.0 : 0.0;
      float snw = max(perm, 1.0 - smoothstep(-5.0, 2.0, T + nz * 6.0)) * (1.0 - antarcticMask);
      col = mix(col, vec3(0.93, 0.96, 1.00), snw * 0.92);
    } else {
      float ice = (1.0 - smoothstep(-16.0, -6.0, T + nz * 5.0)) * (1.0 - antarcticMask * 0.65);
      col = mix(col, vec3(0.78, 0.90, 1.00), ice * 0.85);
    }
  }

  if (uHistAlpha > 0.01) {
    vec4 histSample = texture2D(uHistTex, vUv);
    // Blend historical parchment onto terrain before final relief & day/night multiply so 3D topography stays legible
    col = mix(col, histSample.rgb, clamp(uHistAlpha * histSample.a, 0.0, 1.0));
  }

  float la = radians(lat);
  float lo = radians(lonD);
  float sa = sin(la) * sin(uSun.x) + cos(la) * cos(uSun.x) * cos(lo - uSun.y);
  float solDeg = degrees(asin(clamp(sa, -1.0, 1.0)));
  float ma = sin(la) * sin(uMoon.x) + cos(la) * cos(uMoon.x) * cos(lo - uMoon.y);
  bool isTwilightMode = uMode > 6.5;
  vec3 tint = vec3(1.0);
  if (uDN > 0.5 || isTwilightMode) {
    if (isTwilightMode) {
      float night = 0.032 + 0.085 * uMoonK * smoothstep(0.0, 0.5, ma);
      vec3 nightCol = vec3(0.14, 0.24, 0.52) * night;
      vec3 astroTwi = vec3(0.08, 0.14, 0.34);
      vec3 nautTwi = vec3(0.22, 0.32, 0.66);
      vec3 civTwi = vec3(0.78, 0.34, 0.38);
      vec3 goldHor = vec3(1.06, 0.64, 0.28);
      vec3 dayLight = vec3(0.92, 0.90, 0.86);

      tint = mix(nightCol, astroTwi, smoothstep(-18.5, -12.0, solDeg));
      tint = mix(tint, nautTwi, smoothstep(-12.0, -6.0, solDeg));
      tint = mix(tint, civTwi, smoothstep(-6.0, -1.2, solDeg));
      tint = mix(tint, goldHor, smoothstep(-1.2, 3.0, solDeg));
      tint = mix(tint, dayLight, smoothstep(3.0, 12.0, solDeg));

      // Warm horizon Dämmerung atmospheric scatter directly over surface
      float damGlow = exp(-pow((solDeg + 2.2) / 5.5, 2.0));
      col += vec3(0.32, 0.11, 0.05) * damGlow;
    } else {
      float day = smoothstep(-0.12, 0.10, sa);
      float night = 0.2 + 0.22 * uMoonK * smoothstep(0.0, 0.5, ma);
      tint = mix(vec3(0.50, 0.62, 1.00) * night * 1.3, vec3(1.00, 0.97, 0.90), day);
      col += vec3(0.22, 0.08, 0.00) * smoothstep(-0.02, 0.10, sa) * (1.0 - smoothstep(0.10, 0.30, sa));
    }
    if (undersideFace || (uMode > 3.5 && uMode < 4.5)) {
      tint = max(tint, vec3(0.72));
    }
  }
  col *= relief * tint;

  if (uTermLine > 0.5) {
    float fwSol = max(fwidth(solDeg), 0.12);
    float term0 = 1.0 - smoothstep(0.0, 1.65 * fwSol, abs(solDeg));
    float civLine = 1.0 - smoothstep(0.0, 1.3 * fwSol, abs(solDeg + 6.0));
    float nautLine = 1.0 - smoothstep(0.0, 1.3 * fwSol, abs(solDeg + 12.0));
    float astroLine = 1.0 - smoothstep(0.0, 1.3 * fwSol, abs(solDeg + 18.0));
    col = mix(col, vec3(0.36, 0.45, 0.85), astroLine * (isTwilightMode ? 0.45 : 0.25));
    col = mix(col, vec3(0.38, 0.62, 1.00), nautLine * (isTwilightMode ? 0.55 : 0.32));
    col = mix(col, vec3(0.98, 0.50, 0.24), civLine * (isTwilightMode ? 0.72 : 0.44));
    col = mix(col, vec3(1.00, 0.88, 0.34), term0 * 0.94);
  }

  if (uGrat > 0.5) {
    float gratFade = 1.0 - 0.55 * smoothstep(260.0, 1400.0, uCamDist);
    float g = max(gln(lat / 15.0), gln(lonD / 15.0)) * 0.28 * gratFade;
    col = mix(col, vec3(0.75, 0.92, 1.00), g);
    col = mix(col, vec3(1.00, 0.70, 0.20), ln(lat, 1.45) * 0.75);
    col = mix(col, vec3(1.00, 0.90, 0.30), max(ln(lat - 23.44, 1.25), ln(lat + 23.44, 1.25)) * 0.65);
  }

  gl_FragColor = vec4(col, 1.0);
}`;

function createGlowTexture(rgbaStr: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, rgbaStr);
  r.addColorStop(0.25, rgbaStr.replace('1)', '0.35)'));
  r.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function detectSoftwareGlFromContext(gl: WebGLRenderingContext | WebGL2RenderingContext | null): boolean {
  try {
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export interface EngineCallbacks {
  onSnapshot: (snap: EngineSnapshot) => void;
  onContextMenu: (menu: ContextMenuState) => void;
  onToggleMenuShortcut: () => void;
  onCupCanvasUpdate?: (sunAz: number, sunAlt: number) => void;
  onLaunchCityPairFlight?: () => void;
}

export class EarthEngine {
  private container: HTMLElement;
  private labelLayer: HTMLElement;
  private callbacks: EngineCallbacks;

  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private disk: THREE.Group;

  private farScene: THREE.Scene;
  private farCam: THREE.PerspectiveCamera;
  private farG: THREE.Group;
  private sunFar: THREE.Mesh;
  private sunFarGlow: THREE.Sprite;
  private stars: THREE.Points;

  private merc: Float32Array | null = null;
  private avN = 0;
  private avS = 0;
  private N = 1024;
  private H: Float32Array = new Float32Array(4);
  private stats = { min: 0, max: 0 };

  private uniforms: {
    uK: { value: number };
    uYoff: { value: number };
    uTex: { value: THREE.DataTexture | null };
    uN: { value: number };
    uHS: { value: number };
    uCell: { value: number };
    uSun: { value: THREE.Vector2 };
    uMoon: { value: THREE.Vector2 };
    uMoonK: { value: number };
    uGrat: { value: number };
    uDN: { value: number };
    uTermLine: { value: number };
    uMode: { value: number };
    uLOS: { value: number };
    uObsAlt: { value: number };
    uObsUv: { value: THREE.Vector2 };
    uBand: { value: number };
    uFacet: { value: number };
    uSnow: { value: number };
    uDecLag: { value: number };
    uFlatOcean: { value: number };
    uHistTex: { value: THREE.Texture | null };
    uHistAlpha: { value: number };
    uWireColor: { value: THREE.Color };
    uUnderside: { value: number };
    uCamDist: { value: number };
  };

  private terrainMat: THREE.ShaderMaterial;
  private wireMat: THREE.ShaderMaterial;
  private mesh: THREE.Mesh | null = null;
  private wire: THREE.Mesh | null = null;
  private heightTex: THREE.DataTexture | null = null;
  private historyTexCache: Partial<Record<HistoricalMapId, THREE.CanvasTexture>> = {};
  private historyFallbackTex: THREE.DataTexture;
  private minimapCanvas: HTMLCanvasElement | null = null;

  // High-resolution NASA LiDAR bare-earth local 3D terrain patch & label
  private lidarPatchGroup: THREE.Group;
  private lidarPatchMesh: THREE.Mesh | null = null;
  private lidarPatchSiteId: string | null = null;
  private lidarPatchReqSeq = 0;

  // High-detail Local Ground Explorer (18 km x 18 km metric DEM + OSM rivers/mountains/landmarks)
  private localStage: LocalGroundStage;
  private localPosX = 0;
  private localPosZ = 0;
  private localEyeAglM = 360;
  private localGroundReqSeq = 0;
  private localLabelEls: Map<string, HTMLDivElement> = new Map();
  private localGroundState: LocalGroundSnapshot = {
    active: false,
    status: 'idle',
    dataSource: 'hd-live',
    areaLabel: 'Mont Blanc',
    centerLat: 45.833,
    centerLon: 6.865,
    radiusKm: LOCAL_RADIUS_KM,
    resolutionM: 28,
    minAltM: 0,
    maxAltM: 4808,
    eyeAglM: 360,
    reliefScale: 1.35,
    wireframe: false,
    showRivers: true,
    showLabels: true,
    filter: 'all',
    pinnedOffline: false,
    features: [],
    waterwaysCount: 0,
    savedAreas: [],
    errorText: null,
  };

  private rim: THREE.Mesh;
  private water: THREE.Mesh;
  private slice: THREE.Mesh;

  private sun: THREE.Mesh;
  private sunGlow: THREE.Sprite;
  private moon: THREE.Mesh;
  private moonGlow: THREE.Sprite;
  private sunRing: THREE.Line;
  private moonRing: THREE.Line;
  private sunPin: THREE.Line;
  private moonPin: THREE.Line;
  private smGroup: THREE.Object3D[];
  private celestialPivot: THREE.Group;

  private trackG: THREE.Group;
  private anaTropicRings: THREE.Line[] = [];
  private anaL: THREE.Line;
  private anaG: THREE.Line;
  private anaGDots: THREE.Points;
  private anaKeyNodes: THREE.Points;
  private anaSunHotspot: THREE.Sprite;
  private anaSunHotspotRing: THREE.Line;
  private anaGlobeSun: THREE.Mesh;
  private anaGlobeSunGlow: THREE.Sprite;
  private anaGlobeRay: THREE.Line;
  private anaKeyMeta: Array<{
    kind: 'cancer' | 'equinox' | 'capricorn';
    label: string;
    dateStr: string;
    pos: THREE.Vector3;
    el: HTMLDivElement;
  }> = [];

  private moonTrackG: THREE.Group;
  private moonAnaL: THREE.Line;
  private moonAnaG: THREE.Line;
  private moonAnaDots: THREE.Points;

  // Lighthouse NPC 3D Daylight Shadow + Gnomon Pole + 24h Shadow Curve + 1x Vitamin D Ring
  private npcShadowGroup: THREE.Group;
  private npcShadowMat: THREE.MeshBasicMaterial;
  private npcPoleGroup: THREE.Group;
  private npcShadowRod: THREE.Line;
  private npc24hShadowPivot: THREE.Group;
  private npc24hShadowLines: THREE.LineSegments;
  private npc24hShadowKey = '';
  private _npcM4 = new THREE.Matrix4();
  private npcVitDRingMat: THREE.LineBasicMaterial;
  private npcVitDRing: THREE.Line;

  // 2nd Sun Caustic Cusp inside main 3D scene
  private cuspGroup: THREE.Group;
  private cuspOrb: THREE.Mesh;
  private cuspGlow: THREE.Sprite;
  private cuspPin: THREE.Line;
  private cuspNephroid: THREE.Line;
  private cuspRays: THREE.LineSegments;
  private cuspLabelEl: HTMLDivElement;

  private kobayashiSystem: KobayashiOuterWorldsSystem;
  private wanderingStarsSystem: WanderingStarsSystem;
  private wandererLabelEls: Map<string, HTMLDivElement> = new Map();
  private domeHeight = DEFAULT_DOME_HEIGHT;
  private domeConvexity = DEFAULT_DOME_CONVEXITY;
  private firmamentShape: FirmamentShapeMode = DEFAULT_FIRMAMENT_SHAPE;
  private firmamentWaterIor = DEFAULT_FIRMAMENT_WATER_IOR;
  private firmamentShellThickness = DEFAULT_FIRMAMENT_SHELL_THICKNESS;
  private kobaN1LabelEl: HTMLDivElement;
  private kobaLandsLabelEl: HTMLDivElement;
  private kobaHotspotLabelEl: HTMLDivElement;
  private kobaOuterRingLabelEl: HTMLDivElement;
  private selectedKobayashiLandId: number | null = null;
  private kobayashiPinsGroup: THREE.Group;
  private kobayashiPinEntries: Array<{
    land: KobayashiLandDef;
    holder: THREE.Group;
    ring: THREE.Mesh;
    pos: THREE.Vector3;
    el: HTMLDivElement;
    lastSel?: boolean;
  }> = [];

  // Polar Dielectric Vortex Beam & Globe Umbral Shadow Cone
  private eclipseCauseMode: EclipseCauseMode = 'globeUmbra';
  private polarVortexGroup: THREE.Group;
  private sunMoonChordLine: THREE.Line;
  private sunMoonGroundLine: THREE.Line;
  private polarPinchColumn: THREE.Mesh;
  private polarPinchRing: THREE.Mesh;
  private polarPinchHalo: THREE.Sprite;
  private polarCrossMarker: THREE.Mesh;
  private globeUmbraGroup: THREE.Group;
  private globeUmbraCone: THREE.Mesh;

  private magSystem: MagneticSystem;
  private auroraSystem: AuroraSystem;
  private bathymetryFlow: BathymetryFlowSystem;
  private bathymetryFlowBuilt = false;
  private flightSystem: FlightSystem;
  private flightRadarLayer: FlightRadarLayer;
  private yachtSystem: YachtSystem;
  private prevFlatOceansBeforeYacht: boolean | null = null;
  private raceSystem: RaceSystem;
  private prevFlatOceansBeforeRace: boolean | null = null;
  private prevFlipBeforeRace: number | null = null;
  private prevModeBeforeRace: TerrainMode | null = null;
  private prevTrenchLabelsBeforeRace: boolean | null = null;
  private prevSunMoonBeforeRace: boolean | null = null;
  private prevSunTrackBeforeRace: boolean | null = null;
  private prevDayNightBeforeRace: boolean | null = null;
  private prevSimTBeforeRace: number | null = null;
  private virtualRaceSteer = 0;
  private virtualRaceThrottle = 0;
  private virtualRaceBoost = false;
  private freeFlightSystem: FreeFlightSystem;
  private geoOverlay3D: GeoOverlay3D | null = null;
  private timeZonesOverlay: TimeZonesOverlay;
  private historyNamesOverlay: HistoryNamesOverlay;
  private minimapHasDem = false;
  private onSelectGeoInfo: ((info: GeoInfoCardData) => void) | null = null;
  private onSelectHistoryName: ((entry: HistoricalNameEntry) => void) | null = null;
  private virtualFlightSteer = 0;
  private virtualFlightPitch = 0;
  private virtualFlightThrottleDelta = 0;
  private virtualFlightBoost = false;
  private cableSystem: SubseaCableSystem;
  private issSystem: IssSystem;
  private diversionGroup: THREE.Group;
  private activeDiversionId: string | null = null;
  private lastDiversionRenderKey = '';
  private diversionOriginPin: THREE.Group | null = null;
  private diversionStopPin: THREE.Group | null = null;
  private diversionDestPin: THREE.Group | null = null;
  private diversionPlannedLine: THREE.Line | null = null;
  private diversionFlatChordLine: THREE.Line | null = null;
  private diversionActualLine: THREE.Line | null = null;
  private cityPairGroup: THREE.Group;
  private cityPairStops: CityPairEndpoint[] = [];
  private cityPairDrawMode = false;
  private cityPairGcKm: number | null = null;
  private cityPairFlatKm: number | null = null;
  private cityPairLegKm: number[] = [];
  private cityPairCumKm: number[] = [0];
  private lastCityPairRenderKey = '';
  private cityPairStopTowers: LeuchtturmHandle[] = [];
  private cityPairStopRings: THREE.Mesh[] = [];
  private cityPairStopPositions: THREE.Vector3[] = [];
  private cityPairStopEls: HTMLDivElement[] = [];
  private cityPairStopOffsets: Array<{ dx: number; dy: number }> = [];
  private cityPairBadgeCleanups: Array<() => void> = [];
  private cityPairGcLine: THREE.Line | null = null;
  private cityPairFlatLine: THREE.Line | null = null;
  private cityPairPlane: THREE.Group | null = null;
  private cityPairDistEl: HTMLDivElement;
  private cityPairDistTextEl: HTMLSpanElement;
  private cityPairDistFlyBtnEl: HTMLButtonElement;
  private cityPairDistOffset = { dx: 0, dy: 0 };
  private cityPairFlightActive = false;
  private cityPairFlightPaused = false;
  private cityPairFlightCamMode: CityPairFlightCameraMode = 'chase';
  private cityPairFlightSpeedMult = 800;
  private cityPairFlightProgress = 0;
  private cityPairFlightAltKm = 18;
  private cityPairFlightCurLat = 0;
  private cityPairFlightCurLon = 0;
  private cityPairFlightHeadingDeg = 0;
  private cityPairFlightLegIndex = 0;
  private cityPairFlightLookYaw = 0;
  private cityPairFlightLookPitch = 0;
  private cityPairFlightCamZoom = 1.0;
  private _cpPosPrev = new THREE.Vector3();
  private _cpPosNext = new THREE.Vector3();
  private _cpMidPos = new THREE.Vector3();
  private _cpNorm = new THREE.Vector3();
  private _cpUp = new THREE.Vector3();
  private _cpFwd = new THREE.Vector3();
  private _cpRight = new THREE.Vector3();
  private _cpFwdPrev = new THREE.Vector3();
  private _cpTurnDelta = new THREE.Vector3();
  private weatherSystem: WeatherSystem;
  private disasterSystem: DisasterSystem;
  private constellationSystem: ConstellationSystem;
  private constellationLabelEls: Map<string, HTMLDivElement> = new Map();
  private skyDome: THREE.Mesh;
  private skyUniforms: {
    uSunDir: { value: THREE.Vector3 };
    uUp: { value: THREE.Vector3 };
    uDayFactor: { value: number };
    uOpacity: { value: number };
    uTwilight: { value: number };
  };
  private sceneFog: THREE.FogExp2;
  private wxLabelEls: Map<string, HTMLDivElement> = new Map();
  private airportLabelEls: Map<string, HTMLDivElement> = new Map();
  private portLabelEls: Map<string, HTMLDivElement> = new Map();
  private cernActive = false;
  private cernMode: CernMagneticMode = 'oneRing';
  private cernVortexTwist = true;
  private cernLabelEl: HTMLDivElement;
  private leuchtturm: LeuchtturmHandle;
  private npcAltHandle: THREE.Group;
  private npcAltHandleMat: THREE.MeshBasicMaterial;
  private npcGroundRing: THREE.Line;
  private npcPlumbLine: THREE.Line;
  private npcHintEl: HTMLDivElement;
  private walkBobPhase = 0;
  private cockpitYaw = 0;
  private cockpitPitch = -0.22;
  private bowYaw = 0;
  private bowPitch = -0.06;
  private issYaw = 0;
  private issPitch = -0.82;

  // Dec 14 Union Glacier TFE & Atmospheric Vision Dome visualizer (Union Glacier / Punta Arenas / Observer)
  private tfeUnionMode = false;
  private tfeStationId: VisionDomeStationId = 'unionGlacier';
  private stripDaylightForStars = false;
  private tfeGroup: THREE.Group;
  private tfeCampPivot: THREE.Group;
  private tfeDialRing: THREE.Line;
  private tfeDialCross: THREE.LineSegments;
  private tfeObsOrbitRing: THREE.Line;
  private tfeObservedBeam: THREE.Line;
  private tfeObsOrb: THREE.Group;
  private tfeFlatBeam: THREE.Line;
  private tfeCuspBeam: THREE.Line;
  private tfeSunToDomeRay: THREE.Line;
  private tfeShadowBeam: THREE.Line;
  private tfeFlatShadowBeam: THREE.Line;
  private tfeSecondSunShadowBeam: THREE.Line;
  private tfeObsShadowLoop: THREE.LineLoop;
  private tfeFlatShadowArc: THREE.LineSegments;
  private tfeSecondSunShadowArc: THREE.LineSegments;
  private tfePoleGroup: THREE.Group;
  private tfeBendArc: THREE.Line;
  private tfeRimStarRing: THREE.Line;
  private tfeVisionDomeGroup: THREE.Group;
  private tfeSunriseMarker: THREE.Group;
  private tfeSunsetMarker: THREE.Group;
  private tfeNorthEl: HTMLDivElement;
  private tfeSouthEl: HTMLDivElement;
  private tfeEastEl: HTMLDivElement;
  private tfeWestEl: HTMLDivElement;
  private tfeObsLabelEl: HTMLDivElement;
  private tfeFlatLabelEl: HTMLDivElement;
  private tfeLastRingKey = '';
  private tfeRingSunriseAz: number | null = null;
  private tfeRingSunsetAz: number | null = null;
  private tfeRingSunriseUtcMs: number | null = null;
  private tfeRingSunsetUtcMs: number | null = null;
  private tfeShadowCacheKey = '';
  private _tfeM4 = new THREE.Matrix4();

  // Distance ruler 3D objects
  private rulerGroup: THREE.Group;
  private rulerLine: THREE.Line | null = null;
  private rulerPins: THREE.Mesh[] = [];
  private rulerPoints: RulerPoint[] = [];
  private rulerActive = false;
  private lastRulerUnderside = false;
  private lastRulerGK = 0;

  // Labels & Antarctica Station Pins
  private places: PlaceEntry[] = [];
  private labelItems: LabelItem[] = [];
  private selectedAntarcticaStationId: string | null = null;
  private antarcticaPinsGroup: THREE.Group;
  private antarcticaFlagCache = new Map<string, CountryFlagBundle>();
  private antarcticaPinEntries: Array<{
    station: AntarcticaStation;
    holder: THREE.Group;
    flagPivot: THREE.Group;
    sphere: THREE.Mesh;
    ring: THREE.Mesh;
    pos: THREE.Vector3;
    el: HTMLDivElement;
    lastSel?: boolean;
  }> = [];
  private _antProjVis = new Uint8Array(64);
  private _antProjX = new Float32Array(64);
  private _antProjY = new Float32Array(64);
  private _antProjD = new Float32Array(64);
  private _antProjSc = new Float32Array(64);
  private _antOrder: number[] = [];
  private _antAcceptedX = new Float32Array(64);
  private _antAcceptedY = new Float32Array(64);
  private _anaProjVis = [false, false, false, false];
  private _anaProjX = [0, 0, 0, 0];
  private _anaProjY = [0, 0, 0, 0];

  // State
  private loaded = false;
  private loadingText = '';
  private errorText: string | null = null;
  private mode: TerrainMode = 'terrain';
  private magneticPreset: MagneticPresetId = 'kobayashiOuterRing';
  private historyMapId: HistoricalMapId = 'gleason1892';
  private historyMapOpacity = 0.78;
  private flipDeg = 0;
  private flipFromDeg = 0;
  private flipTargetDeg = 0;
  private flipAnimT = 1;
  private flipAxis: FlipAxis = 'x';
  private lastAnaKey = '';
  private lastMoonAnaAnchorMs = 0;
  private lastMoonAnaPhaseMs = -1;
  private lastSunDayKey = '';
  private lastSunDayMin = -20;
  private lastSunDayMax = 45;
  private gTarget = 0;
  private gp = 0;
  private gm = 0;
  private gK = 0;
  private gY = 0;
  private gDirty = true;
  private exDisk = 101;
  private exGlobe = 60;
  private static readonly MAX_EYE_ZOOM = 14000;
  private eyeView = false;
  private wasdTarget: WasdTarget = 'lighthouse';
  private eyeZoom = 0;
  private yaw = 0;
  private pitch = 0;
  private eyeMorphBearingRad: number | null = null;
  private lastUndersideState = false;
  private camRollDeg = 0;
  private goal: CameraGoal | null = null;
  private ride: RideSpeedMode = null;
  private simT = Date.now();
  private speed = 3600;
  private speedMag = 3600;
  private timeDir: 1 | -1 = 1;
  private speedValue = '3600';
  private anaMode = false;
  private moonAnaMode = false;
  private anaAcc = 0;
  private analemmaForegroundLock = false;
  private analemmaEarthSpinDeg = 0;
  private analemmaEarthSpinAuto = false;
  private lastLockCamAzDeg = 0;
  private wireframeColor = DEFAULT_WIREFRAME_COLOR;
  private activePresetLabel = 'Live Sky · 1h/s Default';
  private activeEclipseId: string | null = null;

  private obs = { u: 0.5, v: 0.5, ground: 0, agl: 0, bonus: 0, alt: 0 };
  private layers: LayerToggles = {
    water: true,
    flatOceans: false,
    graticule: true,
    dayNight: true,
    terminatorLine: false,
    sunMoon: true,
    peakLabels: true,
    cityLabels: true,
    trenchLabels: true,
    lidarLabels: false,
    geoLabels: true,
    autoCullZoomLabels: true,
    magLines: false,
    magDots: false,
    magRings: false,
    seaDots: false,
    seaLines: false,
    flightRoutes: false,
    flightRadar: false,
    yachtRoutes: false,
    subseaCables: false,
    issOrbit: false,
    weatherClouds: false,
    disasters: false,
    historyMap: false,
    historyNames: false,
    aurora: false,
    legend: true,
    seasonalSnow: false,
    sunTrack: true,
    tropicLabels: true,
    moonTrack: false,
    radialTimeZones: false,
    actualTimeZones: false,
    constellations: false,
    wanderingStars: true,
    coffeeCup: false,
    secondSunCusp: false,
    kobayashiOuter: true,
    polarEclipseBeam: false,
    antarcticaPins: true,
    visionDome: false,
    altitudeSlice: true,
    faceted: false,
    wireframe: true,
    navRig: false,
  };
  private analemmaTiltUnlocked = false;
  private autoMeshLod = false;
  private lastAutoLodMs = 0;

  private keys: Record<string, boolean> = {};
  private pointerDownPos: [number, number] | null = null;
  private rightPointerDownPos: [number, number] | null = null;
  private lastPointerPos: [number, number] | null = null;
  private npcDragMode: 'none' | 'move' | 'lift' = 'none';
  private npcDragMoved = false;
  private npcDragStartY = 0;
  private npcDragStartSlider = 0;
  private activeTouches: Map<number, { x: number; y: number }> = new Map();
  private prevPinchDist: number | null = null;
  private prevPinchMid: [number, number] | null = null;
  private prevPinchAngle: number | null = null;
  private pinchTwistAccum = 0;
  private hadMultiTouch = false;
  private lookYawVel = 0;
  private lookPitchVel = 0;
  private touchMoveStep: { f: number; sd: number } = { f: 0, sd: 0 };
  private raycaster = new THREE.Raycaster();
  private ndc = new THREE.Vector2();
  private invMatrix = new THREE.Matrix4();

  private pointWeatherEnabled = false;
  private obsWeather: ObsWeatherInfo = {
    status: 'idle',
    placeName: 'Mt. Everest',
    lat: 27.988,
    lon: 86.925,
    tempC: null,
    humidityPct: null,
    pressureHpa: null,
    windKmh: null,
    windDirDeg: null,
    cloudTotalPct: null,
    wmoCode: null,
    wmoLabel: 'Weather off',
    precipKind: 'none',
  };
  private obsWeatherCache: Map<string, ObsWeatherInfo> = new Map();
  private obsWeatherReqSeq = 0;
  private obsWeatherDebounceTimer: number | null = null;

  private frameId = 0;
  private disposed = false;
  private lastTime = performance.now();
  private hudTimer = 0;

  // Reusable math temporaries
  private _v3 = new THREE.Vector3();
  private _v3b = new THREE.Vector3();
  private _v3c = new THREE.Vector3();
  private _v3d = new THREE.Vector3();
  private _v3e = new THREE.Vector3();
  private _v3f = new THREE.Vector3();
  private _v3g = new THREE.Vector3();
  private _q1 = new THREE.Quaternion();
  private _q2 = new THREE.Quaternion();
  private _m4 = new THREE.Matrix4();
  private _sph = new THREE.Spherical();
  private _up = new THREE.Vector3(0, 1, 0);
  private _sunPos = new THREE.Vector3();
  private _moonPos = new THREE.Vector3();
  private _ds = new THREE.Vector3();
  private _dm = new THREE.Vector3();
  private _domVisCache = new WeakMap<HTMLElement, { vis: boolean; transform: string; z: string; border: string }>();

  private cleanupFns: Array<() => void> = [];

  constructor(container: HTMLElement, labelLayer: HTMLElement, callbacks: EngineCallbacks) {
    this.container = container;
    this.labelLayer = labelLayer;
    this.callbacks = callbacks;

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.isSoftwareGl = detectSoftwareGlFromContext(this.renderer.getContext());
    const maxPr = Math.min(window.innerWidth, window.innerHeight) < 640 ? 1.5 : 2;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, maxPr));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setClearColor(0x03050a, 1);
    this.renderer.autoClear = false;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = null;
    this.sceneFog = new THREE.FogExp2(0x4f7eb8, 0);
    this.scene.fog = this.sceneFog;

    this.skyUniforms = {
      uSunDir: { value: new THREE.Vector3(0.4, 0.5, 0.7).normalize() },
      uUp: { value: new THREE.Vector3(0, 1, 0) },
      uDayFactor: { value: 0.85 },
      uOpacity: { value: 0 },
      uTwilight: { value: 0 },
    };
    const skyMat = new THREE.ShaderMaterial({
      uniforms: this.skyUniforms,
      side: THREE.BackSide,
      depthWrite: false,
      depthTest: true,
      transparent: true,
      fog: false,
      vertexShader: `
        varying vec3 vWorldDir;
        void main() {
          vWorldDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uSunDir, uUp;
        uniform float uDayFactor, uOpacity, uTwilight;
        varying vec3 vWorldDir;
        void main() {
          if (uOpacity < 0.01) discard;
          vec3 d = normalize(vWorldDir);
          float h = dot(d, normalize(uUp));
          float horizBand = exp(-max(h, 0.0) * (uTwilight > 0.5 ? 4.3 : 5.2));
          float belowFade = smoothstep(-0.32, 0.04, h);

          // Day / Golden-Crimson Dämmerung / Deep Night sky palette
          vec3 dayZenith = vec3(0.08, 0.28, 0.62);
          vec3 dayHorizon = vec3(0.56, 0.78, 0.96);
          vec3 twiZenith = uTwilight > 0.5 ? vec3(0.05, 0.09, 0.28) : vec3(0.09, 0.14, 0.34);
          vec3 twiHorizon = uTwilight > 0.5 ? vec3(0.98, 0.42, 0.16) : vec3(0.88, 0.48, 0.24);
          vec3 nightZenith = uTwilight > 0.5 ? vec3(0.005, 0.009, 0.025) : vec3(0.015, 0.025, 0.065);
          vec3 nightHorizon = uTwilight > 0.5 ? vec3(0.025, 0.048, 0.115) : vec3(0.06, 0.11, 0.22);

          float tDay = smoothstep(0.32, 0.85, uDayFactor);
          float tTwi = smoothstep(0.02, 0.38, uDayFactor) * (1.0 - smoothstep(0.42, 0.82, uDayFactor));

          vec3 zen = mix(nightZenith, dayZenith, tDay);
          zen = mix(zen, twiZenith, tTwi);
          vec3 hor = mix(nightHorizon, dayHorizon, tDay);
          hor = mix(hor, twiHorizon, tTwi);

          vec3 col = mix(zen, hor, horizBand);
          // Warm solar forward-scatter glow in Dämmerung direction
          float sunDot = max(0.0, dot(d, normalize(uSunDir)));
          col += vec3(1.0, 0.66, 0.30) * pow(sunDot, 8.0) * (0.28 + (uTwilight > 0.5 ? 0.72 : 0.55) * tTwi);
          col += vec3(1.0, 0.92, 0.76) * pow(sunDot, 64.0) * (0.45 * tDay + 0.4 * tTwi);

          // Let night stars shine through zenith in dark night / twilight mode
          float nightSkyAlpha = mix(uTwilight > 0.5 ? 0.68 : 0.82, 1.0, max(tDay, horizBand * 0.85));
          gl_FragColor = vec4(col, uOpacity * belowFade * nightSkyAlpha);
        }
      `,
    });
    this.skyDome = new THREE.Mesh(new THREE.SphereGeometry(24000, 40, 24), skyMat);
    this.skyDome.renderOrder = -60;
    this.skyDome.frustumCulled = false;
    this.scene.add(this.skyDome);

    // Studio environment + balanced warm/cool lighting for the 3D warm-stone Leuchtturm
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x33281e, 1.3);
    const keyLight = new THREE.DirectionalLight(0xfff1d6, 2.2);
    keyLight.position.set(600, 1100, 750);
    this.scene.add(hemiLight, keyLight);

    this.camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.4, 100000);
    this.camera.position.set(0, 538, 1435);

    this.renderer.domElement.style.touchAction = 'none';
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.maxPolarAngle = Math.PI * 0.482;
    this.controls.minDistance = 8;
    this.controls.maxDistance = 90000;
    this.controls.rotateSpeed = 0.78;
    this.controls.panSpeed = 0.95;
    this.controls.zoomSpeed = 1.25;
    this.controls.screenSpacePanning = false;
    // Intuitive Google Maps mobile controls: 1-finger pan on flat terrain (rotate on globe); 2-finger pinch/tilt/twist handled natively
    this.controls.touches = {
      ONE: THREE.TOUCH.PAN,
      TWO: THREE.TOUCH.DOLLY_ROTATE,
    };
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.085;
    this.controls.update();

    this.disk = new THREE.Group();
    this.scene.add(this.disk);

    this.historyFallbackTex = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1, THREE.RGBAFormat);
    this.historyFallbackTex.needsUpdate = true;

    this.uniforms = {
      uK: { value: 0 },
      uYoff: { value: 0 },
      uTex: { value: null },
      uN: { value: 2 },
      uHS: { value: 101 / M_PER_UNIT },
      uCell: { value: 1 },
      uSun: { value: new THREE.Vector2() },
      uMoon: { value: new THREE.Vector2() },
      uMoonK: { value: 0.5 },
      uGrat: { value: 1 },
      uDN: { value: 1 },
      uTermLine: { value: 0 },
      uMode: { value: 0 },
      uLOS: { value: 0 },
      uObsAlt: { value: 0 },
      uObsUv: { value: new THREE.Vector2(0.5, 0.5) },
      uBand: { value: 500 },
      uFacet: { value: 0 },
      uSnow: { value: 0 },
      uDecLag: { value: 0 },
      uFlatOcean: { value: 0 },
      uHistTex: { value: this.historyFallbackTex },
      uHistAlpha: { value: 0 },
      uWireColor: { value: new THREE.Color(DEFAULT_WIREFRAME_COLOR) },
      uUnderside: { value: 0 },
      uCamDist: { value: 1900 },
    };

    this.terrainMat = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      vertexShader: TERRAIN_VERT,
      fragmentShader: TERRAIN_FRAG,
      side: THREE.DoubleSide,
    });
    this.wireMat = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      vertexShader: TERRAIN_VERT,
      fragmentShader: `
        precision highp float;
        uniform vec3 uWireColor;
        uniform float uUnderside, uCamDist, uN;
        varying vec2 vUv;
        varying float vH;
        void main() {
          if (length((vUv - 0.5) * 2.0) > 1.0) discard;
          float meshDen = clamp(768.0 / max(uN, 512.0), 0.30, 1.0);
          float zoomThin = 1.0 - 0.78 * smoothstep(140.0, 950.0, uCamDist);
          if (uUnderside > 0.5 || !gl_FrontFacing) {
            if (vH <= 0.0) {
              float d = -vH;
              vec3 meshCol = vec3(0.48, 0.88, 1.00);
              meshCol = mix(meshCol, vec3(0.16, 0.54, 0.94), smoothstep(0.0, 1200.0, d));
              meshCol = mix(meshCol, vec3(0.05, 0.22, 0.68), smoothstep(1200.0, 4800.0, d));
              meshCol = mix(meshCol, vec3(0.015, 0.06, 0.32), smoothstep(4800.0, 10500.0, d));
              float alpha = mix(0.38, 0.74, smoothstep(0.0, 9500.0, d)) * meshDen * (1.0 - 0.44 * smoothstep(260.0, 1400.0, uCamDist));
              gl_FragColor = vec4(meshCol, alpha);
            } else {
              gl_FragColor = vec4(0.32, 0.44, 0.60, 0.18 * meshDen * zoomThin);
            }
            return;
          }
          gl_FragColor = vec4(uWireColor, 0.22 * meshDen * zoomThin);
        }
      `,
      wireframe: true,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    this.rim = new THREE.Mesh(
      new THREE.CylinderGeometry(DISK_RAD + 3, DISK_RAD + 3, 16, 160, 1, true),
      new THREE.MeshBasicMaterial({ color: 0x94b8e6, side: THREE.DoubleSide })
    );
    this.disk.add(this.rim);

    this.water = new THREE.Mesh(
      new THREE.PlaneGeometry(PLANE_W, PLANE_W, 128, 128),
      new THREE.ShaderMaterial({
        uniforms: {
          uK: this.uniforms.uK,
          uYoff: this.uniforms.uYoff,
          uAlpha: { value: 0.22 },
        },
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        vertexShader: `uniform float uK, uYoff; varying vec2 vUv; ${MORPH_GLSL} void main() { vUv = uv; vec3 p = morphP(position.xy, 0.0); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
        fragmentShader:
          'uniform float uAlpha; varying vec2 vUv; void main() { if (length((vUv - 0.5) * 2.0) > 1.0) discard; gl_FragColor = vec4(0.10, 0.44, 0.88, uAlpha); }',
      })
    );
    this.water.rotation.x = -Math.PI / 2;
    this.water.renderOrder = 2;
    this.disk.add(this.water);

    this.slice = new THREE.Mesh(
      new THREE.CircleGeometry(DISK_RAD, 128),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.1,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );
    this.slice.rotation.x = -Math.PI / 2;
    this.slice.visible = false;
    this.disk.add(this.slice);

    // Sun & Moon
    this.sun = new THREE.Mesh(
      new THREE.SphereGeometry(16, 24, 16),
      new THREE.MeshBasicMaterial({ color: 0xffd24a, transparent: true })
    );
    this.sunGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: createGlowTexture('rgba(255,210,80,1)'),
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.sunGlow.scale.set(190, 190, 1);
    this.sun.add(this.sunGlow);

    const lunarTex = getLunarSurfaceTexture().texture;
    this.moon = new THREE.Mesh(
      new THREE.SphereGeometry(11, 48, 32),
      new THREE.ShaderMaterial({
        uniforms: {
          uS: { value: 1 },
          uE: { value: 3 },
          uG: { value: 0 },
          uL: { value: new THREE.Vector3(0, 0, 1) },
          uMap: { value: lunarTex },
          uEclipseActive: { value: 0 },
          uEclipseInt: { value: 0 },
          uUmbraOff: { value: new THREE.Vector2(0, 0) },
        },
        vertexShader: `
          varying vec2 vUv;
          varying vec3 vN, vW, vLocalPos;
          void main() {
            vUv = uv;
            vLocalPos = normalize(position);
            vN = normalize(normalMatrix * normal);
            vW = normalize(mat3(modelMatrix) * normal);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform float uS, uE, uG, uEclipseActive, uEclipseInt;
          uniform vec3 uL;
          uniform vec2 uUmbraOff;
          uniform sampler2D uMap;
          varying vec2 vUv;
          varying vec3 vN, vW, vLocalPos;
          void main() {
            vec3 surf = texture2D(uMap, vUv).rgb;
            vec3 L = vec3(uS * sin(uE), 0.0, -cos(uE));
            float rawD = uG > 0.5
              ? dot(normalize(vW), normalize(uL))
              : dot(normalize(vN), normalize(L));
            float d = max(rawD, 0.0);
            float litMask = smoothstep(-0.02, 0.22, rawD);
            float fullLift = pow(max(d, 0.01), 0.44);
            float phaseBright = litMask * (0.64 + 0.56 * fullLift);

            vec3 earthshine = surf * vec3(0.09, 0.11, 0.17);
            vec3 sunlit = surf * vec3(1.06, 0.93, 0.58) * phaseBright;
            vec3 col = earthshine + sunlit;

            if (uEclipseActive > 0.5 && litMask > 0.02) {
              float uDist = length(vLocalPos.xy - uUmbraOff);
              float umbraMask = 1.0 - smoothstep(2.55, 3.35, uDist);
              float penumbraMask = 1.0 - smoothstep(3.2, 4.7, uDist);
              float coreDark = clamp(uDist / 2.95, 0.28, 1.0);
              vec3 bloodCol = surf * vec3(
                0.64 + 0.58 * coreDark,
                0.11 + 0.20 * coreDark * coreDark,
                0.04 + 0.06 * coreDark
              );
              col = mix(col, col * vec3(0.72, 0.62, 0.50), penumbraMask * 0.55);
              float umbraBlend = umbraMask * min(1.0, 0.65 + 0.35 * uEclipseInt);
              col = mix(col, bloodCol, umbraBlend);
            }

            gl_FragColor = vec4(col, 1.0);
          }
        `,
      })
    );
    this.moonGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: createGlowTexture('rgba(255,226,130,1)'),
        color: 0xffe282,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        opacity: 0.45,
      })
    );
    this.moonGlow.scale.set(76, 76, 1);
    this.moon.add(this.moonGlow);

    const mkLine = (n: number, c: number) => {
      const l = new THREE.Line(
        new THREE.BufferGeometry().setAttribute(
          'position',
          new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)
        ),
        new THREE.LineBasicMaterial({ color: c, transparent: true, opacity: 0.5 })
      );
      l.frustumCulled = false;
      return l;
    };

    this.celestialPivot = new THREE.Group();
    this.disk.add(this.celestialPivot);

    this.sunRing = mkLine(129, 0xffcc55);
    this.moonRing = mkLine(129, 0x99aacc);
    this.sunPin = mkLine(2, 0xffcc55);
    this.moonPin = mkLine(2, 0x99aacc);
    this.smGroup = [this.sun, this.moon, this.sunRing, this.moonRing, this.sunPin, this.moonPin];
    this.smGroup.forEach((o) => this.celestialPivot.add(o));

    // Sun yearly track (tropics + analemma)
    this.trackG = new THREE.Group();
    this.celestialPivot.add(this.trackG);
    for (const [lat, col] of [
      [23.44, 0xffa040],
      [0, 0xffffff],
      [-23.44, 0x60a0ff],
    ] as Array<[number, number]>) {
      const l = mkLine(129, col);
      this.setRing(l, ((90 - lat) / 180) * DISK_RAD, HSUN);
      (l.material as THREE.LineBasicMaterial).opacity = 0.35;
      this.anaTropicRings.push(l);
      this.trackG.add(l);
    }
    this.anaL = mkLine(366, 0xffee88);
    this.anaG = mkLine(366, 0xfbbf24);
    (this.anaG.material as THREE.LineBasicMaterial).depthTest = false;
    (this.anaL.material as THREE.LineBasicMaterial).opacity = 0.92;
    (this.anaG.material as THREE.LineBasicMaterial).opacity = 0.82;

    const sunDotGeo = new THREE.BufferGeometry();
    sunDotGeo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(53 * 3), 3));
    this.anaGDots = new THREE.Points(
      sunDotGeo,
      new THREE.PointsMaterial({
        size: 10.5,
        map: createGlowTexture('rgba(254,240,138,1)'),
        blending: THREE.AdditiveBlending,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
        depthTest: false,
      })
    );
    this.anaGDots.frustumCulled = false;

    const keyNodeGeo = new THREE.BufferGeometry();
    keyNodeGeo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(4 * 3), 3));
    keyNodeGeo.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array([
      1.0, 0.55, 0.2,
      0.22, 0.85, 0.98,
      0.38, 0.65, 1.0,
      0.22, 0.85, 0.98,
    ]), 3));
    this.anaKeyNodes = new THREE.Points(
      keyNodeGeo,
      new THREE.PointsMaterial({
        size: 16,
        map: createGlowTexture('rgba(255,255,255,1)'),
        vertexColors: true,
        blending: THREE.AdditiveBlending,
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
        depthTest: false,
      })
    );
    this.anaKeyNodes.frustumCulled = false;

    this.anaSunHotspot = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: createGlowTexture('rgba(255,210,75,1)'),
        blending: THREE.AdditiveBlending,
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
        depthTest: false,
      })
    );
    this.anaSunHotspot.scale.set(28, 28, 1);

    const hotspotPts = new Float32Array(49 * 3);
    for (let i = 0; i <= 48; i++) {
      const th = (i / 48) * Math.PI * 2;
      hotspotPts[i * 3] = Math.cos(th) * 9.5;
      hotspotPts[i * 3 + 1] = 0;
      hotspotPts[i * 3 + 2] = Math.sin(th) * 9.5;
    }
    const hsGeo = new THREE.BufferGeometry();
    hsGeo.setAttribute('position', new THREE.BufferAttribute(hotspotPts, 3));
    this.anaSunHotspotRing = new THREE.Line(
      hsGeo,
      new THREE.LineBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0.9,
        depthTest: false,
      })
    );
    this.anaSunHotspotRing.frustumCulled = false;

    // Globe Analemma Showcase sun beacon + subsolar ray connecting Figure-8 sky loop to Globe surface
    this.anaGlobeSun = new THREE.Mesh(
      new THREE.SphereGeometry(11, 20, 14),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    this.anaGlobeSun.visible = false;
    this.anaGlobeSunGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: createGlowTexture('rgba(253,224,71,1)'),
        blending: THREE.AdditiveBlending,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
      })
    );
    this.anaGlobeSunGlow.scale.set(56, 56, 1);
    this.anaGlobeSun.add(this.anaGlobeSunGlow);

    const rayGeo = new THREE.BufferGeometry();
    rayGeo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(6), 3));
    this.anaGlobeRay = new THREE.Line(
      rayGeo,
      new THREE.LineBasicMaterial({
        color: 0xfde047,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
      })
    );
    this.anaGlobeRay.visible = false;
    this.anaGlobeRay.frustumCulled = false;

    this.trackG.add(
      this.anaL,
      this.anaG,
      this.anaGDots,
      this.anaKeyNodes,
      this.anaSunHotspot,
      this.anaSunHotspotRing,
      this.anaGlobeSun,
      this.anaGlobeRay
    );

    this.timeZonesOverlay = createTimeZonesOverlay(this.labelLayer);
    this.disk.add(this.timeZonesOverlay.group);

    this.historyNamesOverlay = createHistoryNamesOverlay(this.labelLayer, (entry) => {
      this.onSelectHistoryName?.(entry);
    });
    this.disk.add(this.historyNamesOverlay.group);

    const makeAnaEl = (col: string) => {
      const el = document.createElement('div');
      el.className = 'map-label mag';
      el.style.color = col;
      el.style.display = 'none';
      el.style.pointerEvents = 'none';
      el.style.fontWeight = '700';
      el.style.textShadow = '0 1px 4px rgba(2,6,23,0.95)';
      this.labelLayer.appendChild(el);
      return el;
    };
    this.anaKeyMeta = [
      { kind: 'cancer', label: 'Cancer +23.4°N', dateStr: 'Jun 21', pos: new THREE.Vector3(), el: makeAnaEl('#fdba74') },
      { kind: 'equinox', label: 'Vernal Equinox 0°', dateStr: 'Mar 20', pos: new THREE.Vector3(), el: makeAnaEl('#67e8f9') },
      { kind: 'capricorn', label: 'Capricorn −23.4°S', dateStr: 'Dec 21', pos: new THREE.Vector3(), el: makeAnaEl('#93c5fd') },
      { kind: 'equinox', label: 'Autumn Equinox 0°', dateStr: 'Sep 22', pos: new THREE.Vector3(), el: makeAnaEl('#67e8f9') },
    ];

    // Lunar monthly track (standstill tropics + Lunar Figure-8 Analemma + 28 daily markers)
    this.moonTrackG = new THREE.Group();
    this.moonTrackG.visible = false;
    this.celestialPivot.add(this.moonTrackG);
    for (const [lat, col] of [
      [28.5, 0x818cf8],
      [0, 0x94a3b8],
      [-28.5, 0x38bdf8],
    ] as Array<[number, number]>) {
      const l = mkLine(129, col);
      this.setRing(l, ((90 - lat) / 180) * DISK_RAD, HMOON);
      (l.material as THREE.LineBasicMaterial).opacity = 0.28;
      this.moonTrackG.add(l);
    }
    this.moonAnaL = mkLine(181, 0x93c5fd);
    this.moonAnaG = mkLine(181, 0x38bdf8);
    (this.moonAnaG.material as THREE.LineBasicMaterial).depthTest = false;
    (this.moonAnaL.material as THREE.LineBasicMaterial).opacity = 0.92;
    (this.moonAnaG.material as THREE.LineBasicMaterial).opacity = 0.6;
    const moonDotGeo = new THREE.BufferGeometry();
    moonDotGeo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(28 * 3), 3));
    this.moonAnaDots = new THREE.Points(
      moonDotGeo,
      new THREE.PointsMaterial({
        size: 13,
        map: createGlowTexture('rgba(186,230,253,1)'),
        blending: THREE.AdditiveBlending,
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
      })
    );
    this.moonAnaDots.frustumCulled = false;
    this.moonTrackG.add(this.moonAnaL, this.moonAnaG, this.moonAnaDots);

    // Far space scene for Globe mode
    this.farScene = new THREE.Scene();
    this.farCam = new THREE.PerspectiveCamera(50, 1, 1e4, 3e7);
    this.farG = new THREE.Group();
    this.farG.visible = false;
    this.farScene.add(this.farG);

    this.sunFar = new THREE.Mesh(
      new THREE.SphereGeometry(SUN_RADIUS, 32, 16),
      new THREE.MeshBasicMaterial({ color: 0xfff2b0, transparent: true })
    );
    this.sunFarGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: createGlowTexture('rgba(255,215,100,1)'),
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        transparent: true,
      })
    );
    this.sunFarGlow.scale.set(600000, 600000, 1);
    this.sunFar.add(this.sunFarGlow);

    const stp = new Float32Array(3000 * 3);
    for (let i = 0; i < 3000; i++) {
      const u = Math.random() * 2 - 1;
      const t = Math.random() * Math.PI * 2;
      const r = Math.sqrt(1 - u * u);
      stp.set([1.5e7 * r * Math.cos(t), 1.5e7 * u, 1.5e7 * r * Math.sin(t)], i * 3);
    }
    const stGeo = new THREE.BufferGeometry();
    stGeo.setAttribute('position', new THREE.BufferAttribute(stp, 3));
    this.stars = new THREE.Points(
      stGeo,
      new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, transparent: true })
    );
    this.constellationSystem = createConstellationSystem(1.44e7);
    this.farG.add(this.stars, this.sunFar, this.constellationSystem.group);

    // Polar Dielectric Vortex Chord Beam & Central North Pole Pinch Column
    this.polarVortexGroup = new THREE.Group();
    this.polarVortexGroup.visible = false;
    this.celestialPivot.add(this.polarVortexGroup);

    this.sunMoonChordLine = new THREE.Line(
      new THREE.BufferGeometry().setAttribute(
        'position',
        new THREE.Float32BufferAttribute(new Float32Array(2 * 3), 3)
      ),
      new THREE.LineBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.92,
      })
    );
    this.sunMoonChordLine.frustumCulled = false;

    this.sunMoonGroundLine = new THREE.Line(
      new THREE.BufferGeometry().setAttribute(
        'position',
        new THREE.Float32BufferAttribute(new Float32Array(2 * 3), 3)
      ),
      new THREE.LineBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.52,
      })
    );
    this.sunMoonGroundLine.frustumCulled = false;

    this.polarPinchColumn = new THREE.Mesh(
      new THREE.CylinderGeometry(14, 28, 360, 28, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.24,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    this.polarPinchColumn.position.set(0, 180, 0);

    this.polarPinchRing = new THREE.Mesh(
      new THREE.TorusGeometry(24, 3.2, 12, 48),
      new THREE.MeshBasicMaterial({
        color: 0xf59e0b,
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    this.polarPinchRing.rotation.x = Math.PI / 2;
    this.polarPinchRing.position.set(0, (HSUN + HMOON) * 0.5, 0);

    this.polarPinchHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: createGlowTexture('rgba(249,115,22,1)'),
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        transparent: true,
        opacity: 0.35,
      })
    );
    this.polarPinchHalo.position.set(0, (HSUN + HMOON) * 0.5, 0);
    this.polarPinchHalo.scale.set(160, 160, 1);

    this.polarCrossMarker = new THREE.Mesh(
      new THREE.SphereGeometry(6.5, 16, 12),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.95 })
    );

    this.polarVortexGroup.add(
      this.sunMoonChordLine,
      this.sunMoonGroundLine,
      this.polarPinchColumn,
      this.polarPinchRing,
      this.polarPinchHalo,
      this.polarCrossMarker
    );

    // Globe Umbral Shadow Cone (extends anti-solar from Globe Earth out to MOON_DIST)
    this.globeUmbraGroup = new THREE.Group();
    this.globeUmbraGroup.visible = false;
    this.celestialPivot.add(this.globeUmbraGroup);
    const rEarthGlobe = DISK_RAD / Math.PI;
    const coneLen = MOON_DIST + 1400;
    this.globeUmbraCone = new THREE.Mesh(
      new THREE.CylinderGeometry(230, rEarthGlobe, coneLen, 48, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xb91c1c,
        transparent: true,
        opacity: 0.14,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    this.globeUmbraCone.position.set(0, coneLen * 0.5, 0);
    this.globeUmbraGroup.add(this.globeUmbraCone);

    // 2nd Sun Caustic Cusp group inside main 3D disk
    this.cuspGroup = new THREE.Group();
    this.cuspGroup.visible = false;
    this.disk.add(this.cuspGroup);

    this.cuspOrb = new THREE.Mesh(
      new THREE.SphereGeometry(12, 24, 16),
      new THREE.MeshBasicMaterial({ color: 0xffefb3, transparent: true, opacity: 0.95 })
    );
    this.cuspGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: createGlowTexture('rgba(255,220,120,1)'),
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        opacity: 0.95,
      })
    );
    this.cuspGlow.scale.set(170, 170, 1);
    this.cuspOrb.add(this.cuspGlow);
    this.cuspGroup.add(this.cuspOrb);

    this.cuspPin = mkLine(2, 0xfcd34d);
    (this.cuspPin.material as THREE.LineBasicMaterial).opacity = 0.72;
    this.cuspGroup.add(this.cuspPin);

    this.cuspNephroid = mkLine(129, 0xffe484);
    (this.cuspNephroid.material as THREE.LineBasicMaterial).opacity = 0.78;
    this.cuspGroup.add(this.cuspNephroid);

    const rayCount = 26;
    this.cuspRays = new THREE.LineSegments(
      new THREE.BufferGeometry().setAttribute(
        'position',
        new THREE.Float32BufferAttribute(new Float32Array(rayCount * 2 * 3), 3)
      ),
      new THREE.LineBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.52 })
    );
    this.cuspRays.frustumCulled = false;
    this.cuspGroup.add(this.cuspRays);

    this.cuspLabelEl = document.createElement('div');
    this.cuspLabelEl.className = 'map-label pk';
    this.cuspLabelEl.textContent = '✦ 2nd Sun (Caustic Cusp)';
    this.cuspLabelEl.style.color = '#fde68a';
    this.cuspLabelEl.style.display = 'none';
    this.labelLayer.appendChild(this.cuspLabelEl);

    // Kobayashi Outer 32 Lands + Cold Glacial Ice + 2nd-Sun Outer Hotspot + Gold/Teal Rim
    this.kobayashiSystem = createKobayashiOuterWorldsSystem();
    this.disk.add(this.kobayashiSystem.group);
    const mkKobaBadge = (text: string, color: string, border: string) => {
      const el = document.createElement('div');
      el.className = 'map-label';
      el.textContent = text;
      el.style.color = color;
      el.style.borderColor = border;
      el.style.background = 'rgba(4, 10, 24, 0.84)';
      el.style.fontSize = '10px';
      el.style.pointerEvents = 'none';
      el.style.display = 'none';
      this.labelLayer.appendChild(el);
      return el;
    };
    this.kobaN1LabelEl = mkKobaBadge('N1 Outer-World Ring', '#c4b5fd', 'rgba(167,139,250,0.6)');
    this.kobaLandsLabelEl = mkKobaBadge('Kobayashi Map (Jan 1907) · 32 Outer Lands', '#e2e8f0', 'rgba(125,211,252,0.72)');
    this.kobaHotspotLabelEl = mkKobaBadge('✦ Apparent 2nd Sun · Dome Caustic', '#a5f3fc', 'rgba(34,211,238,0.88)');
    this.kobaHotspotLabelEl.style.fontWeight = '700';
    this.kobaHotspotLabelEl.style.boxShadow = '0 0 12px rgba(34,211,238,0.38)';
    this.kobaOuterRingLabelEl = mkKobaBadge('Kobayashi 1907 Outer Ring', '#fde047', 'rgba(250,204,21,0.65)');
    this.kobayashiPinsGroup = new THREE.Group();
    this.kobayashiPinsGroup.visible = false;
    this.disk.add(this.kobayashiPinsGroup);
    this.initKobayashiPins();

    // Wandering Stars (Mercury, Venus, Mars, Jupiter, Saturn) & Celestial Band inside Aqueous Sphere Firmament
    this.wanderingStarsSystem = createWanderingStarsSystem();
    this.disk.add(this.wanderingStarsSystem.group);
    for (const wEntry of this.wanderingStarsSystem.entries) {
      const t = wEntry.telemetry;
      const el = document.createElement('div');
      el.className = 'map-label';
      el.style.color = '#f8fafc';
      el.style.borderColor = `#${t.colorHex.toString(16).padStart(6, '0')}`;
      el.style.background = 'rgba(4, 10, 24, 0.84)';
      el.style.fontSize = '10px';
      el.style.pointerEvents = 'auto';
      el.style.cursor = 'pointer';
      el.style.display = 'none';
      el.textContent = `${t.symbol} ${t.name}`;
      el.addEventListener('pointerdown', (e) => e.stopPropagation());
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        this.focusWanderingStar(wEntry.id);
      });
      this.labelLayer.appendChild(el);
      this.wandererLabelEls.set(wEntry.id, el);
    }

    // Magnetic system (toroidal flowing polarity dots + rings + CERN LHC engine)
    this.magSystem = createMagneticSystem();
    const initPixelRatio = this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2);
    this.magSystem.uniforms.uPixelRatio.value = initPixelRatio;
    this.magSystem.uniforms.uResolution.value.set(window.innerWidth, window.innerHeight);
    this.disk.add(
      this.magSystem.ringGroup,
      this.magSystem.fieldLines,
      this.magSystem.fieldDots,
      this.magSystem.cernGroup
    );

    // Northern Lights (Arctic Aurora Borealis curtains synced with magnetic dot polarity & collisions)
    this.auroraSystem = createAuroraSystem();
    this.disk.add(this.auroraSystem.group);

    // Sea Depths flowing trench & abyssal basin dots/lines (counter-flowing Red/Blue, White on collision)
    this.bathymetryFlow = createBathymetryFlowSystem((lon, lat) => this.hAt(lon, lat), true);
    this.bathymetryFlow.uniforms.uPixelRatio.value = initPixelRatio;
    this.disk.add(this.bathymetryFlow.dots, this.bathymetryFlow.lines);

    // Far-distance commercial flight routes, aircrafts & Cockpit View
    this.flightSystem = createFlightSystem((lon, lat) => this.hAt(lon, lat));
    this.disk.add(this.flightSystem.group);

    // Real-time ADS-B & 24h Day yellow-plane Flight Radar overlay
    this.flightRadarLayer = createFlightRadarLayer(() => {
      if (!this.disposed) this.emitSnapshot();
    });
    this.disk.add(this.flightRadarLayer.group);

    // World-Record Yacht Journeys & Bow View
    this.yachtSystem = createYachtSystem((lon, lat) => this.hAt(lon, lat));
    this.yachtSystem.setResolution(window.innerWidth, window.innerHeight);
    this.disk.add(this.yachtSystem.group);

    // Underwater Submarine Telecom Fiber Cables & Landing Stations
    this.cableSystem = createSubseaCableSystem();
    this.cableSystem.setResolution(window.innerWidth, window.innerHeight);
    this.disk.add(this.cableSystem.group);

    // International Space Station 408 km Orbit, Circular Cupola & Earth-wide Ground-Track Trails
    this.issSystem = createIssSystem();
    this.issSystem.setResolution(window.innerWidth, window.innerHeight);
    this.disk.add(this.issSystem.group);

    // Real Emergency Flight Diversions Comparison Group (Planned Great Circle vs Flat Chord vs Deviated Actual Path)
    this.diversionGroup = new THREE.Group();
    this.diversionGroup.visible = false;
    this.disk.add(this.diversionGroup);

    // Multi-Stop City Path, Twin/Multi NPC Lighthouses & Custom Route Flight Group
    this.cityPairGroup = new THREE.Group();
    this.cityPairGroup.visible = false;
    this.disk.add(this.cityPairGroup);

    const distEl = document.createElement('div');
    distEl.className = 'map-label';
    distEl.style.color = '#fde68a';
    distEl.style.borderColor = 'rgba(251,191,36,0.65)';
    distEl.style.background = 'rgba(4, 10, 24, 0.94)';
    distEl.style.fontSize = '10.5px';
    distEl.style.fontWeight = '700';
    distEl.style.pointerEvents = 'auto';
    distEl.style.cursor = 'grab';
    distEl.style.userSelect = 'none';
    distEl.style.touchAction = 'none';
    distEl.style.display = 'none';
    distEl.style.textAlign = 'center';
    distEl.style.padding = '5px 8px';
    distEl.title = 'Drag to reposition text · Click Fly Route to launch sky explorer';

    const distTextSpan = document.createElement('span');
    distTextSpan.style.display = 'block';
    const distFlyBtn = document.createElement('button');
    distFlyBtn.type = 'button';
    distFlyBtn.textContent = '✈ Fly Route & Explore Sky';
    distFlyBtn.style.cssText =
      'display:block;margin:4px auto 0;padding:3px 9px;border-radius:9999px;background:linear-gradient(90deg,#06b6d4,#0284c7);color:#020617;font-size:10px;font-weight:800;border:1px solid rgba(103,232,249,0.85);cursor:pointer;pointer-events:auto;white-space:nowrap;';
    distFlyBtn.addEventListener('pointerdown', (ev) => {
      ev.stopPropagation();
    });
    distFlyBtn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      if (this.callbacks.onLaunchCityPairFlight) {
        this.callbacks.onLaunchCityPairFlight();
      } else {
        this.startCityPairFlight('chase');
      }
    });

    distEl.appendChild(distTextSpan);
    distEl.appendChild(distFlyBtn);

    {
      let dragging = false;
      let startX = 0;
      let startY = 0;
      let origDx = 0;
      let origDy = 0;
      const onDistDown = (ev: PointerEvent) => {
        if ((ev.target as HTMLElement)?.closest('button')) return;
        if (ev.button !== 0 && ev.pointerType === 'mouse') return;
        ev.stopPropagation();
        ev.preventDefault();
        dragging = true;
        startX = ev.clientX;
        startY = ev.clientY;
        origDx = this.cityPairDistOffset.dx;
        origDy = this.cityPairDistOffset.dy;
        distEl.style.cursor = 'grabbing';
      };
      const onDistMove = (ev: PointerEvent) => {
        if (!dragging) return;
        this.cityPairDistOffset = {
          dx: origDx + (ev.clientX - startX),
          dy: origDy + (ev.clientY - startY),
        };
      };
      const onDistUp = () => {
        if (!dragging) return;
        dragging = false;
        distEl.style.cursor = 'grab';
      };
      const onDistDblClick = (ev: MouseEvent) => {
        if ((ev.target as HTMLElement)?.closest('button')) return;
        ev.stopPropagation();
        this.cityPairDistOffset = { dx: 0, dy: 0 };
      };
      distEl.addEventListener('pointerdown', onDistDown);
      distEl.addEventListener('dblclick', onDistDblClick);
      window.addEventListener('pointermove', onDistMove);
      window.addEventListener('pointerup', onDistUp);
      window.addEventListener('pointercancel', onDistUp);
      this.cleanupFns.push(() => {
        distEl.removeEventListener('pointerdown', onDistDown);
        distEl.removeEventListener('dblclick', onDistDblClick);
        window.removeEventListener('pointermove', onDistMove);
        window.removeEventListener('pointerup', onDistUp);
        window.removeEventListener('pointercancel', onDistUp);
      });
    }

    this.labelLayer.appendChild(distEl);
    this.cityPairDistEl = distEl;
    this.cityPairDistTextEl = distTextSpan;
    this.cityPairDistFlyBtnEl = distFlyBtn;

    // Real-time 3D clouds (Cumulus, Cumulonimbus, Stratus, Cirrus), wind advection & rain/snow
    this.weatherSystem = createWeatherSystem(() => this.emitSnapshot());
    this.disk.add(this.weatherSystem.group);

    // Live World Disasters (USGS Earthquakes, Active Volcanoes & Pacific Ring of Fire)
    this.disasterSystem = createDisasterSystem(() => this.emitSnapshot());
    this.disk.add(this.disasterSystem.group);

    // Gamified ~1-Minute World Geography Race System (Antarctica Circle, Telecom Cables, Yacht Current, ISS Orbit)
    this.raceSystem = createRaceSystem();
    this.disk.add(this.raceSystem.group);

    // GTAiroplane 6 free-roam flight simulator across the Plane of Inertia
    this.freeFlightSystem = createFreeFlightSystem(() => this.emitSnapshot());
    this.disk.add(this.freeFlightSystem.group);

    // Educational 3D Geography Overlay is created lazily on first GTAiroplane 6 launch
    // so TopoJSON parsing and ~100 DOM label nodes never delay initial load.

    this.cernLabelEl = document.createElement('div');
    this.cernLabelEl.className = 'map-label mag';
    this.cernLabelEl.textContent = '✦ CERN LHC · North Pole Center';
    this.cernLabelEl.style.color = '#38bdf8';
    this.cernLabelEl.style.display = 'none';
    this.labelLayer.appendChild(this.cernLabelEl);

    // High-res NASA LiDAR local 3D patch group
    this.lidarPatchGroup = new THREE.Group();
    this.lidarPatchGroup.visible = false;
    this.disk.add(this.lidarPatchGroup);

    // High-detail Local Ground Explorer stage (hidden until Ground HD preset active)
    this.localStage = new LocalGroundStage();
    this.scene.add(this.localStage.group);
    void listSavedLocalPacks().then((savedAreas) => {
      if (this.disposed) return;
      this.localGroundState = { ...this.localGroundState, savedAreas };
      this.emitSnapshot();
    });

    // Warm stone Leuchtturm (lighthouse) NPC + terrain elevation ring/tether & floating hint
    this.leuchtturm = createLeuchtturm();
    this.disk.add(this.leuchtturm.group);

    const ringPts = new Float32Array(65 * 3);
    for (let i = 0; i <= 64; i++) {
      const th = (i / 64) * Math.PI * 2;
      ringPts[i * 3] = Math.cos(th);
      ringPts[i * 3 + 1] = 0;
      ringPts[i * 3 + 2] = Math.sin(th);
    }
    const npcRingGeo = new THREE.BufferGeometry();
    npcRingGeo.setAttribute('position', new THREE.BufferAttribute(ringPts, 3));
    this.npcGroundRing = new THREE.Line(
      npcRingGeo,
      new THREE.LineBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.85 })
    );
    this.npcGroundRing.frustumCulled = false;
    this.disk.add(this.npcGroundRing);

    this.npcPlumbLine = mkLine(2, 0x38bdf8);
    (this.npcPlumbLine.material as THREE.LineBasicMaterial).opacity = 0.72;
    this.npcPlumbLine.visible = false;
    this.disk.add(this.npcPlumbLine);

    // Interactive 3D Altitude Lift Orb hovering directly above the Lighthouse spire in Map Orbit mode
    this.npcAltHandle = new THREE.Group();
    this.npcAltHandle.position.set(0, 21.6, 0);
    this.npcAltHandleMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.9,
    });
    const altOrb = new THREE.Mesh(new THREE.SphereGeometry(0.95, 16, 12), this.npcAltHandleMat);
    const altHalo = new THREE.Mesh(
      new THREE.TorusGeometry(1.65, 0.12, 8, 28),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.72 })
    );
    altHalo.rotation.x = Math.PI / 2;
    this.npcAltHandle.add(altOrb, altHalo);
    this.leuchtturm.group.add(this.npcAltHandle);

    // 3D NPC Sun Shadow + 1x Tower Height (45 deg) Vitamin D threshold ring
    this.npcShadowGroup = new THREE.Group();
    this.npcShadowMat = new THREE.MeshBasicMaterial({
      color: 0x090d16,
      transparent: true,
      opacity: 0.68,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    // Tapered lighthouse shadow silhouette stretching along +Z from (0,0,0) to (0,0,17.8) at 1x ratio
    const shadowShape = new THREE.Shape();
    shadowShape.moveTo(-2.1, 0);
    shadowShape.lineTo(-1.1, 14.4);
    shadowShape.lineTo(0, 17.8);
    shadowShape.lineTo(1.1, 14.4);
    shadowShape.lineTo(2.1, 0);
    shadowShape.closePath();
    const shadowGeo = new THREE.ShapeGeometry(shadowShape);
    shadowGeo.rotateX(Math.PI / 2); // now lies in XZ plane extending along +Z (0..17.8)
    const shadowMesh = new THREE.Mesh(shadowGeo, this.npcShadowMat);
    shadowMesh.position.y = 0.08;
    shadowMesh.renderOrder = 5;
    this.npcShadowGroup.add(shadowMesh);

    // NPC Survey Gnomon Pole (height = 17.8 matching 1x Vit-D threshold ring) + crisp shadow tip rod
    this.npcPoleGroup = new THREE.Group();
    const npcBaseMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(1.5, 2.0, 1.2, 16),
      new THREE.MeshBasicMaterial({ color: 0x1e293b })
    );
    npcBaseMesh.position.y = 0.6;
    const npcShaftMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.58, 17.8, 12),
      new THREE.MeshBasicMaterial({ color: 0xf8fafc })
    );
    npcShaftMesh.position.y = 8.9;
    const npcBandMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.54, 0.54, 4.2, 12),
      new THREE.MeshBasicMaterial({ color: 0xf59e0b })
    );
    npcBandMesh.position.y = 11.4;
    const npcCapMesh = new THREE.Mesh(
      new THREE.SphereGeometry(1.15, 14, 10),
      new THREE.MeshBasicMaterial({ color: 0xfde047 })
    );
    npcCapMesh.position.y = 18.0;
    this.npcPoleGroup.add(npcBaseMesh, npcShaftMesh, npcBandMesh, npcCapMesh);

    this.npcShadowRod = mkLine(2, 0xfbbf24);
    (this.npcShadowRod.material as THREE.LineBasicMaterial).opacity = 0.95;

    this.npc24hShadowPivot = new THREE.Group();
    const npc24Geo = new THREE.BufferGeometry();
    npc24Geo.setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array(72 * 2 * 3), 3)
    );
    this.npc24hShadowLines = new THREE.LineSegments(
      npc24Geo,
      new THREE.LineBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.78 })
    );
    this.npc24hShadowLines.frustumCulled = false;
    this.npc24hShadowPivot.add(this.npc24hShadowLines);

    const vitDRingPts = new Float32Array(65 * 3);
    for (let i = 0; i <= 64; i++) {
      const th = (i / 64) * Math.PI * 2;
      vitDRingPts[i * 3] = Math.cos(th) * 17.8;
      vitDRingPts[i * 3 + 1] = 0.06;
      vitDRingPts[i * 3 + 2] = Math.sin(th) * 17.8;
    }
    const vitDRingGeo = new THREE.BufferGeometry();
    vitDRingGeo.setAttribute('position', new THREE.BufferAttribute(vitDRingPts, 3));
    this.npcVitDRingMat = new THREE.LineBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0.72,
    });
    this.npcVitDRing = new THREE.Line(vitDRingGeo, this.npcVitDRingMat);
    this.npcVitDRing.frustumCulled = false;
    this.disk.add(
      this.npcShadowGroup,
      this.npcPoleGroup,
      this.npcShadowRod,
      this.npc24hShadowPivot,
      this.npcVitDRing
    );

    this.npcHintEl = document.createElement('div');
    this.npcHintEl.className = 'map-label npc-hint';
    this.npcHintEl.textContent = '🏮 Lighthouse NPC · WASD to move';
    this.npcHintEl.style.display = 'none';
    this.labelLayer.appendChild(this.npcHintEl);

    // Dec 14 Union Glacier TFE Anniversary 3D Camp Sundial, Sightlines & Rim-Star Guide
    this.tfeGroup = new THREE.Group();
    this.tfeGroup.visible = false;
    this.tfeCampPivot = new THREE.Group();
    this.tfeGroup.add(this.tfeCampPivot);

    const dialPts = new Float32Array(65 * 3);
    for (let i = 0; i <= 64; i++) {
      const th = (i / 64) * Math.PI * 2;
      dialPts[i * 3] = Math.cos(th) * 46;
      dialPts[i * 3 + 1] = 0.25;
      dialPts[i * 3 + 2] = Math.sin(th) * 46;
    }
    const dialGeo = new THREE.BufferGeometry();
    dialGeo.setAttribute('position', new THREE.BufferAttribute(dialPts, 3));
    this.tfeDialRing = new THREE.Line(
      dialGeo,
      new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.72 })
    );
    this.tfeDialRing.frustumCulled = false;

    // Crosshairs: N (-Z, length 54), S (+Z, length 50), E-W (X, length 46), + North pointer arrow
    const crossPts = new Float32Array([
      0, 0.28, -54, 0, 0.28, 50,
      -46, 0.28, 0, 46, 0.28, 0,
      0, 0.32, -54, -4.5, 0.32, -46,
      0, 0.32, -54, 4.5, 0.32, -46,
    ]);
    const crossGeo = new THREE.BufferGeometry();
    crossGeo.setAttribute('position', new THREE.BufferAttribute(crossPts, 3));
    this.tfeDialCross = new THREE.LineSegments(
      crossGeo,
      new THREE.LineBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.65 })
    );
    this.tfeDialCross.frustumCulled = false;

    this.tfeObsOrbitRing = mkLine(65, 0x22d3ee);
    (this.tfeObsOrbitRing.material as THREE.LineBasicMaterial).opacity = 0.42;
    this.tfeObservedBeam = mkLine(2, 0x22d3ee);
    (this.tfeObservedBeam.material as THREE.LineBasicMaterial).opacity = 0.92;
    this.tfeShadowBeam = mkLine(2, 0xf43f5e);
    (this.tfeShadowBeam.material as THREE.LineBasicMaterial).opacity = 0.95;
    this.tfeFlatShadowBeam = mkLine(2, 0xf97316);
    (this.tfeFlatShadowBeam.material as THREE.LineBasicMaterial).opacity = 0.92;
    this.tfeSecondSunShadowBeam = mkLine(2, 0x2dd4bf);
    (this.tfeSecondSunShadowBeam.material as THREE.LineBasicMaterial).opacity = 0.95;

    const obsLoopGeo = new THREE.BufferGeometry();
    obsLoopGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(72 * 3), 3));
    this.tfeObsShadowLoop = new THREE.LineLoop(
      obsLoopGeo,
      new THREE.LineBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.78 })
    );
    this.tfeObsShadowLoop.frustumCulled = false;

    const mkSegArc = (hex: number, op: number) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(72 * 2 * 3), 3));
      const ls = new THREE.LineSegments(
        g,
        new THREE.LineBasicMaterial({ color: hex, transparent: true, opacity: op })
      );
      ls.frustumCulled = false;
      return ls;
    };
    this.tfeFlatShadowArc = mkSegArc(0xf97316, 0.72);
    this.tfeSecondSunShadowArc = mkSegArc(0x2dd4bf, 0.82);

    // Union Glacier 3D Survey Gnomon Pole (H = 18 dial units)
    this.tfePoleGroup = new THREE.Group();
    const tfeBase = new THREE.Mesh(
      new THREE.CylinderGeometry(2.2, 2.8, 1.4, 16),
      new THREE.MeshBasicMaterial({ color: 0x0f172a })
    );
    tfeBase.position.y = 0.7;
    const tfeMast = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 0.75, 18.0, 14),
      new THREE.MeshBasicMaterial({ color: 0xf8fafc })
    );
    tfeMast.position.y = 9.0;
    const tfeOrangeBand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.68, 0.68, 4.5, 14),
      new THREE.MeshBasicMaterial({ color: 0xf97316 })
    );
    tfeOrangeBand.position.y = 12.2;
    const tfeFinial = new THREE.Mesh(
      new THREE.SphereGeometry(1.3, 14, 10),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    tfeFinial.position.y = 18.3;
    this.tfePoleGroup.add(tfeBase, tfeMast, tfeOrangeBand, tfeFinial);

    this.tfeBendArc = mkLine(49, 0xf472b6);
    (this.tfeBendArc.material as THREE.LineBasicMaterial).opacity = 0.88;

    // Composite 3-part reticle for Observed 360° Sun position in sky
    this.tfeObsOrb = new THREE.Group();
    const obsCore = new THREE.Mesh(
      new THREE.SphereGeometry(3.4, 16, 12),
      new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.92 })
    );
    const obsReticleInner = new THREE.Mesh(
      new THREE.TorusGeometry(6.2, 0.28, 8, 32),
      new THREE.MeshBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.85 })
    );
    const obsReticleOuter = new THREE.Mesh(
      new THREE.TorusGeometry(9.0, 0.18, 8, 32),
      new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.72 })
    );
    obsReticleOuter.rotation.x = Math.PI / 2;
    this.tfeObsOrb.add(obsCore, obsReticleInner, obsReticleOuter);

    this.tfeVisionDomeGroup = new THREE.Group();
    const visionDomeRadius = 112;
    const visionHorizonPts = new Float32Array(65 * 3);
    for (let i = 0; i <= 64; i++) {
      const th = (i / 64) * Math.PI * 2;
      visionHorizonPts[i * 3] = Math.cos(th) * visionDomeRadius;
      visionHorizonPts[i * 3 + 1] = 0.5;
      visionHorizonPts[i * 3 + 2] = Math.sin(th) * visionDomeRadius;
    }
    const vhGeo = new THREE.BufferGeometry();
    vhGeo.setAttribute('position', new THREE.BufferAttribute(visionHorizonPts, 3));
    const vhLine = new THREE.Line(
      vhGeo,
      new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.72 })
    );
    vhLine.frustumCulled = false;
    this.tfeVisionDomeGroup.add(vhLine);

    // Translucent hemispherical Atmospheric Vision Dome shell (scaled cleanly by tfeVisionDomeGroup.scale.y)
    const domeShellGeo = new THREE.SphereGeometry(
      visionDomeRadius,
      40,
      20,
      0,
      Math.PI * 2,
      0,
      Math.PI * 0.5
    );
    const domeShellMesh = new THREE.Mesh(
      domeShellGeo,
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.08,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );
    domeShellMesh.frustumCulled = false;
    this.tfeVisionDomeGroup.add(domeShellMesh);

    // 30° and 60° altitude rings on the Vision Dome shell
    for (const elevDeg of [30, 60]) {
      const elevRad = elevDeg * RAD_DEG;
      const rRing = Math.cos(elevRad) * visionDomeRadius;
      const yRing = Math.sin(elevRad) * visionDomeRadius;
      const ringPts = new Float32Array(65 * 3);
      for (let i = 0; i <= 64; i++) {
        const th = (i / 64) * Math.PI * 2;
        ringPts[i * 3] = Math.cos(th) * rRing;
        ringPts[i * 3 + 1] = yRing;
        ringPts[i * 3 + 2] = Math.sin(th) * rRing;
      }
      const rGeo = new THREE.BufferGeometry();
      rGeo.setAttribute('position', new THREE.BufferAttribute(ringPts, 3));
      const rLine = new THREE.Line(
        rGeo,
        new THREE.LineBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.22 })
      );
      rLine.frustumCulled = false;
      this.tfeVisionDomeGroup.add(rLine);
    }

    // Spherical N-S and E-W dome meridian arches
    for (let arch = 0; arch < 2; arch++) {
      const archPts = new Float32Array(49 * 3);
      const rotAng = arch * (Math.PI / 2);
      const ca = Math.cos(rotAng);
      const sa = Math.sin(rotAng);
      for (let i = 0; i <= 48; i++) {
        const ang = (i / 48) * Math.PI;
        const rLocal = Math.cos(ang) * visionDomeRadius;
        const yLocal = Math.sin(ang) * visionDomeRadius;
        archPts[i * 3] = rLocal * ca;
        archPts[i * 3 + 1] = yLocal;
        archPts[i * 3 + 2] = rLocal * sa;
      }
      const archGeo = new THREE.BufferGeometry();
      archGeo.setAttribute('position', new THREE.BufferAttribute(archPts, 3));
      const archLine = new THREE.Line(
        archGeo,
        new THREE.LineBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.34 })
      );
      archLine.frustumCulled = false;
      this.tfeVisionDomeGroup.add(archLine);
    }

    // Cardinal horizon ticks (N, E, S, W) around the Vision Dome rim
    const cardinalTickPts = new Float32Array(4 * 2 * 3);
    for (let k = 0; k < 4; k++) {
      const aRad = k * (Math.PI / 2);
      const cA = Math.cos(aRad);
      const sA = Math.sin(aRad);
      cardinalTickPts[k * 6] = cA * (visionDomeRadius - 8);
      cardinalTickPts[k * 6 + 1] = 0.6;
      cardinalTickPts[k * 6 + 2] = sA * (visionDomeRadius - 8);
      cardinalTickPts[k * 6 + 3] = cA * (visionDomeRadius + 8);
      cardinalTickPts[k * 6 + 4] = 0.6;
      cardinalTickPts[k * 6 + 5] = sA * (visionDomeRadius + 8);
    }
    const tickGeo = new THREE.BufferGeometry();
    tickGeo.setAttribute('position', new THREE.BufferAttribute(cardinalTickPts, 3));
    const tickLines = new THREE.LineSegments(
      tickGeo,
      new THREE.LineBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.78 })
    );
    tickLines.frustumCulled = false;
    this.tfeVisionDomeGroup.add(tickLines);

    // Horizon piercing markers for exact Sunrise (amber) & Sunset (coral-rose) on the dome rim
    const mkPiercingMarker = (coreHex: number, ringHex: number) => {
      const grp = new THREE.Group();
      const core = new THREE.Mesh(
        new THREE.SphereGeometry(2.8, 14, 10),
        new THREE.MeshBasicMaterial({ color: coreHex, transparent: true, opacity: 0.95 })
      );
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(4.8, 0.42, 8, 28),
        new THREE.MeshBasicMaterial({ color: ringHex, transparent: true, opacity: 0.85 })
      );
      halo.rotation.x = Math.PI / 2;
      grp.add(core, halo);
      grp.visible = false;
      return grp;
    };
    this.tfeSunriseMarker = mkPiercingMarker(0xfbbf24, 0xfef08a);
    this.tfeSunsetMarker = mkPiercingMarker(0xfb7185, 0xfda4af);

    this.tfeCampPivot.add(
      this.tfeDialRing,
      this.tfeDialCross,
      this.tfeObsOrbitRing,
      this.tfeObservedBeam,
      this.tfeShadowBeam,
      this.tfeFlatShadowBeam,
      this.tfeSecondSunShadowBeam,
      this.tfeObsShadowLoop,
      this.tfeFlatShadowArc,
      this.tfeSecondSunShadowArc,
      this.tfePoleGroup,
      this.tfeBendArc,
      this.tfeObsOrb,
      this.tfeVisionDomeGroup,
      this.tfeSunriseMarker,
      this.tfeSunsetMarker
    );

    this.tfeFlatBeam = mkLine(2, 0xf59e0b);
    (this.tfeFlatBeam.material as THREE.LineBasicMaterial).opacity = 0.88;
    this.tfeCuspBeam = mkLine(2, 0xfde047);
    (this.tfeCuspBeam.material as THREE.LineBasicMaterial).opacity = 0.68;
    this.tfeSunToDomeRay = mkLine(2, 0x38bdf8);
    (this.tfeSunToDomeRay.material as THREE.LineBasicMaterial).opacity = 0.62;

    const rimPts = new Float32Array(129 * 3);
    for (let i = 0; i <= 128; i++) {
      const th = (i / 128) * Math.PI * 2;
      rimPts[i * 3] = Math.cos(th) * (DISK_RAD - 6);
      rimPts[i * 3 + 1] = 26;
      rimPts[i * 3 + 2] = Math.sin(th) * (DISK_RAD - 6);
    }
    const rimStarGeo = new THREE.BufferGeometry();
    rimStarGeo.setAttribute('position', new THREE.BufferAttribute(rimPts, 3));
    this.tfeRimStarRing = new THREE.Line(
      rimStarGeo,
      new THREE.LineBasicMaterial({ color: 0xa78bfa, transparent: true, opacity: 0.56 })
    );
    this.tfeRimStarRing.frustumCulled = false;

    this.tfeGroup.add(this.tfeFlatBeam, this.tfeCuspBeam, this.tfeSunToDomeRay, this.tfeRimStarRing);
    this.disk.add(this.tfeGroup);

    const mkTfeLabel = (text: string, color: string, border: string) => {
      const el = document.createElement('div');
      el.className = 'map-label';
      el.textContent = text;
      el.style.color = color;
      el.style.borderColor = border;
      el.style.background = 'rgba(4, 10, 24, 0.84)';
      el.style.fontSize = '10px';
      el.style.pointerEvents = 'none';
      el.style.display = 'none';
      this.labelLayer.appendChild(el);
      return el;
    };
    this.tfeNorthEl = mkTfeLabel('N · Pole', '#e2e8f0', 'rgba(148,163,184,0.45)');
    this.tfeSouthEl = mkTfeLabel('S · 180° Rim', '#fda4af', 'rgba(244,63,94,0.5)');
    this.tfeEastEl = mkTfeLabel('🌅 Sunrise', '#fde68a', 'rgba(251,191,36,0.65)');
    this.tfeWestEl = mkTfeLabel('🌇 Sunset', '#fecdd3', 'rgba(251,113,133,0.65)');
    this.tfeObsLabelEl = mkTfeLabel('◎ 360° Observed Sun', '#67e8f9', 'rgba(34,211,238,0.65)');
    this.tfeFlatLabelEl = mkTfeLabel('⟶ Straight Flat-Disk Ray', '#fcd34d', 'rgba(245,158,11,0.6)');

    // Multi-point Distance Ruler group
    this.rulerGroup = new THREE.Group();
    this.disk.add(this.rulerGroup);

    // Antarctica 3D station pins group
    this.antarcticaPinsGroup = new THREE.Group();
    this.antarcticaPinsGroup.visible = true;
    this.disk.add(this.antarcticaPinsGroup);
    this.initAntarcticaPins();

    // Build DOM map labels
    this.places = buildAllPlaces();
    this.initLabels();

    // Bind events
    this.bindEvents();

    // Start loading elevation tiles
    void this.bootstrap();
  }

  private initAntarcticaPins() {
    const stalkGeo = new THREE.CylinderGeometry(0.42, 0.65, 16.4, 10);
    stalkGeo.translate(0, 8.2, 0);
    const sphereGeo = new THREE.SphereGeometry(2.15, 16, 12);
    const flagGeo = new THREE.PlaneGeometry(11.4, 7.2, 8, 2);
    flagGeo.translate(5.95, 12.1, 0);
    const fPos = flagGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < fPos.count; i++) {
      const fx = fPos.getX(i);
      const hoistFrac = Math.max(0, Math.min(1, (fx - 0.25) / 11.4));
      const wave = Math.sin(hoistFrac * Math.PI * 2.1) * 0.72 * Math.min(1, hoistFrac * 2.4);
      fPos.setZ(i, wave);
    }
    flagGeo.computeVertexNormals();
    const ringGeo = new THREE.RingGeometry(4.2, 6.4, 24);
    ringGeo.rotateX(-Math.PI / 2);

    for (const station of ANTARCTICA_STATIONS) {
      const flagBundle = getCountryFlagBundle(station.country, this.antarcticaFlagCache);
      const holder = new THREE.Group();
      const stalkMat = new THREE.MeshBasicMaterial({
        color: 0xe2e8f0,
        transparent: true,
        opacity: 0.92,
      });
      const stalk = new THREE.Mesh(stalkGeo, stalkMat);

      const sphereMat = new THREE.MeshBasicMaterial({
        map: flagBundle.ballTex,
      });
      const sphere = new THREE.Mesh(sphereGeo, sphereMat);
      sphere.position.y = 17.5;

      const flagPivot = new THREE.Group();
      const flagMat = new THREE.MeshBasicMaterial({
        map: flagBundle.bannerTex,
        side: THREE.DoubleSide,
      });
      const flagMesh = new THREE.Mesh(flagGeo, flagMat);
      flagPivot.add(flagMesh);

      const ringMat = new THREE.MeshBasicMaterial({
        color: station.countryHex,
        transparent: true,
        opacity: 0.65,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.position.y = 1.05;

      holder.add(stalk, flagPivot, sphere, ring);
      this.antarcticaPinsGroup.add(holder);

      const el = document.createElement('div');
      el.className = 'map-label';
      const flagImg = document.createElement('img');
      flagImg.alt = station.country;
      const deferredBundle = flagBundle;
      setTimeout(() => {
        if (!this.disposed) {
          flagImg.src = deferredBundle.dataUrl;
        }
      }, 200);
      flagImg.style.width = '14px';
      flagImg.style.height = '9px';
      flagImg.style.objectFit = 'cover';
      flagImg.style.borderRadius = '1.5px';
      flagImg.style.border = '1px solid rgba(255,255,255,0.35)';
      flagImg.style.display = 'inline-block';
      flagImg.style.verticalAlign = '-1px';
      flagImg.style.marginRight = '4px';
      const nameSpan = document.createElement('span');
      nameSpan.textContent = station.shortName;
      el.append(flagImg, nameSpan);
      el.style.borderColor = station.countryColor;
      el.style.color = '#f8fafc';
      el.style.background = 'rgba(7, 13, 27, 0.88)';
      el.style.fontSize = '10px';
      el.style.fontWeight = '600';
      el.style.padding = '2px 6px';
      el.style.cursor = 'pointer';
      el.style.pointerEvents = 'auto';
      el.style.display = 'none';
      el.onclick = (ev) => {
        ev.stopPropagation();
        this.selectAntarcticaStation(station.id, { frameCamera: true });
      };
      this.labelLayer.appendChild(el);

      this.antarcticaPinEntries.push({
        station,
        holder,
        flagPivot,
        sphere,
        ring,
        pos: new THREE.Vector3(),
        el,
      });
    }
  }

  private initKobayashiPins() {
    const stalkGeo = new THREE.CylinderGeometry(0.65, 1.0, 9.5, 8);
    stalkGeo.translate(0, 4.75, 0);
    const beaconGeo = new THREE.OctahedronGeometry(2.6, 0);
    const ringGeo = new THREE.RingGeometry(4.5, 6.8, 20);
    ringGeo.rotateX(-Math.PI / 2);

    for (const land of KOBAYASHI_OUTER_LANDS) {
      const holder = new THREE.Group();
      const pinColorHex = new THREE.Color(0xd4a853);

      const stalk = new THREE.Mesh(
        stalkGeo,
        new THREE.MeshBasicMaterial({
          color: 0x1e293b,
          transparent: true,
          opacity: 0.78,
        })
      );
      const beacon = new THREE.Mesh(
        beaconGeo,
        new THREE.MeshBasicMaterial({ color: pinColorHex })
      );
      beacon.position.y = 11.0;

      const ring = new THREE.Mesh(
        ringGeo,
        new THREE.MeshBasicMaterial({
          color: pinColorHex,
          transparent: true,
          opacity: 0.48,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      ring.position.y = 1.2;

      holder.add(stalk, beacon, ring);
      const peak = this.kobayashiSystem.landPeaks.get(land.id);
      const pos = new THREE.Vector3(
        peak ? peak.x : land.wx,
        peak ? Math.max(6, peak.y) : land.peakHeight * 0.65,
        peak ? peak.z : land.wz
      );
      holder.position.copy(pos);
      this.kobayashiPinsGroup.add(holder);

      const el = document.createElement('div');
      el.className = 'map-label';
      el.textContent = `${String(land.id).padStart(2, '0')} · ${land.name}`;
      el.style.borderColor = '#d4a853';
      el.style.color = '#fef3c7';
      el.style.background = 'rgba(15, 13, 10, 0.88)';
      el.style.fontSize = '9.5px';
      el.style.fontWeight = '600';
      el.style.padding = '2px 6px';
      el.style.cursor = 'pointer';
      el.style.pointerEvents = 'auto';
      el.style.display = 'none';
      el.onclick = (ev) => {
        ev.stopPropagation();
        this.selectKobayashiLand(land.id, { frameCamera: true });
      };
      this.labelLayer.appendChild(el);

      this.kobayashiPinEntries.push({
        land,
        holder,
        ring,
        pos,
        el,
      });
    }
  }

  private initLabels() {
    for (const entry of this.places) {
      const el = document.createElement('div');
      el.className = `map-label ${entry.type}`;
      el.textContent = entry.labelText;
      el.style.display = 'none';
      const item: LabelItem = {
        entry,
        el,
        p: new THREE.Vector3(),
        lastVis: false,
        lastOpacity: '',
        lastZ: '',
        lastTransform: '',
      };
      if (entry.type !== 'mag') {
        el.onclick = (ev) => {
          ev.stopPropagation();
          this.goToPlace(entry.id);
        };
      }
      this.labelLayer.appendChild(el);
      this.labelItems.push(item);
    }
  }

  public getPlaces(): PlaceEntry[] {
    return this.places;
  }

  private setRing(l: THREE.Line, r: number, h: number) {
    const a = l.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i <= 128; i++) {
      const t = (i / 128) * Math.PI * 2;
      a.setXYZ(i, r * Math.cos(t), h, r * Math.sin(t));
    }
    a.needsUpdate = true;
  }

  private setPin(l: THREE.Line, p: THREE.Vector3) {
    const a = l.geometry.attributes.position as THREE.BufferAttribute;
    a.setXYZ(0, p.x, p.y, p.z);
    a.setXYZ(1, p.x, 0, p.z);
    a.needsUpdate = true;
  }

  private bindEvents() {
    const dom = this.renderer.domElement;

    const onControlStart = () => {
      this.goal = null;
      if (this.ride) this.stopRide();
    };
    this.controls.addEventListener('start', onControlStart);

    const isOrbitTouchActive = () => {
      const inFlight = this.flightSystem.getStateSnapshot((lon, lat) => this.hAt(lon, lat)).cockpitView;
      const inBow = this.yachtSystem.getStateSnapshot().bowView;
      const inIss = this.issSystem.getSnapshot(this.simT).cockpitView;
      const inRace = this.raceSystem.isActive() && !this.raceSystem.isPaused();
      const inFreeFlight = this.freeFlightSystem.isActive() && !this.freeFlightSystem.isPaused();
      const inPairFly =
        this.cityPairFlightActive && this.cityPairFlightCamMode !== 'explore';
      return !(this.eyeView || this.localGroundState.active || inFlight || inBow || inIss || inRace || inFreeFlight || inPairFly);
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === 'touch') {
        this.lookYawVel = 0;
        this.lookPitchVel = 0;
        this.activeTouches.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (this.activeTouches.size === 1) {
          this.hadMultiTouch = false;
          this.pointerDownPos = [e.clientX, e.clientY];
          this.lastPointerPos = [e.clientX, e.clientY];
          this.prevPinchDist = null;
          this.prevPinchMid = null;
          this.prevPinchAngle = null;
          this.pinchTwistAccum = 0;
        } else {
          this.hadMultiTouch = true;
          this.pointerDownPos = null;
          this.lastPointerPos = null;
          const pts = Array.from(this.activeTouches.values());
          this.prevPinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
          this.prevPinchMid = [(pts[0].x + pts[1].x) * 0.5, (pts[0].y + pts[1].y) * 0.5];
          this.prevPinchAngle = Math.atan2(pts[1].y - pts[0].y, pts[1].x - pts[0].x);
          this.pinchTwistAccum = 0;
          if (isOrbitTouchActive()) {
            // Pause OrbitControls during 2-finger gesture so vertical tilt & pinch never fight or spin Earth
            this.controls.enabled = false;
            this.goal = null;
            if (this.ride) this.stopRide();
          }
        }
        return;
      }
      if (e.button === 2) {
        this.rightPointerDownPos = [e.clientX, e.clientY];
        return;
      }
      if (e.button === 0) {
        this.lookYawVel = 0;
        this.lookPitchVel = 0;
        this.pointerDownPos = [e.clientX, e.clientY];
        this.lastPointerPos = [e.clientX, e.clientY];
        const raceRunning = this.raceSystem.isActive() && !this.raceSystem.isPaused();
        if (!this.eyeView && !this.localGroundState.active && !raceRunning && !this.rulerActive) {
          const hit = this.pickNpcScreenTarget(e.clientX, e.clientY);
          if (hit === 'lift' || (hit === 'move' && (e.shiftKey || e.altKey))) {
            this.npcDragMode = 'lift';
            this.npcDragMoved = false;
            this.npcDragStartY = e.clientY;
            this.npcDragStartSlider = aglToSliderValue(this.obs.agl);
            this.controls.enabled = false;
            this.goal = null;
            if (this.ride) this.stopRide();
            this.npcAltHandleMat.color.setHex(0xfbbf24);
            dom.style.cursor = 'ns-resize';
            e.stopPropagation();
          } else if (hit === 'move') {
            this.npcDragMode = 'move';
            this.npcDragMoved = false;
            this.controls.enabled = false;
            this.goal = null;
            if (this.ride) this.stopRide();
            dom.style.cursor = 'grabbing';
            e.stopPropagation();
          }
        }
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (e.pointerType === 'touch') {
        this.activeTouches.delete(e.pointerId);
        if (this.activeTouches.size < 2) {
          this.prevPinchDist = null;
          this.prevPinchMid = null;
          this.prevPinchAngle = null;
          this.pinchTwistAccum = 0;
          if (isOrbitTouchActive()) {
            this.controls.enabled = true;
            this.controls.update();
          }
        }
        if (this.activeTouches.size === 1) {
          const rem = Array.from(this.activeTouches.values())[0];
          this.lastPointerPos = [rem.x, rem.y];
          return;
        }
        this.lastPointerPos = null;
        if (this.hadMultiTouch) {
          this.pointerDownPos = null;
          return;
        }
      } else {
        this.lastPointerPos = null;
        if (e.button === 0 && this.npcDragMode !== 'none') {
          const wasMoved = this.npcDragMoved;
          this.npcDragMode = 'none';
          this.npcDragMoved = false;
          this.controls.enabled = true;
          this.controls.update();
          this.npcAltHandleMat.color.setHex(0x38bdf8);
          dom.style.cursor = '';
          this.pointerDownPos = null;
          if (wasMoved) {
            this.scheduleObserverWeather(true);
            this.emitSnapshot();
            return;
          }
        }
        if (e.button !== 0) return;
      }
      const raceRunning = this.raceSystem.isActive() && !this.raceSystem.isPaused();
      if (this.eyeView || raceRunning || !this.pointerDownPos) {
        this.pointerDownPos = null;
        return;
      }
      const dist = Math.hypot(e.clientX - this.pointerDownPos[0], e.clientY - this.pointerDownPos[1]);
      this.pointerDownPos = null;
      const tapThreshold = e.pointerType === 'touch' ? 12 : 4;
      if (dist > tapThreshold) return;

      // Check 3D Disaster symbols first when active
      if (this.layers.disasters) {
        this.ndc.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
        this.raycaster.setFromCamera(this.ndc, this.camera);
        this.disk.updateMatrixWorld();
        const dHits = this.raycaster.intersectObjects(this.disasterSystem.getInteractiveMeshes(), false);
        if (dHits.length > 0) {
          const dId = dHits[0].object.userData?.disasterId as string | undefined;
          if (dId) {
            this.selectDisaster(dId, false);
            return;
          }
        }
      }

      // Check Flight Radar yellow planes when active
      if (this.layers.flightRadar && !this.rulerActive) {
        this.ndc.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
        this.raycaster.setFromCamera(this.ndc, this.camera);
        this.disk.updateMatrixWorld();
        const camD = this.camera.position.distanceTo(this.controls.target);
        const hitPlane = this.flightRadarLayer.pickPlaneAtRay(
          this.raycaster.ray,
          this.disk.matrixWorld,
          Math.max(5.0, camD * 0.018)
        );
        if (hitPlane) {
          this.activePresetLabel = `${hitPlane.callsign} · ${hitPlane.altFt.toLocaleString()} ft · ${hitPlane.speedKt} kt`;
          this.emitSnapshot();
          return;
        }
      }

      // Check 3D black subsea cables when visible and not actively placing ruler waypoints
      if (this.layers.subseaCables && !this.rulerActive) {
        this.ndc.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
        this.raycaster.setFromCamera(this.ndc, this.camera);
        this.disk.updateMatrixWorld();
        const camD = this.camera.position.distanceTo(this.controls.target);
        const hitCable = this.cableSystem.pickCableAtRay(
          this.raycaster.ray,
          this.disk.matrixWorld,
          Math.max(5.5, camD * 0.015)
        );
        if (hitCable) {
          this.cableSystem.setOptions({ selectedCableId: hitCable.id });
          this.activePresetLabel = `${hitCable.name} · ${hitCable.lengthKm.toLocaleString('en-US')} km`;
          this.emitSnapshot();
          return;
        }
      }

      const hit = this.raycastTerrain(e.clientX, e.clientY);
      if (!hit) return;

      if (this.cityPairDrawMode && !this.cityPairFlightActive) {
        const nextNum = this.cityPairStops.length + 1;
        let stopName = `Pt ${nextNum} (${hit.lat.toFixed(1)}°, ${hit.lon.toFixed(1)}°)`;
        let bestKm = 240;
        for (const pl of this.places) {
          if (pl.type !== 'city' && pl.type !== 'pk') continue;
          const dKm = haversineKm(hit.lat, hit.lon, pl.lat, pl.lon);
          if (dKm < bestKm) {
            bestKm = dKm;
            stopName = pl.name;
          }
        }
        this.addCityPairStop({
          id: `custom:${Date.now()}:${nextNum}`,
          name: stopName,
          lat: hit.lat,
          lon: hit.lon,
          meta: 'Map Pin',
        });
      } else if (this.rulerActive) {
        this.addRulerWaypoint(hit.lat, hit.lon, hit.alt);
      } else {
        this.obs.u = hit.u;
        this.obs.v = hit.v;
        this.obs.bonus = 0;
        if (this.gm < 0.05 && this.layers.kobayashiOuter) {
          const hx = (hit.u - 0.5) * PLANE_W;
          const hz = (0.5 - hit.v) * PLANE_W;
          const hr = Math.hypot(hx, hz);
          if (hr > DISK_RAD) {
            const hitLand = this.kobayashiSystem.findLandAtXZ(hx, hz);
            if (hitLand) {
              this.selectedKobayashiLandId = hitLand.id;
              this.selectedAntarcticaStationId = null;
              this.activePresetLabel = `Kobayashi 1907 · ${hitLand.name} (Belt ${hitLand.belt})`;
            }
          }
        }
        this.applyObserver();
        this.scheduleObserverWeather(true);
        this.emitSnapshot();
      }
    };

    const onContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      if (this.rightPointerDownPos) {
        const moveDist = Math.hypot(
          e.clientX - this.rightPointerDownPos[0],
          e.clientY - this.rightPointerDownPos[1]
        );
        this.rightPointerDownPos = null;
        if (moveDist > 5) return; // Allow smooth right-drag map panning without opening menu
      }
      const raceRunning = this.raceSystem.isActive() && !this.raceSystem.isPaused();
      if (raceRunning) return;
      const hit = this.raycastTerrain(e.clientX, e.clientY);
      const fallbackObs = this.obsGeo();
      this.callbacks.onContextMenu({
        open: true,
        x: e.clientX,
        y: e.clientY,
        hitValid: Boolean(hit),
        lat: hit ? hit.lat : (this.eyeView || this.localGroundState.active ? fallbackObs.lat : 0),
        lon: hit ? hit.lon : (this.eyeView || this.localGroundState.active ? fallbackObs.lon : 0),
        alt: hit ? hit.alt : (this.eyeView || this.localGroundState.active ? this.obs.ground : 0),
        u: hit ? hit.u : this.obs.u,
        v: hit ? hit.v : this.obs.v,
      });
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') {
        const prevTouch = this.activeTouches.get(e.pointerId);
        if (!prevTouch) return;
        const dx = e.clientX - prevTouch.x;
        const dy = e.clientY - prevTouch.y;
        this.activeTouches.set(e.pointerId, { x: e.clientX, y: e.clientY });

        const inFlight = this.flightSystem.getStateSnapshot((lon, lat) => this.hAt(lon, lat)).cockpitView;
        const inBow = this.yachtSystem.getStateSnapshot().bowView;
        const inIss = this.issSystem.getSnapshot(this.simT).cockpitView;
        const inRace = this.raceSystem.isActive() && !this.raceSystem.isPaused();
        const inFreeFlight = this.freeFlightSystem.isActive() && !this.freeFlightSystem.isPaused();
        const inPairFly =
          this.cityPairFlightActive && this.cityPairFlightCamMode !== 'explore';
        const firstPerson =
          this.eyeView ||
          this.localGroundState.active ||
          inFlight ||
          inBow ||
          inIss ||
          inRace ||
          inFreeFlight ||
          inPairFly;

        // 2-finger Google Maps gestures: Pinch = Zoom, Vertical Drag = Tilt (phi only, never spins), Twist = Rotate
        if (this.activeTouches.size >= 2) {
          const pts = Array.from(this.activeTouches.values());
          const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
          const mid: [number, number] = [(pts[0].x + pts[1].x) * 0.5, (pts[0].y + pts[1].y) * 0.5];
          const angle = Math.atan2(pts[1].y - pts[0].y, pts[1].x - pts[0].x);

          if (!firstPerson) {
            this.goal = null;
            if (this.ride) this.stopRide();
            this._v3.copy(this.camera.position).sub(this.controls.target);
            this._sph.setFromVector3(this._v3);

            if (this.prevPinchDist !== null && dist > 12 && this.prevPinchDist > 12) {
              const scale = THREE.MathUtils.clamp(this.prevPinchDist / dist, 0.72, 1.4);
              this._sph.radius = THREE.MathUtils.clamp(
                this._sph.radius * scale,
                this.controls.minDistance,
                this.controls.maxDistance
              );
            }

            let absMdy = 0;
            if (this.prevPinchMid !== null) {
              const mdy = mid[1] - this.prevPinchMid[1];
              absMdy = Math.abs(mdy);
              // Swipe 2 fingers UP -> tilt toward horizon/sky (+phi); swipe DOWN -> top-down (-phi). Theta untouched!
              const minPhi = 0.015;
              const maxPhi =
                this.gm > 0.5 || (this.analemmaTiltUnlocked && this.controls.target.y > 40)
                  ? Math.PI * 0.95
                  : Math.PI * 0.488;
              this._sph.phi = THREE.MathUtils.clamp(this._sph.phi - mdy * 0.0052, minPhi, maxPhi);
            }

            if (this.prevPinchAngle !== null) {
              const dAngle = Math.atan2(
                Math.sin(angle - this.prevPinchAngle),
                Math.cos(angle - this.prevPinchAngle)
              );
              this.pinchTwistAccum += dAngle;
              // Deadband ensures pure pinch or vertical tilt never rotates azimuth accidentally
              if (
                Math.abs(this.pinchTwistAccum) > 0.08 &&
                Math.abs(dAngle) * Math.max(40, dist * 0.45) > absMdy * 0.55
              ) {
                this._sph.theta += dAngle;
              }
            }

            this._v3.setFromSpherical(this._sph);
            this.camera.position.copy(this.controls.target).add(this._v3);
            if (this.gm <= 0.5) {
              const minY = this.analemmaTiltUnlocked
                ? 1.8
                : Math.max(1.5, this.controls.target.y + 1.0);
              if (this.camera.position.y < minY) this.camera.position.y = minY;
            }
            this.camera.lookAt(this.controls.target);

            this.prevPinchDist = dist;
            this.prevPinchMid = mid;
            this.prevPinchAngle = angle;
            return;
          }

          if (this.prevPinchDist !== null && dist > 10 && this.prevPinchDist > 10) {
            const zoomDelta = this.prevPinchDist - dist;
            if (this.localGroundState.active) {
              const pinchFactor = THREE.MathUtils.clamp(Math.exp(zoomDelta * 0.011), 0.72, 1.38);
              this.localEyeAglM = THREE.MathUtils.clamp(
                this.localEyeAglM * pinchFactor,
                15,
                22000
              );
              this.localGroundState = { ...this.localGroundState, eyeAglM: this.localEyeAglM };
            } else if (this.eyeView) {
              if (zoomDelta > 0) {
                if (this.camera.fov < 64) {
                  this.camera.fov = THREE.MathUtils.clamp(this.camera.fov + zoomDelta * 0.16, 18, 64);
                  this.camera.updateProjectionMatrix();
                } else {
                  const base = Math.max(8, this.eyeZoom);
                  this.eyeZoom = THREE.MathUtils.clamp(
                    base * Math.exp(zoomDelta * 0.009) + zoomDelta * 0.25,
                    0,
                    EarthEngine.MAX_EYE_ZOOM
                  );
                }
              } else {
                if (this.eyeZoom > 0) {
                  const nextZ = this.eyeZoom * Math.exp(zoomDelta * 0.009) + zoomDelta * 0.25;
                  this.eyeZoom = nextZ < 0.8 ? 0 : Math.max(0, nextZ);
                } else {
                  this.camera.fov = THREE.MathUtils.clamp(this.camera.fov + zoomDelta * 0.14, 18, 64);
                  this.camera.updateProjectionMatrix();
                }
              }
            } else if (inRace) {
              this.raceSystem.adjustZoom(Math.exp(zoomDelta * 0.008));
            } else if (inFreeFlight) {
              this.freeFlightSystem.adjustZoom(Math.exp(zoomDelta * 0.008));
            } else {
              this.camera.fov = THREE.MathUtils.clamp(this.camera.fov + zoomDelta * 0.14, 28, 86);
              this.camera.updateProjectionMatrix();
            }
          }

          // 2-finger slide moves observer forward/back/sideways smoothly in Lighthouse & Ground HD
          if (this.prevPinchMid !== null && (this.eyeView || this.localGroundState.active)) {
            const mdx = mid[0] - this.prevPinchMid[0];
            const mdy = mid[1] - this.prevPinchMid[1];
            this.touchMoveStep.f += mdy * 0.032;
            this.touchMoveStep.sd -= mdx * 0.032;
          }

          this.prevPinchDist = dist;
          this.prevPinchMid = mid;
          this.prevPinchAngle = angle;
          return;
        }

        if (!firstPerson) return;

        // Direct natural touch-drag look: world tracks the finger horizontally & vertically
        const touchLookGain = Math.max(0.0024, (this.camera.fov / 62) * 0.0038);
        if (this.eyeView || this.localGroundState.active) {
          this.eyeMorphBearingRad = null;
          const dYaw = -dx * touchLookGain;
          const dPitch = dy * touchLookGain;
          this.yaw += dYaw;
          this.pitch = THREE.MathUtils.clamp(this.pitch + dPitch, -1.54, 1.54);
          this.lookYawVel = dYaw * 16;
          this.lookPitchVel = dPitch * 16;
        } else if (inFlight) {
          const dYaw = -dx * touchLookGain;
          const dPitch = dy * touchLookGain;
          this.cockpitYaw = THREE.MathUtils.clamp(this.cockpitYaw + dYaw, -1.65, 1.65);
          this.cockpitPitch = THREE.MathUtils.clamp(this.cockpitPitch + dPitch, -1.25, 0.72);
          this.lookYawVel = dYaw * 14;
          this.lookPitchVel = dPitch * 14;
        } else if (inBow) {
          const dYaw = -dx * touchLookGain;
          const dPitch = dy * touchLookGain;
          this.bowYaw = THREE.MathUtils.clamp(this.bowYaw + dYaw, -1.85, 1.85);
          this.bowPitch = THREE.MathUtils.clamp(this.bowPitch + dPitch, -0.75, 0.75);
          this.lookYawVel = dYaw * 14;
          this.lookPitchVel = dPitch * 14;
        } else if (inIss) {
          const dYaw = -dx * touchLookGain;
          const dPitch = dy * touchLookGain;
          this.issYaw += dYaw;
          this.issPitch = THREE.MathUtils.clamp(this.issPitch + dPitch, -1.48, 0.25);
          this.lookYawVel = dYaw * 14;
          this.lookPitchVel = dPitch * 14;
        } else if (inRace) {
          this.raceSystem.addLookOffset(dx * touchLookGain, dy * touchLookGain);
        } else if (inFreeFlight) {
          this.freeFlightSystem.addLookOffset(dx * touchLookGain, dy * touchLookGain);
        } else if (inPairFly) {
          const dYaw = -dx * touchLookGain;
          const dPitch = dy * touchLookGain;
          this.cityPairFlightLookYaw = THREE.MathUtils.clamp(
            this.cityPairFlightLookYaw + dYaw,
            -Math.PI,
            Math.PI
          );
          this.cityPairFlightLookPitch = THREE.MathUtils.clamp(
            this.cityPairFlightLookPitch + dPitch,
            -1.2,
            1.35
          );
          this.lookYawVel = dYaw * 14;
          this.lookPitchVel = dPitch * 14;
        }
        return;
      }

      if (this.npcDragMode === 'lift') {
        const dyPx = this.npcDragStartY - e.clientY;
        if (Math.abs(dyPx) > 3) this.npcDragMoved = true;
        const nextSlider = THREE.MathUtils.clamp(this.npcDragStartSlider + dyPx * 2.15, 0, 1000);
        this.setAgl(sliderValueToAgl(nextSlider), false);
        return;
      }
      if (this.npcDragMode === 'move') {
        if (this.pointerDownPos) {
          const md = Math.hypot(e.clientX - this.pointerDownPos[0], e.clientY - this.pointerDownPos[1]);
          if (md > 3) this.npcDragMoved = true;
        }
        const hit = this.raycastTerrain(e.clientX, e.clientY);
        if (hit) {
          this.obs.u = hit.u;
          this.obs.v = hit.v;
          this.obs.bonus = 0;
          this.applyObserver();
          this.emitSnapshot();
        }
        return;
      }

      const dragging = (e.buttons & 1) !== 0;
      if (!dragging) {
        this.lastPointerPos = null;
        const raceRunning = this.raceSystem.isActive() && !this.raceSystem.isPaused();
        if (this.cityPairDrawMode && !this.cityPairFlightActive) {
          dom.style.cursor = 'crosshair';
        } else if (!this.eyeView && !this.localGroundState.active && !raceRunning && !this.rulerActive) {
          const hover = this.pickNpcScreenTarget(e.clientX, e.clientY);
          if (hover === 'lift') {
            dom.style.cursor = 'ns-resize';
            this.npcAltHandleMat.color.setHex(0xfbbf24);
          } else if (hover === 'move') {
            dom.style.cursor = 'grab';
            this.npcAltHandleMat.color.setHex(0x7dd3fc);
          } else {
            dom.style.cursor = '';
            this.npcAltHandleMat.color.setHex(0x38bdf8);
          }
        }
        return;
      }
      const dx =
        e.movementX !== 0 || !this.lastPointerPos ? e.movementX : e.clientX - this.lastPointerPos[0];
      const dy =
        e.movementY !== 0 || !this.lastPointerPos ? e.movementY : e.clientY - this.lastPointerPos[1];
      this.lastPointerPos = [e.clientX, e.clientY];

      if (this.eyeView || this.localGroundState.active) {
        this.eyeMorphBearingRad = null;
        this.yaw -= dx * 0.0032;
        this.pitch = THREE.MathUtils.clamp(this.pitch - dy * 0.0032, -1.54, 1.54);
      } else if (this.flightSystem.getStateSnapshot((lon, lat) => this.hAt(lon, lat)).cockpitView) {
        this.cockpitYaw = THREE.MathUtils.clamp(this.cockpitYaw - dx * 0.0035, -1.65, 1.65);
        this.cockpitPitch = THREE.MathUtils.clamp(this.cockpitPitch - dy * 0.0035, -1.25, 0.72);
      } else if (this.yachtSystem.getStateSnapshot().bowView) {
        this.bowYaw = THREE.MathUtils.clamp(this.bowYaw - dx * 0.0035, -1.85, 1.85);
        this.bowPitch = THREE.MathUtils.clamp(this.bowPitch - dy * 0.0035, -0.75, 0.75);
      } else if (this.issSystem.getSnapshot(this.simT).cockpitView) {
        this.issYaw = this.issYaw - dx * 0.0035;
        this.issPitch = THREE.MathUtils.clamp(this.issPitch - dy * 0.0035, -1.48, 0.25);
      } else if (this.raceSystem.isActive() && !this.raceSystem.isPaused()) {
        this.raceSystem.addLookOffset(dx * 0.0038, dy * 0.0038);
      } else if (this.freeFlightSystem.isActive() && !this.freeFlightSystem.isPaused()) {
        this.freeFlightSystem.addLookOffset(dx * 0.0038, dy * 0.0038);
      } else if (this.cityPairFlightActive && this.cityPairFlightCamMode !== 'explore') {
        this.cityPairFlightLookYaw = THREE.MathUtils.clamp(
          this.cityPairFlightLookYaw - dx * 0.0038,
          -Math.PI,
          Math.PI
        );
        this.cityPairFlightLookPitch = THREE.MathUtils.clamp(
          this.cityPairFlightLookPitch - dy * 0.0038,
          -1.2,
          1.35
        );
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (e.shiftKey) {
        // Shift + Mouse Wheel raises/lowers NPC altitude across all modes up to Sun height (6,000 km)
        const dir = e.deltaY < 0 ? 1 : -1;
        const step = Math.min(85, Math.max(8, Math.abs(e.deltaY) * 0.35));
        const curSlider = aglToSliderValue(this.obs.agl);
        const nextSlider = THREE.MathUtils.clamp(curSlider + dir * step, 0, 1000);
        this.setAgl(sliderValueToAgl(nextSlider), true);
        return;
      }
      if (this.localGroundState.active) {
        const factor = THREE.MathUtils.clamp(Math.exp(e.deltaY * 0.0022), 0.68, 1.46);
        this.localEyeAglM = THREE.MathUtils.clamp(this.localEyeAglM * factor, 15, 22000);
        this.localGroundState = { ...this.localGroundState, eyeAglM: this.localEyeAglM };
        this.emitSnapshot();
        return;
      }
      if (this.eyeView) {
        if (e.deltaY > 0) {
          if (this.camera.fov < 64) {
            this.camera.fov = THREE.MathUtils.clamp(this.camera.fov + e.deltaY * 0.04, 18, 64);
            this.camera.updateProjectionMatrix();
          } else {
            const step = Math.max(4, this.eyeZoom * 0.14);
            this.eyeZoom = THREE.MathUtils.clamp(
              this.eyeZoom + step * Math.min(2.5, Math.max(0.5, e.deltaY / 100)),
              0,
              EarthEngine.MAX_EYE_ZOOM
            );
          }
        } else if (e.deltaY < 0) {
          if (this.eyeZoom > 0) {
            const step = Math.max(4, this.eyeZoom * 0.14);
            const nextZ = this.eyeZoom - step * Math.min(2.5, Math.max(0.5, -e.deltaY / 100));
            this.eyeZoom = nextZ < 1.2 ? 0 : Math.max(0, nextZ);
          } else {
            this.camera.fov = THREE.MathUtils.clamp(this.camera.fov + e.deltaY * 0.035, 18, 64);
            this.camera.updateProjectionMatrix();
          }
        }
        this.emitSnapshot();
      } else if (this.raceSystem.isActive() && !this.raceSystem.isPaused()) {
        this.raceSystem.adjustZoom(Math.exp(e.deltaY * 0.0018));
        this.emitSnapshot();
      } else if (this.freeFlightSystem.isActive() && !this.freeFlightSystem.isPaused()) {
        this.freeFlightSystem.adjustZoom(Math.exp(e.deltaY * 0.0018));
      } else if (this.cityPairFlightActive && this.cityPairFlightCamMode === 'chase') {
        this.cityPairFlightCamZoom = THREE.MathUtils.clamp(
          this.cityPairFlightCamZoom * Math.exp(e.deltaY * 0.0016),
          0.35,
          5.5
        );
      } else if (
        this.flightSystem.getStateSnapshot((lon, lat) => this.hAt(lon, lat)).cockpitView ||
        this.yachtSystem.getStateSnapshot().bowView ||
        this.issSystem.getSnapshot(this.simT).cockpitView ||
        (this.cityPairFlightActive && this.cityPairFlightCamMode === 'cockpit')
      ) {
        this.camera.fov = THREE.MathUtils.clamp(this.camera.fov + e.deltaY * 0.04, 32, 84);
        this.camera.updateProjectionMatrix();
      }
    };

    const isTextTyping = () => {
      const el = document.activeElement as HTMLElement | null;
      if (!el) return false;
      const tag = el.tagName;
      if (tag === 'TEXTAREA') return true;
      if (tag === 'INPUT') {
        const type = (el as HTMLInputElement).type;
        return type === 'text' || type === 'search' || type === 'number';
      }
      return false;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (isTextTyping()) return;
      if (e.code === 'Space' || e.code === 'PageUp' || e.code === 'PageDown') {
        e.preventDefault();
      }
      if (this.raceSystem.isActive()) {
        if (
          e.code === 'ArrowUp' ||
          e.code === 'ArrowDown' ||
          e.code === 'ArrowLeft' ||
          e.code === 'ArrowRight'
        ) {
          e.preventDefault();
        }
        if (e.code === 'KeyC' && !e.repeat) {
          const modes: RaceCameraMode[] = [
            'high10km',
            'chase15m',
            'spotter',
            'moon',
            'cockpit',
            'overhead',
          ];
          const cur = this.raceSystem.getSnapshot().cameraMode;
          const next = modes[(modes.indexOf(cur) + 1) % modes.length];
          this.setRaceCameraMode(next);
          return;
        }
      }
      if (this.cityPairFlightActive && e.code === 'Space' && !e.repeat) {
        this.setCityPairFlightPaused(!this.cityPairFlightPaused);
        return;
      }
      if (this.freeFlightSystem.isActive()) {
        if (
          e.code === 'ArrowUp' ||
          e.code === 'ArrowDown' ||
          e.code === 'ArrowLeft' ||
          e.code === 'ArrowRight' ||
          e.code === 'Space'
        ) {
          e.preventDefault();
        }
        if (!e.repeat) {
          if (e.code === 'KeyP') {
            this.toggleFreeFlightPause();
            return;
          }
          if (e.code === 'KeyC') {
            this.freeFlightSystem.cycleCameraMode();
            return;
          }
          if (e.code === 'Digit1') {
            this.setFreeFlightAircraft('cessna');
            return;
          }
          if (e.code === 'Digit2') {
            this.setFreeFlightAircraft('airliner');
            return;
          }
          if (e.code === 'Digit3') {
            this.setFreeFlightAircraft('fighter');
            return;
          }
          if (e.code === 'Digit4') {
            this.setFreeFlightAircraft('helicopter');
            return;
          }
          if (e.code === 'Digit5') {
            this.setFreeFlightAircraft('shuttle');
            return;
          }
        }
      }
      if (e.code === 'Escape') {
        if (this.freeFlightSystem.isActive()) {
          this.stopFreeFlight();
          return;
        }
        if (this.ride) this.stopRide();
        if (this.cityPairFlightActive) {
          this.stopCityPairFlight();
          return;
        }
        if (this.cityPairDrawMode) {
          this.cityPairDrawMode = false;
          dom.style.cursor = '';
          this.emitSnapshot();
        }
        if (this.rulerActive) {
          this.rulerActive = false;
          this.emitSnapshot();
        }
        return;
      }
      if (e.code === 'KeyH' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        this.callbacks.onToggleMenuShortcut();
        return;
      }
      this.keys[e.code] = true;
    };

    const onKeyUp = (e: KeyboardEvent) => {
      this.keys[e.code] = false;
    };

    const onBlur = () => {
      for (const k in this.keys) this.keys[k] = false;
    };

    const onResize = () => {
      const maxPr = Math.min(window.innerWidth, window.innerHeight) < 640 ? 1.5 : 2;
      const pr = this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, maxPr);
      this.renderer.setPixelRatio(pr);
      this.magSystem.uniforms.uPixelRatio.value = pr;
      this.magSystem.uniforms.uResolution.value.set(window.innerWidth, window.innerHeight);
      this.bathymetryFlow.uniforms.uPixelRatio.value = pr;
      this.yachtSystem.setResolution(window.innerWidth, window.innerHeight);
      this.cableSystem.setResolution(window.innerWidth, window.innerHeight);
      this.issSystem.setResolution(window.innerWidth, window.innerHeight);
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      this.errorText = 'WebGL graphics context was interrupted. Attempting recovery…';
      this.emitSnapshot();
    };
    const onContextRestored = () => {
      this.errorText = null;
      this.emitSnapshot();
    };

    dom.addEventListener('pointerdown', onPointerDown, true);
    dom.addEventListener('pointerup', onPointerUp, true);
    dom.addEventListener('pointercancel', onPointerUp, true);
    dom.addEventListener('contextmenu', onContextMenu);
    dom.addEventListener('pointermove', onPointerMove, true);
    dom.addEventListener('wheel', onWheel, { passive: true });
    dom.addEventListener('webglcontextlost', onContextLost);
    dom.addEventListener('webglcontextrestored', onContextRestored);

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    window.addEventListener('resize', onResize);

    this.cleanupFns.push(() => {
      this.controls.removeEventListener('start', onControlStart);
      dom.removeEventListener('pointerdown', onPointerDown, true);
      dom.removeEventListener('pointerup', onPointerUp, true);
      dom.removeEventListener('pointercancel', onPointerUp, true);
      dom.removeEventListener('contextmenu', onContextMenu);
      dom.removeEventListener('pointermove', onPointerMove, true);
      dom.removeEventListener('wheel', onWheel);
      dom.removeEventListener('webglcontextlost', onContextLost);
      dom.removeEventListener('webglcontextrestored', onContextRestored);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('resize', onResize);
    });
  }

  private pickNpcScreenTarget(clientX: number, clientY: number): 'lift' | 'move' | null {
    this.disk.updateMatrixWorld();
    const baseWorld = this._v3
      .copy(this.leuchtturm.group.position)
      .applyMatrix4(this.disk.matrixWorld);
    const orbWorld = this._v3b.set(0, 21.6, 0).applyMatrix4(this.leuchtturm.group.matrixWorld);

    orbWorld.project(this.camera);
    if (orbWorld.z < 1) {
      const ox = (orbWorld.x * 0.5 + 0.5) * window.innerWidth;
      const oy = (-orbWorld.y * 0.5 + 0.5) * window.innerHeight;
      if (Math.hypot(clientX - ox, clientY - oy) <= 22) return 'lift';
    }

    baseWorld.project(this.camera);
    if (baseWorld.z < 1) {
      const bx = (baseWorld.x * 0.5 + 0.5) * window.innerWidth;
      const by = (-baseWorld.y * 0.5 + 0.5) * window.innerHeight;
      if (Math.hypot(clientX - bx, clientY - by) <= 26) return 'move';
      if (orbWorld.z < 1) {
        const ox = (orbWorld.x * 0.5 + 0.5) * window.innerWidth;
        const oy = (-orbWorld.y * 0.5 + 0.5) * window.innerHeight;
        const mx = (bx + ox) * 0.5;
        const my = (by + oy) * 0.5;
        if (Math.hypot(clientX - mx, clientY - my) <= 24) return 'move';
      }
    }
    return null;
  }

  private syncOrbitDeltaWithNpc(prevNpcWorld: THREE.Vector3) {
    if (this.eyeView || this.localGroundState.active) return;
    this.disk.updateMatrixWorld();
    const curWorld = this._v3f
      .copy(this.leuchtturm.group.position)
      .applyMatrix4(this.disk.matrixWorld);
    const dx = curWorld.x - prevNpcWorld.x;
    const dy = curWorld.y - prevNpcWorld.y;
    const dz = curWorld.z - prevNpcWorld.z;
    if (dx * dx + dy * dy + dz * dz > 1e-6) {
      this.controls.target.x += dx;
      this.controls.target.y += dy;
      this.controls.target.z += dz;
      this.camera.position.x += dx;
      this.camera.position.y += dy;
      this.camera.position.z += dz;
    }
  }

  public focusNpcOrbit() {
    if (this.eyeView) this.toggleEyeView(false, true);
    if (this.localGroundState.active) this.exitLocalGroundExplorer(true);
    this.stopRide();
    this.disk.updateMatrixWorld();
    const npcW = this.getNpcWorldPos(new THREE.Vector3());
    const off = this._v3.copy(this.camera.position).sub(this.controls.target);
    const dist = THREE.MathUtils.clamp(off.length(), 85, 950);
    const dir = off.lengthSq() > 1 ? off.normalize() : new THREE.Vector3(0, 0.48, 0.88).normalize();
    this.goal = {
      pos: npcW.clone().addScaledVector(dir, dist),
      tgt: npcW,
      n: 0,
    };
    this.emitSnapshot();
  }

  private bearingYawAtLon(lonDeg: number, bearingDeg: number): number {
    const lonRad = lonDeg * RAD_DEG;
    const bRad = bearingDeg * RAD_DEG;
    const nx = -Math.sin(lonRad);
    const nz = -Math.cos(lonRad);
    const ex = Math.cos(lonRad);
    const ez = -Math.sin(lonRad);
    const dirX = nx * Math.cos(bRad) + ex * Math.sin(bRad);
    const dirZ = nz * Math.cos(bRad) + ez * Math.sin(bRad);
    return Math.atan2(-dirX, dirZ);
  }

  private ensureGeoOverlay3D(): GeoOverlay3D {
    if (!this.geoOverlay3D) {
      this.geoOverlay3D = createGeoOverlay3D(this.labelLayer, (info) => {
        this.onSelectGeoInfo?.(info);
      });
      this.disk.add(this.geoOverlay3D.group);
    }
    return this.geoOverlay3D;
  }

  private async bootstrap() {
    try {
      // Pre-warm IndexedDB global DEM lookup immediately so it runs concurrently with WebGL setup & first paint.
      const demCachePromise = loadGlobalDemCache();

      // 1) Immediately show an interactive 3D world (Sun, Moon, Stars, Kobayashi Ring,
      //    Antarctica pins, camera controls & Steuerungskreis) before waiting on network or IndexedDB.
      this.layers.weatherClouds = false;
      this.weatherSystem.setVisible(false);
      this.setMode('terrain');
      this.setExaggeration(101);
      this.simT = Date.now();
      this.speed = 3600;
      this.speedMag = 3600;
      this.timeDir = 1;
      this.speedValue = '3600';
      this.anaMode = false;
      this.moonAnaMode = false;
      this.layers.sunTrack = true;
      this.layers.sunMoon = true;
      this.layers.dayNight = true;
      this.layers.secondSunCusp = false;
      this.layers.kobayashiOuter = true;
      this.layers.antarcticaPins = true;
      this.layers.magLines = false;
      this.layers.magDots = false;
      this.layers.magRings = false;
      this.layers.aurora = false;
      this.layers.seaDots = false;
      this.layers.seaLines = false;
      this.magneticPreset = 'kobayashiOuterRing';
      this.magSystem.setPreset('kobayashiOuterRing');
      this.uniforms.uDN.value = 1;
      this.eyeView = false;
      this.analemmaTiltUnlocked = true;
      this.controls.enabled = true;

      const aNow = astro(this.simT);
      const sunLonNow = aNow.sLon;
      const obsLatNow = THREE.MathUtils.clamp(aNow.sLat, -23.5, 23.5);
      this.setObserver(sunLonNow, obsLatNow, null, 'Live Subsolar Point');
      this.activePresetLabel = 'Kobayashi Map (Jan 1907) · 32 Outer Lands';

      const viewAspect = Math.max(
        0.55,
        (window.innerWidth || 1280) / Math.max(1, window.innerHeight || 720)
      );
      const zoomScale = viewAspect < 1.0 ? 1 + (1.0 - viewAspect) * 0.55 : 1.0;
      const focusLon = normLon(sunLonNow - 18.5);
      const focusLonRad = focusLon * RAD_DEG;
      const tgtHoriz = ((90 - 16.56) / 180) * DISK_RAD;
      const tgtPt = new THREE.Vector3(
        tgtHoriz * Math.sin(focusLonRad),
        15,
        tgtHoriz * Math.cos(focusLonRad)
      );
      const camPt = new THREE.Vector3(
        1435 * Math.sin(focusLonRad),
        538,
        1435 * Math.cos(focusLonRad)
      );
      if (zoomScale > 1.0) {
        camPt.sub(tgtPt).multiplyScalar(zoomScale).add(tgtPt);
      }
      this.camera.position.copy(camPt);
      this.camera.up.set(0, 1, 0);
      this.controls.target.copy(tgtPt);
      this.controls.update();

      // Lightweight 96x96 preview mesh (~2ms) so users can orbit, zoom & tap menus immediately
      this.buildTerrain(96, true);
      this.updateAnalemma();

      // Unlock UI and start rendering right away — never trap mobile users behind a black screen!
      this.loaded = true;
      this.loadingText = 'Loading elevation…';
      this.lastAutoLodMs = performance.now();
      this.emitSnapshot();
      this.startLoop();

      // Yield a paint frame before finishing DEM load & building vector overlays
      await new Promise<void>((res) => requestAnimationFrame(() => res()));
      if (this.disposed) return;

      // Kick off DEM cache/tile loading BEFORE constructing TopoJSON borders & river tubes
      // so any network tile requests run in parallel with JS vector overlay creation.
      const mercPromise = this.fetchMerc(demCachePromise);

      // Mount standard 3D geography overlay (borders, animated AC/DC river dots,
      // compact country-colored city cones & small mountain triangles); buildTerrain() below
      // will drape heights onto the full DEM in a single pass.
      const geoOverlay = this.ensureGeoOverlay3D();
      geoOverlay.setOptions({
        showBorders: true,
        showRivers: true,
        showCityBars: this.layers.cityLabels,
        showCityLabels: this.layers.cityLabels,
        showPeakLabels: this.layers.peakLabels,
        showGeoLabels: this.layers.geoLabels,
      });
      geoOverlay.setDetailTier('regional');
      geoOverlay.setVisible(this.gm < 0.05 && !this.isUnderside(this.flipDeg));

      // 2) Finish global DEM (cached IndexedDB first, or streamed & decoded tiles)
      const failedTiles = await mercPromise;
      if (this.disposed) return;

      const isMobile = (window.innerWidth || 1280) < 768;
      const initialDetail = this.isSoftwareGl ? 512 : isMobile ? 384 : 512;
      this.buildTerrain(initialDetail, isMobile);
      this.applyObserver();
      this.lastAutoLodMs = performance.now();
      this.loadingText =
        failedTiles > 0 ? `Elevation ready (${failedTiles} tiles offline)` : '';
      this.emitSnapshot();
      if (failedTiles > 0) {
        window.setTimeout(() => {
          if (!this.disposed && this.loadingText.startsWith('Elevation ready')) {
            this.loadingText = '';
            this.emitSnapshot();
          }
        }, 3500);
      }
    } catch (err) {
      if (this.disposed) return;
      // Even if something unexpected fails, keep the interactive preview alive
      this.loaded = true;
      this.loadingText = '';
      this.errorText = err instanceof Error ? err.message : 'Could not load global elevation tiles.';
      this.emitSnapshot();
    }
  }

  private async fetchMerc(demCachePromise?: Promise<Awaited<ReturnType<typeof loadGlobalDemCache>>>): Promise<number> {
    const cached = await (demCachePromise ?? loadGlobalDemCache());
    if (this.disposed) return 0;
    if (cached && cached.merc.length === MERC_W * MERC_W) {
      this.merc = cached.merc;
      this.avN = cached.avN;
      this.avS = cached.avS;
      return 0;
    }

    // Small 256x256 tile decoder canvas avoids allocating & reading back a 16.8 MB 2048x2048 canvas
    // and spreads pixel decoding incrementally as each tile finishes downloading.
    const tileCv = document.createElement('canvas');
    tileCv.width = 256;
    tileCv.height = 256;
    const tileCx = tileCv.getContext('2d', { willReadFrequently: true })!;
    const out = new Float32Array(MERC_W * MERC_W);

    const hosts = [
      'https://s3.amazonaws.com/elevation-tiles-prod',
      'https://elevation-tiles-prod.s3.amazonaws.com',
    ];
    const q: Array<[number, number]> = [];
    let done = 0;
    let failedTiles = 0;
    const n = 2 ** TILE_Z;
    const totalTiles = n * n;
    const center = (n - 1) * 0.5;
    for (let x = 0; x < n; x++) {
      for (let y = 0; y < n; y++) q.push([x, y]);
    }
    // Pop center-most tiles first (North Pole & core continents appear first)
    q.sort((a, b) => {
      const da = Math.hypot(a[0] - center, a[1] - center);
      const db = Math.hypot(b[0] - center, b[1] - center);
      return db - da;
    });
    let lastProgressEmitMs = 0;

    const fetchTile = async (x: number, y: number) => {
      for (let a = 0; a < 2; a++) {
        if (this.disposed) return;
        const controller = new AbortController();
        const timer = window.setTimeout(() => controller.abort(), 3500);
        try {
          const host = hosts[(x + y + a) % hosts.length];
          const r = await fetch(`${host}/terrarium/${TILE_Z}/${x}/${y}.png`, {
            mode: 'cors',
            signal: controller.signal,
          });
          if (!r.ok) throw new Error(`HTTP ${r.status}`);
          const bmp = await createImageBitmap(await r.blob(), {
            colorSpaceConversion: 'none',
            premultiplyAlpha: 'none',
          });
          try {
            if (this.disposed) return;
            tileCx.clearRect(0, 0, 256, 256);
            tileCx.drawImage(bmp, 0, 0, 256, 256);
            const px = tileCx.getImageData(0, 0, 256, 256).data;
            const baseX = x * 256;
            const baseY = y * 256;
            for (let row = 0; row < 256; row++) {
              const outRowOff = (baseY + row) * MERC_W + baseX;
              const pxRowOff = row * 1024;
              for (let col = 0; col < 256; col++) {
                const p = pxRowOff + col * 4;
                out[outRowOff + col] =
                  px[p + 3] === 0 ? 0 : px[p] * 256 + px[p + 1] + px[p + 2] / 256 - 32768;
              }
            }
          } finally {
            bmp.close();
          }
          done++;
          const nowMs = performance.now();
          if (done === totalTiles || nowMs - lastProgressEmitMs >= 260) {
            lastProgressEmitMs = nowMs;
            this.loadingText = `Loading elevation… ${done}/${totalTiles}`;
            this.emitSnapshot();
          }
          return;
        } catch {
          if (a === 0) {
            await new Promise((res) => setTimeout(res, 120));
          }
        } finally {
          window.clearTimeout(timer);
        }
      }
      // Graceful per-tile sea-level fallback (Float32Array starts zero-initialized)
      failedTiles++;
      done++;
      const nowMs = performance.now();
      if (done === totalTiles || nowMs - lastProgressEmitMs >= 260) {
        lastProgressEmitMs = nowMs;
        this.loadingText = `Loading elevation… ${done}/${totalTiles}`;
        this.emitSnapshot();
      }
    };

    const isMobile = (window.innerWidth || 1280) < 768;
    const concurrency = isMobile ? 10 : 16;
    await Promise.all(
      Array.from({ length: concurrency }, async () => {
        let t: [number, number] | undefined;
        while ((t = q.pop())) {
          if (this.disposed) return;
          await fetchTile(t[0], t[1]);
        }
      })
    );
    if (this.disposed) return failedTiles;

    this.merc = out;

    const polarAvg = (lat: number) => {
      let s = 0;
      for (let i = 0; i < 256; i++) s += this.mSample((i / 256) * 360 - 180, lat);
      return s / 256;
    };
    this.avN = polarAvg(83);
    this.avS = polarAvg(-83);

    // Only cache in IndexedDB when almost all tiles succeeded
    if (failedTiles <= 2) {
      window.setTimeout(() => {
        if (!this.disposed) {
          void saveGlobalDemCache(out, this.avN, this.avS);
        }
      }, 1500);
    }
    return failedTiles;
  }

  private mSample(lon: number, lat: number): number {
    const merc = this.merc;
    if (!merc) return 0;
    const s = Math.sin(lat * RAD_DEG);
    const fx = ((lon + 180) / 360) * MERC_W - 0.5;
    const fy = (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * MERC_W - 0.5;
    const x0 = Math.floor(fx);
    const y0 = Math.max(0, Math.min(MERC_W - 2, Math.floor(fy)));
    const tx = fx - x0;
    const ty = Math.max(0, Math.min(1, fy - y0));
    const xa = ((x0 % MERC_W) + MERC_W) % MERC_W;
    const xb = (xa + 1) % MERC_W;
    const row0 = y0 * MERC_W;
    const row1 = row0 + MERC_W;
    return (
      (merc[row0 + xa] * (1 - tx) + merc[row0 + xb] * tx) * (1 - ty) +
      (merc[row1 + xa] * (1 - tx) + merc[row1 + xb] * tx) * ty
    );
  }

  private buildHeights(n: number) {
    this.N = n;
    const H = new Float32Array(n * n);
    this.H = H;
    const merc = this.merc;
    let mn = 1e9;
    let mx = -1e9;
    const invNm1 = 2 / (n - 1);
    const fourPi = 4 * Math.PI;
    const avN = this.avN;
    const avS = this.avS;

    const sampleOne = (x: number, y: number): number => {
      const rSq = x * x + y * y;
      if (rSq > 1) return 0;
      const r = Math.sqrt(rSq);
      const lat = 90 - 180 * r;
      const lon = Math.atan2(x, -y) / RAD_DEG;
      const c = lat < -83 ? -83 : lat > 83 ? 83 : lat;
      let v = 0;
      if (merc) {
        const s = Math.sin(c * RAD_DEG);
        const fx = ((lon + 180) / 360) * MERC_W - 0.5;
        const fy = (0.5 - Math.log((1 + s) / (1 - s)) / fourPi) * MERC_W - 0.5;
        const x0 = Math.floor(fx);
        const fyFloor = Math.floor(fy);
        const y0 = fyFloor < 0 ? 0 : fyFloor > MERC_W - 2 ? MERC_W - 2 : fyFloor;
        const tx = fx - x0;
        const tyRaw = fy - y0;
        const ty = tyRaw < 0 ? 0 : tyRaw > 1 ? 1 : tyRaw;
        const xa = ((x0 % MERC_W) + MERC_W) % MERC_W;
        const xb = (xa + 1) % MERC_W;
        const row0 = y0 * MERC_W;
        const row1 = row0 + MERC_W;
        v =
          (merc[row0 + xa] * (1 - tx) + merc[row0 + xb] * tx) * (1 - ty) +
          (merc[row1 + xa] * (1 - tx) + merc[row1 + xb] * tx) * ty;
      }
      if (lat > 83 || lat < -83) {
        const w = (Math.abs(lat) - 83) / 7;
        const a = lat > 0 ? avN : avS;
        v = v * (1 - w) + a * w;
      }
      return v;
    };

    const useSupersample = n > 768;
    const o = 0.25 * invNm1;

    for (let j = 0; j < n; j++) {
      const y = j * invNm1 - 1;
      const rowBase = j * n;
      for (let i = 0; i < n; i++) {
        const x = i * invNm1 - 1;
        const v = useSupersample
          ? (sampleOne(x - o, y - o) +
              sampleOne(x + o, y - o) +
              sampleOne(x - o, y + o) +
              sampleOne(x + o, y + o)) *
            0.25
          : sampleOne(x, y);
        H[rowBase + i] = v;
        if (x * x + y * y <= 1) {
          if (v < mn) mn = v;
          if (v > mx) mx = v;
        }
      }
    }
    this.stats = { min: mn, max: mx };
  }

  private hAt(lon: number, lat: number): number {
    if (this.N < 2 || this.H.length < this.N * this.N) return 0;
    if (!Number.isFinite(lon) || !Number.isFinite(lat)) return 0;
    const [x, y] = lonLatToPlaneXY(lon, lat);
    const col = Math.round(((x / DISK_RAD + 1) / 2) * (this.N - 1));
    const row = Math.round(((y / DISK_RAD + 1) / 2) * (this.N - 1));
    const c = THREE.MathUtils.clamp(col, 0, this.N - 1);
    const r = THREE.MathUtils.clamp(row, 0, this.N - 1);
    const v = this.H[r * this.N + c];
    return Number.isFinite(v) ? v : 0;
  }

  private hUV(u: number, v: number): number {
    if (this.N < 2 || this.H.length < this.N * this.N) return 0;
    if (!Number.isFinite(u) || !Number.isFinite(v)) return 0;
    const c = Math.round(THREE.MathUtils.clamp(u, 0, 1) * (this.N - 1));
    const r = Math.round(THREE.MathUtils.clamp(v, 0, 1) * (this.N - 1));
    const val = this.H[r * this.N + c];
    return Number.isFinite(val) ? val : 0;
  }

  private effectiveH(h: number): number {
    return this.layers.flatOceans && this.mode !== 'bathymetry' && !this.isUnderside(this.flipDeg)
      ? Math.max(0, h)
      : h;
  }

  private inDisc(u: number, v: number): boolean {
    return Math.hypot((u - 0.5) * 2, (v - 0.5) * 2) <= 1;
  }

  private inOuterExtent(u: number, v: number): boolean {
    const maxR =
      this.layers.kobayashiOuter && this.gm < 0.05
        ? (KOBAYASHI_OUTER_RING_R + 18) / DISK_RAD
        : 1.0;
    return Math.hypot((u - 0.5) * 2, (v - 0.5) * 2) <= maxR;
  }

  private obsGeo(): { lat: number; lon: number } {
    const x = (this.obs.u - 0.5) * PLANE_W;
    const y = (this.obs.v - 0.5) * PLANE_W;
    const r = Math.min(1, Math.hypot(x, y) / DISK_RAD);
    return { lat: 90 - 180 * r, lon: Math.atan2(x, -y) / RAD_DEG };
  }

  private ensureWireframeMesh() {
    if (this.wire || !this.mesh) return;
    const geo = this.mesh.geometry;
    const srcPos = geo.attributes.position as THREE.BufferAttribute;
    const srcPosArr = srcPos.array as Float32Array;
    const vertCount = srcPos.count;
    const inDiskMask = new Uint8Array(vertCount);
    const maxRSq = (DISK_RAD * 1.001) * (DISK_RAD * 1.001);
    for (let v = 0; v < vertCount; v++) {
      const pOff = v * 3;
      const vx = srcPosArr[pOff];
      const vy = srcPosArr[pOff + 1];
      if (vx * vx + vy * vy <= maxRSq) inDiskMask[v] = 1;
    }
    const srcIdx = geo.getIndex()!;
    const srcIdxArr = srcIdx.array as Uint16Array | Uint32Array;
    const srcIdxLen = srcIdxArr.length;
    const wireIdx = new Uint32Array(srcIdxLen);
    let wi = 0;
    for (let k = 0; k < srcIdxLen; k += 3) {
      const ia = srcIdxArr[k];
      const ib = srcIdxArr[k + 1];
      const ic = srcIdxArr[k + 2];
      if (inDiskMask[ia] && inDiskMask[ib] && inDiskMask[ic]) {
        wireIdx[wi++] = ia;
        wireIdx[wi++] = ib;
        wireIdx[wi++] = ic;
      }
    }
    const wireGeo = new THREE.BufferGeometry();
    wireGeo.setAttribute('position', srcPos);
    wireGeo.setAttribute('uv', geo.attributes.uv);
    wireGeo.setIndex(new THREE.BufferAttribute(wireIdx.subarray(0, wi), 1));

    this.wire = new THREE.Mesh(wireGeo, this.wireMat);
    this.wire.rotation.x = -Math.PI / 2;
    this.wire.frustumCulled = false;
    this.wire.visible = this.layers.wireframe;
    this.disk.add(this.wire);
  }

  public buildTerrain(detail: number, allowLowDetail = false) {
    const safeDetail = allowLowDetail ? Math.max(64, detail) : Math.max(512, detail);
    this.buildHeights(safeDetail);
    if (this.mesh) {
      this.disk.remove(this.mesh);
      this.mesh.geometry.dispose();
      this.mesh = null;
    }
    if (this.wire) {
      this.disk.remove(this.wire);
      this.wire.geometry.dispose();
      this.wire = null;
    }
    this.heightTex?.dispose();
    this.heightTex = new THREE.DataTexture(this.H, this.N, this.N, THREE.RedFormat, THREE.FloatType);
    this.heightTex.minFilter = this.heightTex.magFilter = THREE.NearestFilter;
    this.heightTex.needsUpdate = true;

    this.uniforms.uTex.value = this.heightTex;
    this.uniforms.uN.value = this.N;
    this.uniforms.uCell.value = PLANE_W / this.N;

    const geo = new THREE.PlaneGeometry(PLANE_W, PLANE_W, this.N - 1, this.N - 1);
    this.mesh = new THREE.Mesh(geo, this.terrainMat);
    this.mesh.rotation.x = -Math.PI / 2;
    this.mesh.frustumCulled = false;
    this.disk.add(this.mesh);

    // Only construct the dense disk-clipped wireframe buffer when wireframe is actually active
    if (this.layers.wireframe) {
      this.ensureWireframeMesh();
    }
    if (!this.minimapCanvas || (!this.minimapHasDem && Boolean(this.merc))) {
      this.buildMinimapCanvas();
      this.minimapHasDem = Boolean(this.merc);
    }
    this.invalidateHistoryTextures();
    this.syncHistoryOverlay();
    this.bathymetryFlowBuilt = false;
    if (
      (this.mode === 'bathymetry' || this.isUnderside(this.flipDeg)) &&
      (this.layers.seaDots || this.layers.seaLines)
    ) {
      this.bathymetryFlow.rebuildDepths((lon, lat) => this.hAt(lon, lat));
      this.bathymetryFlowBuilt = true;
    }
    this.flightSystem.invalidateArcs();
    this.cableSystem.invalidateArcs();
    this.issSystem.invalidateMorph();
    this.refreshLabels();
    this.rebuildRulerGeometry();
    if (this.geoOverlay3D) {
      this.geoOverlay3D.refreshTerrainHeights(
        (lon, lat) => this.hAt(lon, lat),
        this.uniforms.uHS.value
      );
    }
  }

  private invalidateHistoryTextures() {
    (Object.values(this.historyTexCache) as THREE.CanvasTexture[]).forEach((t) => t.dispose());
    this.historyTexCache = {};
  }

  private syncHistoryOverlay() {
    if (!this.layers.historyMap || this.mode === 'magneticOnly') {
      this.uniforms.uHistAlpha.value = 0;
      return;
    }
    let tex = this.historyTexCache[this.historyMapId];
    if (!tex) {
      tex = buildHistoricalMapTexture(this.historyMapId, this.H, this.N);
      const maxAniso = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
      tex.anisotropy = maxAniso;
      this.historyTexCache[this.historyMapId] = tex;
    }
    this.uniforms.uHistTex.value = tex;
    this.uniforms.uHistAlpha.value = this.historyMapOpacity;
  }

  private buildMinimapCanvas() {
    const size = 200;
    const cv = document.createElement('canvas');
    cv.width = size;
    cv.height = size;
    const ctx = cv.getContext('2d');
    if (!ctx) return;

    const img = ctx.createImageData(size, size);
    const data = img.data;
    const rMax = size / 2;

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const dx = (x - rMax + 0.5) / rMax;
        const dy = (y - rMax + 0.5) / rMax;
        const r = Math.hypot(dx, dy);
        const idx = (y * size + x) * 4;
        if (r > 1) {
          data[idx + 3] = 0;
          continue;
        }
        const u = (dx + 1) * 0.5;
        const v = (dy + 1) * 0.5;
        const h = this.hUV(u, v);
        if (h > 0) {
          const elev = Math.min(1, h / 4500);
          if (r > 0.84) {
            data[idx] = Math.round(248 - 30 * elev);
            data[idx + 1] = Math.round(215 - 110 * elev);
            data[idx + 2] = Math.round(230 - 65 * elev);
          } else {
            data[idx] = Math.round(180 + 60 * elev);
            data[idx + 1] = Math.round(165 + 45 * elev);
            data[idx + 2] = Math.round(125 + 40 * elev);
          }
          data[idx + 3] = 170;
        } else {
          data[idx] = 55;
          data[idx + 1] = 125;
          data[idx + 2] = 200;
          data[idx + 3] = 55;
        }
      }
    }
    ctx.putImageData(img, 0, 0);

    // Subtle equator & tropics circles
    ctx.strokeStyle = 'rgba(255, 210, 110, 0.35)';
    ctx.lineWidth = 1;
    for (const lat of [23.44, 0, -23.44]) {
      const rr = ((90 - lat) / 180) * rMax;
      ctx.beginPath();
      ctx.arc(rMax, rMax, rr, 0, Math.PI * 2);
      ctx.stroke();
    }

    this.minimapCanvas = cv;
  }

  public getMinimapCanvas(): HTMLCanvasElement | null {
    return this.minimapCanvas;
  }

  private refreshLabels() {
    const HS = this.uniforms.uHS.value;
    for (const item of this.labelItems) {
      const e = item.entry;
      let h = this.hAt(e.lon, e.lat);
      if (e.type === 'pk' && e.realAlt != null) h = Math.max(h, e.realAlt);
      else if (e.type === 'tr' && e.realAlt != null) h = Math.min(h, e.realAlt);
      else h = Math.max(h, 0);
      h = this.effectiveH(h);
      morphPos(
        ((90 - e.lat) / 180) * DISK_RAD,
        e.lon,
        h * HS + (e.type === 'tr' ? -2 : 4),
        this.gK,
        this.gY,
        item.p
      );
    }
  }

  private getSideSign(): number {
    return this.isUnderside(this.flipDeg) && this.gm < 0.5 ? -1 : 1;
  }

  private npcSceneOffset(aglM: number, HS: number): number {
    if (aglM <= 0) return 0;
    if (aglM <= 12000) return aglM * HS;
    const base12 = 12000 * HS;
    const issUnits = Math.max(base12 + 30, 115);
    if (aglM <= 400000) {
      const t = Math.sqrt((aglM - 12000) / 388000);
      return base12 + t * (issUnits - base12);
    }
    const moonUnits = Math.max(issUnits + 25, HMOON);
    if (aglM <= NPC_MOON_AGL_M) {
      const t = (aglM - 400000) / Math.max(1, NPC_MOON_AGL_M - 400000);
      return issUnits + t * (moonUnits - issUnits);
    }
    const sunUnits = Math.max(moonUnits + 20, HSUN);
    if (aglM <= NPC_SUN_AGL_M) {
      const t = (aglM - NPC_MOON_AGL_M) / Math.max(1, NPC_SUN_AGL_M - NPC_MOON_AGL_M);
      return moonUnits + t * (sunUnits - moonUnits);
    }
    const maxUnits = Math.max(sunUnits + 30, 300);
    const t = Math.min(1, (aglM - NPC_SUN_AGL_M) / Math.max(1, NPC_MAX_AGL_M - NPC_SUN_AGL_M));
    return sunUnits + t * (maxUnits - sunUnits);
  }

  private applyObserver(walkBobUnits = 0) {
    const HS = this.uniforms.uHS.value;
    const ox = (this.obs.u - 0.5) * PLANE_W;
    const oz = (0.5 - this.obs.v) * PLANE_W;
    const rawR = Math.hypot(ox, oz);
    const isOuterObs = this.gm < 0.02 && this.layers.kobayashiOuter && rawR > DISK_RAD;
    if (isOuterObs) {
      this.obs.ground = this.kobayashiSystem.sampleSurfaceHeightAtXZ(ox, oz) / HS;
    } else {
      this.obs.ground = this.effectiveH(this.hUV(this.obs.u, this.obs.v));
    }
    this.obs.alt = this.obs.ground + this.obs.agl + this.obs.bonus;
    this.uniforms.uObsAlt.value = this.obs.alt;
    this.uniforms.uObsUv.value.set(this.obs.u, this.obs.v);

    const g = this.obsGeo();
    const s = isOuterObs ? rawR : ((90 - g.lat) / 180) * DISK_RAD;
    const lonObs = isOuterObs ? Math.atan2(ox, oz) / RAD_DEG : g.lon;
    const sideSign = this.getSideSign();
    const groundHeight = (this.obs.ground + this.obs.bonus) * HS;
    const baseHeight =
      groundHeight + sideSign * (this.npcSceneOffset(this.obs.agl, HS) + walkBobUnits);
    morphPos(s, lonObs, baseHeight, this.gK, this.gY, this.leuchtturm.group.position);
    const n = morphNormal(s, lonObs, this.gK, this._v3b).multiplyScalar(sideSign);
    this.leuchtturm.group.quaternion.setFromUnitVectors(this._up, n);

    // Terrain-reflecting ground ring & vertical tether below flying NPC
    morphPos(s, lonObs, groundHeight + sideSign * 0.14, this.gK, this.gY, this.npcGroundRing.position);
    this.npcGroundRing.quaternion.setFromUnitVectors(this._up, n);
    this.npcGroundRing.scale.setScalar(this.eyeView ? 4.8 : 7.8);
    this.npcGroundRing.visible = this.eyeView || this.obs.agl > 25;

    this.npcPlumbLine.visible = this.obs.agl > 25;
    if (this.npcPlumbLine.visible) {
      const attr = this.npcPlumbLine.geometry.attributes.position as THREE.BufferAttribute;
      const gp = this.npcGroundRing.position;
      const lp = this.leuchtturm.group.position;
      attr.setXYZ(0, gp.x, gp.y, gp.z);
      attr.setXYZ(1, lp.x, lp.y, lp.z);
      attr.needsUpdate = true;
    }

    this.slice.position.y = baseHeight + 0.05;
    this.slice.visible =
      this.layers.altitudeSlice &&
      (this.mode === 'infrared' || this.mode === 'sight') &&
      this.gm < 0.001;
  }

  public setObserver(lon: number, lat: number, realAlt?: number | null, explicitPlaceName?: string) {
    const [x, y] = lonLatToPlaneXY(lon, lat);
    this.obs.u = (x / DISK_RAD + 1) / 2;
    this.obs.v = (y / DISK_RAD + 1) / 2;
    this.obs.bonus = 0;
    this.obs.ground = this.hUV(this.obs.u, this.obs.v);
    if (realAlt != null) {
      this.obs.bonus = realAlt - this.obs.ground;
    }
    this.applyObserver();
    this.scheduleObserverWeather(true, explicitPlaceName);
    this.emitSnapshot();
  }

  public setObserverFromUV(u: number, v: number) {
    this.obs.u = THREE.MathUtils.clamp(u, 0, 1);
    this.obs.v = THREE.MathUtils.clamp(v, 0, 1);
    this.obs.bonus = 0;
    this.applyObserver();
    this.scheduleObserverWeather(true);
    this.emitSnapshot();
  }

  private scheduleObserverWeather(immediate = false, explicitPlaceName?: string) {
    if (this.obsWeatherDebounceTimer !== null) {
      window.clearTimeout(this.obsWeatherDebounceTimer);
      this.obsWeatherDebounceTimer = null;
    }
    const g = this.obsGeo();
    const placeName = explicitPlaceName ?? this.resolveLocationLabel(g.lat, g.lon, this.obs.ground);
    if (!this.pointWeatherEnabled && !this.layers.weatherClouds && this.mode !== 'weather') {
      this.obsWeather = {
        ...this.obsWeather,
        status: 'idle',
        placeName,
        lat: g.lat,
        lon: g.lon,
        tempC: null,
        humidityPct: null,
        pressureHpa: null,
        windKmh: null,
        windDirDeg: null,
        cloudTotalPct: null,
        wmoCode: null,
        wmoLabel: 'Weather off',
        precipKind: 'none',
      };
      return;
    }
    const cacheKey = `${g.lat.toFixed(1)},${g.lon.toFixed(1)}`;
    const cached = this.obsWeatherCache.get(cacheKey);
    if (cached) {
      this.obsWeather = { ...cached, placeName };
      return;
    }
    if (immediate) {
      void this.fetchObserverWeather(placeName, g.lat, g.lon);
    } else {
      this.obsWeatherDebounceTimer = window.setTimeout(() => {
        this.obsWeatherDebounceTimer = null;
        if (!this.pointWeatherEnabled && !this.layers.weatherClouds && this.mode !== 'weather') return;
        const gNow = this.obsGeo();
        const nameNow = this.resolveLocationLabel(gNow.lat, gNow.lon, this.obs.ground);
        void this.fetchObserverWeather(nameNow, gNow.lat, gNow.lon);
      }, 450);
    }
  }

  private async fetchObserverWeather(placeName: string, lat: number, lon: number) {
    const cacheKey = `${lat.toFixed(1)},${lon.toFixed(1)}`;
    const cached = this.obsWeatherCache.get(cacheKey);
    if (cached) {
      this.obsWeather = { ...cached, placeName };
      this.emitSnapshot();
      return;
    }
    const seq = ++this.obsWeatherReqSeq;
    this.obsWeather = {
      ...this.obsWeather,
      status: 'loading',
      placeName,
      lat,
      lon,
      wmoLabel: 'Fetching live weather…',
    };
    this.emitSnapshot();
    try {
      const live = await fetchPointLiveWeather('obs', placeName, '', lat, lon);
      if (this.disposed || seq !== this.obsWeatherReqSeq) return;
      const info: ObsWeatherInfo = {
        status: 'live',
        placeName,
        lat,
        lon,
        tempC: live.tempC,
        humidityPct: live.humidityPct,
        pressureHpa: live.pressureHpa,
        windKmh: live.windKmh,
        windDirDeg: live.windDirDeg,
        cloudTotalPct: live.cloudTotalPct,
        wmoCode: live.wmoCode,
        wmoLabel: live.wmoLabel,
        precipKind: live.precipKind,
      };
      this.obsWeatherCache.set(cacheKey, info);
      if (this.obsWeatherCache.size > 80) {
        const firstKey = this.obsWeatherCache.keys().next().value;
        if (firstKey) this.obsWeatherCache.delete(firstKey);
      }
      this.obsWeather = info;
      this.emitSnapshot();
    } catch {
      if (this.disposed || seq !== this.obsWeatherReqSeq) return;
      this.obsWeather = {
        ...this.obsWeather,
        status: 'error',
        placeName,
        lat,
        lon,
        wmoLabel: 'Live weather unavailable',
      };
      this.emitSnapshot();
    }
  }

  private resolveLocationLabel(lat: number, lon: number, groundAlt: number): string {
    if (this.gm < 0.05 && this.layers.kobayashiOuter) {
      const ox = (this.obs.u - 0.5) * PLANE_W;
      const oz = (0.5 - this.obs.v) * PLANE_W;
      const rawR = Math.hypot(ox, oz);
      if (rawR > DISK_RAD + 6) {
        const hitLand = this.kobayashiSystem.findLandAtXZ(ox, oz);
        if (hitLand) return `${hitLand.name} · Outer Belt ${hitLand.belt}`;
        return 'Kobayashi 1907 Outer Ice Sheet';
      }
    }
    let bestName: string | null = null;
    let bestKm = 1e9;
    for (const p of this.places) {
      if (p.type === 'mag') continue;
      const km = haversineKm(lat, lon, p.lat, p.lon);
      if (km < bestKm) {
        bestKm = km;
        bestName = p.name;
      }
    }
    if (bestName && bestKm < 35) return bestName;
    if (bestName && bestKm < 260) return `Near ${bestName} (${Math.round(bestKm)} km)`;
    if (lat > 72) return 'High Arctic';
    if (lat < -65) return 'Antarctic Circle';
    return groundAlt <= 0 ? 'Open Ocean Surface' : 'Continental Surface';
  }

  private raycastTerrain(
    clientX: number,
    clientY: number
  ): { u: number; v: number; lat: number; lon: number; alt: number } | null {
    this.ndc.set((clientX / window.innerWidth) * 2 - 1, -(clientY / window.innerHeight) * 2 + 1);
    this.raycaster.setFromCamera(this.ndc, this.camera);
    this.disk.updateMatrixWorld();

    // Globe mode raycast against actual terrain mesh for precision
    if (this.gm > 0.4 && this.mesh) {
      const hits = this.raycaster.intersectObject(this.mesh, false);
      if (hits.length > 0 && hits[0].uv) {
        const uv = hits[0].uv;
        if (this.inDisc(uv.x, uv.y)) {
          const x = (uv.x - 0.5) * PLANE_W;
          const y = (uv.y - 0.5) * PLANE_W;
          const r = Math.min(1, Math.hypot(x, y) / DISK_RAD);
          return {
            u: uv.x,
            v: uv.y,
            lat: 90 - 180 * r,
            lon: Math.atan2(x, -y) / RAD_DEG,
            alt: this.effectiveH(this.hUV(uv.x, uv.y)),
          };
        }
      }
      return null;
    }

    // Flat disk raymarch in disk-local coords with analytical bounding-sphere clipping
    this.invMatrix.copy(this.disk.matrixWorld).invert();
    const o = this.raycaster.ray.origin.clone().applyMatrix4(this.invMatrix);
    const d = this.raycaster.ray.direction.clone().transformDirection(this.invMatrix);

    const maxHUnits = Math.max(120, Math.abs(this.stats.max) * this.uniforms.uHS.value + 20, Math.abs(this.stats.min) * this.uniforms.uHS.value + 20);
    const diskBound = this.layers.kobayashiOuter ? KOBAYASHI_OUTER_RING_R + 30 : DISK_RAD + 10;
    const boundR = Math.hypot(diskBound, maxHUnits);
    const b = o.dot(d);
    const c = o.lengthSq() - boundR * boundR;
    const disc = b * b - c;
    if (disc < 0) return null;
    const sqrtDisc = Math.sqrt(disc);
    const tStart = Math.max(0, -b - sqrtDisc);
    const tEnd = Math.min(18000, -b + sqrtDisc);
    if (tEnd <= tStart) return null;

    const sampleLocalHeightScene = (x: number, z: number, u: number, v: number): number => {
      const r = Math.hypot(x, z);
      if (r <= DISK_RAD) {
        return this.effectiveH(this.hUV(u, v)) * this.uniforms.uHS.value;
      }
      return this.kobayashiSystem.sampleSurfaceHeightAtXZ(x, z);
    };

    let prevT = tStart;
    let s0 = 0;
    const step = 2.0;
    for (let t = tStart; t <= tEnd; t += step) {
      const x = o.x + d.x * t;
      const y = o.y + d.y * t;
      const z = o.z + d.z * t;
      const u = x / PLANE_W + 0.5;
      const v = 0.5 - z / PLANE_W;
      if (!this.inOuterExtent(u, v)) {
        s0 = 0;
        prevT = t;
        continue;
      }
      const surfScene = sampleLocalHeightScene(x, z, u, v);
      const sg = Math.sign(y - surfScene);
      if (s0 !== 0 && sg !== s0) {
        // Binary refine surface crossing for sub-unit accuracy
        let lo = prevT;
        let hi = t;
        for (let k = 0; k < 5; k++) {
          const mid = 0.5 * (lo + hi);
          const mx = o.x + d.x * mid;
          const my = o.y + d.y * mid;
          const mz = o.z + d.z * mid;
          const mu = mx / PLANE_W + 0.5;
          const mv = 0.5 - mz / PLANE_W;
          if (!this.inOuterExtent(mu, mv)) break;
          const mh = sampleLocalHeightScene(mx, mz, mu, mv);
          if (Math.sign(my - mh) === s0) lo = mid;
          else hi = mid;
        }
        const ft = 0.5 * (lo + hi);
        const fx = o.x + d.x * ft;
        const fz = o.z + d.z * ft;
        const fu = fx / PLANE_W + 0.5;
        const fv = 0.5 - fz / PLANE_W;
        const px = (fu - 0.5) * PLANE_W;
        const py = (fv - 0.5) * PLANE_W;
        const radNorm = Math.hypot(px, py) / DISK_RAD;
        const fAlt =
          radNorm <= 1
            ? this.effectiveH(this.hUV(fu, fv))
            : this.kobayashiSystem.sampleSurfaceHeightAtXZ(fx, fz) / this.uniforms.uHS.value;
        const latVal =
          radNorm <= 1
            ? 90 - 180 * radNorm
            : Math.max(-89.95, 90 - 180 * Math.min(1, radNorm));
        return {
          u: fu,
          v: fv,
          lat: latVal,
          lon: Math.atan2(px, -py) / RAD_DEG,
          alt: fAlt,
        };
      }
      s0 = sg;
      prevT = t;
    }
    return null;
  }

  /* ---------- Multi-Point Distance Ruler ---------- */
  public startRulerAt(lat: number, lon: number, alt: number) {
    this.rulerPoints = [{ id: `${Date.now()}-0`, lat, lon, alt }];
    this.rulerActive = true;
    this.rebuildRulerGeometry();
    this.emitSnapshot();
  }

  public measureFromLighthouseTo(lat: number, lon: number, alt: number) {
    const g = this.obsGeo();
    this.rulerPoints = [
      { id: `${Date.now()}-npc`, lat: g.lat, lon: g.lon, alt: this.obs.alt },
      { id: `${Date.now()}-dst`, lat, lon, alt },
    ];
    this.rulerActive = true;
    this.rebuildRulerGeometry();
    this.emitSnapshot();
  }

  public addRulerWaypoint(lat: number, lon: number, alt: number) {
    this.rulerPoints.push({ id: `${Date.now()}-${this.rulerPoints.length}`, lat, lon, alt });
    this.rulerActive = true;
    this.rebuildRulerGeometry();
    this.emitSnapshot();
  }

  public undoRulerPoint() {
    if (this.rulerPoints.length > 0) {
      this.rulerPoints.pop();
      if (this.rulerPoints.length === 0) this.rulerActive = false;
      this.rebuildRulerGeometry();
      this.emitSnapshot();
    }
  }

  public setRulerActive(active: boolean) {
    this.rulerActive = active;
    this.emitSnapshot();
  }

  public clearRuler() {
    this.rulerPoints = [];
    this.rulerActive = false;
    this.rebuildRulerGeometry();
    this.emitSnapshot();
  }

  private rebuildRulerGeometry() {
    if (this.rulerLine) {
      this.rulerGroup.remove(this.rulerLine);
      this.rulerLine.geometry.dispose();
      (this.rulerLine.material as THREE.Material).dispose();
      this.rulerLine = null;
    }
    for (const pin of this.rulerPins) {
      this.rulerGroup.remove(pin);
      pin.geometry.dispose();
      (pin.material as THREE.Material).dispose();
    }
    this.rulerPins = [];

    const underside = this.isUnderside(this.flipDeg);
    this.lastRulerUnderside = underside;
    this.lastRulerGK = this.gK;

    if (this.rulerPoints.length === 0) return;

    const HS = this.uniforms.uHS.value;
    const pinGeo = new THREE.SphereGeometry(4.2, 14, 10);
    const pinSign = underside ? -1 : 1;

    for (let i = 0; i < this.rulerPoints.length; i++) {
      const pt = this.rulerPoints[i];
      const h = this.effectiveH(this.hAt(pt.lon, pt.lat)) * HS + pinSign * 2.6;
      const pos = morphPos(((90 - pt.lat) / 180) * DISK_RAD, pt.lon, h, this.gK, this.gY);
      const pinMat = new THREE.MeshBasicMaterial({
        color: i === 0 ? 0xf59e0b : 0x2dd4bf,
      });
      const pin = new THREE.Mesh(pinGeo.clone(), pinMat);
      pin.position.copy(pos);
      this.rulerGroup.add(pin);
      this.rulerPins.push(pin);
    }
    pinGeo.dispose();

    if (this.rulerPoints.length >= 2) {
      const linePts: number[] = [];
      const stepsPerSeg = 72;
      for (let i = 0; i < this.rulerPoints.length - 1; i++) {
        const a = this.rulerPoints[i];
        const b = this.rulerPoints[i + 1];
        const [ax, ay] = lonLatToPlaneXY(a.lon, a.lat);
        const [bx, by] = lonLatToPlaneXY(b.lon, b.lat);
        for (let s = 0; s <= stepsPerSeg; s++) {
          if (i > 0 && s === 0) continue;
          const t = s / stepsPerSeg;
          const x = ax + (bx - ax) * t;
          const y = ay + (by - ay) * t;
          const r = Math.min(1, Math.hypot(x, y) / DISK_RAD);
          const lat = 90 - 180 * r;
          const lon = Math.atan2(x, -y) / RAD_DEG;
          const hBase = this.effectiveH(this.hAt(lon, lat));
          const h = hBase * HS + pinSign * 1.6;
          const p = morphPos(((90 - lat) / 180) * DISK_RAD, lon, h, this.gK, this.gY);
          linePts.push(p.x, p.y, p.z);
        }
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(linePts, 3));
      const mat = new THREE.LineBasicMaterial({
        color: 0x2dd4bf,
        transparent: true,
        opacity: 0.96,
      });
      this.rulerLine = new THREE.Line(geo, mat);
      this.rulerLine.frustumCulled = false;
      this.rulerGroup.add(this.rulerLine);
    }
  }

  private computeRulerStats(): {
    segmentsKm: number[];
    totalKm: number;
    seabedTotalKm: number;
    minDepthM: number | null;
    maxDepthM: number | null;
  } {
    const segmentsKm: number[] = [];
    let totalKm = 0;
    let seabedTotalKm = 0;
    let minDepthM: number | null = null;
    let maxDepthM: number | null = null;

    for (const pt of this.rulerPoints) {
      const hPt = this.hAt(pt.lon, pt.lat);
      if (minDepthM === null || hPt < minDepthM) minDepthM = hPt;
      if (maxDepthM === null || hPt > maxDepthM) maxDepthM = hPt;
    }

    const SUBSTEPS = 48;
    for (let i = 0; i < this.rulerPoints.length - 1; i++) {
      const a = this.rulerPoints[i];
      const b = this.rulerPoints[i + 1];
      const km = haversineKm(a.lat, a.lon, b.lat, b.lon);
      segmentsKm.push(km);
      totalKm += km;

      const [ax, ay] = lonLatToPlaneXY(a.lon, a.lat);
      const [bx, by] = lonLatToPlaneXY(b.lon, b.lat);
      let prevLat = a.lat;
      let prevLon = a.lon;
      let prevH = this.hAt(prevLon, prevLat);
      if (minDepthM === null || prevH < minDepthM) minDepthM = prevH;
      if (maxDepthM === null || prevH > maxDepthM) maxDepthM = prevH;

      for (let s = 1; s <= SUBSTEPS; s++) {
        const t = s / SUBSTEPS;
        const x = ax + (bx - ax) * t;
        const y = ay + (by - ay) * t;
        const r = Math.min(1, Math.hypot(x, y) / DISK_RAD);
        const lat = 90 - 180 * r;
        const lon = Math.atan2(x, -y) / RAD_DEG;
        const h = this.hAt(lon, lat);
        if (h < minDepthM) minDepthM = h;
        if (h > maxDepthM) maxDepthM = h;
        const dFlatKm = haversineKm(prevLat, prevLon, lat, lon);
        const dVertKm = (h - prevH) / 1000;
        seabedTotalKm += Math.hypot(dFlatKm, dVertKm);
        prevLat = lat;
        prevLon = lon;
        prevH = h;
      }
    }
    return { segmentsKm, totalKm, seabedTotalKm, minDepthM, maxDepthM };
  }

  /* ---------- Controls & Mode Setters ---------- */
  public setMode(mode: TerrainMode) {
    const prevMode = this.mode;
    this.mode = mode;
    const modeIdx =
      mode === 'terrain' || mode === 'seasons' || mode === 'weather'
        ? 0
        : mode === 'infrared'
          ? 1
          : mode === 'sight'
            ? 2
            : mode === 'magneticOnly'
              ? 3
              : mode === 'bathymetry'
                ? 4
                : mode === 'reliefSlope'
                  ? 5
                  : mode === 'twilight'
                    ? 7
                    : 6;
    this.uniforms.uMode.value = modeIdx;
    this.uniforms.uLOS.value = mode === 'sight' ? 1 : 0;
    this.magSystem.uniforms.uIsolated.value = mode === 'magneticOnly' ? 1 : 0;

    if (mode === 'twilight') {
      this.layers.dayNight = true;
      this.uniforms.uDN.value = 1;
    }

    if (mode === 'magneticOnly') {
      this.layers.magDots = true;
      this.layers.magRings = true;
      if (this.gTarget) this.toggleGlobe(false);
    }

    if (mode === 'seasons') {
      if (this.localGroundState.active) this.exitLocalGroundExplorer();
      const preserveExplore =
        this.eyeView || (this.raceSystem.isActive() && this.raceSystem.isPaused());
      if (this.flightSystem.getStateSnapshot((lon, lat) => this.hAt(lon, lat)).cockpitView) {
        this.toggleFlightCockpitView(false);
      }
      if (this.yachtSystem.getStateSnapshot().bowView) {
        this.toggleYachtBowView(false);
      }
      if (this.issSystem.getSnapshot(this.simT).cockpitView) {
        this.toggleIssCockpitView(false);
      }
      this.stopRide();
      this.activeEclipseId = null;
      if (!preserveExplore) {
        this.animateFlipTo(0);
      }
      this.layers.seasonalSnow = true;
      this.uniforms.uSnow.value = 1;
      this.layers.sunTrack = true;
      this.layers.sunMoon = true;
      this.layers.dayNight = true;
      this.uniforms.uDN.value = 1;
      this.layers.flatOceans = false;
      this.uniforms.uFlatOcean.value = 0;
      this.prevFlatOceansBeforeYacht = null;

      if (!preserveExplore) {
        // Start deep Eurasian winter (Jan 18, 09:00 UTC daytime over Europe & Asia) and animate day-by-day toward Tropic of Cancer summer melt
        const yr = new Date(this.simT).getUTCFullYear();
        this.simT = Date.UTC(yr, 0, 18, 9, 0, 0);
        this.anaMode = true;
        this.anaAcc = 0;
        this.timeDir = 1;
        this.speedValue = 'ana';
        this.speed = 0;

        // Tilted overview from ~ISS orbital height framing Europe & Asia snow and Tropic of Cancer
        const focusLat = 50;
        const focusLon = 48;
        this.setObserver(focusLon, focusLat, null, 'Europe & Asia');
        if (this.gTarget) {
          const dir = sphDir(focusLat, focusLon);
          const side = new THREE.Vector3(-dir.z, 0, dir.x).normalize();
          const tgt = dir.clone().multiplyScalar(285);
          const pos = dir.clone().multiplyScalar(510).addScaledVector(side, -135).add(new THREE.Vector3(0, -55, 0));
          this.goal = { pos, tgt, n: 0 };
        } else {
          const sEu = ((90 - focusLat) / 180) * DISK_RAD;
          const pEu = morphPos(sEu, focusLon, 0, this.gK, this.gY);
          this.goal = {
            pos: pEu.clone().add(new THREE.Vector3(-125, 210, 315)),
            tgt: pEu.clone().add(new THREE.Vector3(18, -8, -10)),
            n: 0,
          };
        }
        this.activePresetLabel = 'Seasons · Europe & Asia Snow Cycle';
      } else {
        this.anaMode = true;
        this.anaAcc = 0;
        this.timeDir = 1;
        this.speedValue = 'ana';
        this.speed = 0;
      }
    }

    if (mode === 'weather') {
      this.pointWeatherEnabled = true;
      this.layers.weatherClouds = true;
      this.weatherSystem.setVisible(true);
      if (!this.eyeView || !this.isUnderside(this.flipTargetDeg)) {
        this.animateFlipTo(0);
      }
      this.scheduleObserverWeather(true);
    }

    if (mode === 'bathymetry') {
      if (this.localGroundState.active) this.exitLocalGroundExplorer();
      if (this.gTarget) this.toggleGlobe(false);
      this.animateFlipTo(180);
      this.layers.trenchLabels = true;
      this.layers.seaDots = true;
      this.layers.flatOceans = false;
      this.uniforms.uFlatOcean.value = 0;
      this.prevFlatOceansBeforeYacht = null;
    } else if (prevMode === 'bathymetry') {
      this.animateFlipTo(0);
    }

    this.lidarPatchGroup.visible = mode === 'lidarXray';
    if (mode === 'lidarXray') {
      this.ensureLidarPatchForObserver();
    }

    this.applyObserver();
    this.syncHistoryOverlay();
    this.emitSnapshot();
  }

  public setMagnetismEnabled(enabled: boolean) {
    if (enabled && this.gTarget) {
      this.toggleGlobe(false);
    }
    this.layers.magDots = enabled;
    this.layers.magRings = enabled;
    this.layers.magLines = enabled;
    if (!enabled && this.mode === 'magneticOnly') {
      this.setMode('terrain');
      return;
    }
    this.emitSnapshot();
  }

  public setMagneticPreset(preset: MagneticPresetId) {
    this.magneticPreset = preset;
    this.magSystem.setPreset(preset);
    this.layers.magDots = true;
    this.layers.magRings = true;
    this.emitSnapshot();
  }

  public setMagneticFlowMode(mode: MagneticFlowMode) {
    this.magSystem.setFlowMode(mode);
    this.bathymetryFlow.setFlowMode(mode);
    this.emitSnapshot();
  }

  public setMagDotScale(scale: number) {
    this.magSystem.setDotScale(scale);
    this.emitSnapshot();
  }

  public setMagLineWidth(width: number) {
    this.magSystem.setLineWidth(width);
    this.emitSnapshot();
  }

  public setAuroraIntensity(intensity: number) {
    this.auroraSystem.setIntensity(intensity);
    this.layers.aurora = true;
    this.emitSnapshot();
  }

  public setHistoryMap(id: HistoricalMapId) {
    this.historyMapId = id;
    this.layers.historyMap = true;
    this.syncHistoryOverlay();
    this.emitSnapshot();
  }

  public setHistoryMapOpacity(opacity: number) {
    this.historyMapOpacity = THREE.MathUtils.clamp(opacity, 0.1, 1.0);
    this.syncHistoryOverlay();
    this.emitSnapshot();
  }

  public focusHistoryLandmark(lat: number, lon: number, label?: string) {
    this.layers.historyMap = true;
    this.syncHistoryOverlay();
    this.animateFlipTo(0);
    this.setObserver(lon, lat, null);
    if (this.eyeView) {
      this.eyeZoom = Math.max(this.eyeZoom, 180);
    } else {
      this.focusCameraOnGeo(lat, lon, this.gTarget ? 390 : 340);
    }
    if (label) this.activePresetLabel = label;
    this.emitSnapshot();
  }

  public focusPyramidSite(
    lat: number,
    lon: number,
    label: string,
    isUnderwater = false
  ) {
    if (isUnderwater) {
      if (this.mode !== 'bathymetry') this.setMode('bathymetry');
      this.animateFlipTo(0);
      this.layers.flatOceans = false;
      this.uniforms.uFlatOcean.value = 0;
      this.layers.water = false;
      if (this.exBlend() < 220) this.setExaggeration(260);
    } else {
      this.animateFlipTo(0);
      this.layers.historyMap = false;
      this.syncHistoryOverlay();
      if (this.mode === 'bathymetry') this.setMode('terrain');
      if (this.exBlend() < 110) this.setExaggeration(145);
    }
    this.setObserver(lon, lat, null, label);
    if (this.eyeView) {
      this.eyeZoom = Math.max(this.eyeZoom, 120);
    } else {
      this.focusCameraOnGeo(lat, lon, this.gTarget ? 280 : 210);
    }
    this.activePresetLabel = label;
    this.emitSnapshot();
  }

  public setActiveDiversion(id: string | null) {
    if (!id) {
      this.activeDiversionId = null;
      this.diversionGroup.visible = false;
      this.emitSnapshot();
      return;
    }
    const c =
      EMERGENCY_DIVERSION_CASES.find((d) => d.id === id) ??
      EMERGENCY_DIVERSION_CASES[0];
    this.activeDiversionId = c.id;
    this.rebuildDiversionOverlay();
    this.animateFlipTo(0);
    this.setObserver(c.diversionStop.lon, c.diversionStop.lat, null, `${c.flightCode} Diversion`);
    if (!this.eyeView) {
      this.focusCameraOnGeo(
        c.recommendedViewCenter.lat,
        c.recommendedViewCenter.lon,
        this.gTarget ? 1150 : 1280
      );
    }
    this.activePresetLabel = `${c.flightCode} (${c.origin.iata}→${c.diversionStop.iata}→${c.plannedDest.iata})`;
    this.emitSnapshot();
  }

  private clearDiversionGroup() {
    while (this.diversionGroup.children.length > 0) {
      const ch = this.diversionGroup.children[0];
      this.diversionGroup.remove(ch);
      ch.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Line) {
          obj.geometry?.dispose();
          const mat = obj.material;
          if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
          else mat?.dispose();
        }
      });
    }
    this.diversionPlannedLine = null;
    this.diversionFlatChordLine = null;
    this.diversionActualLine = null;
    this.diversionOriginPin = null;
    this.diversionStopPin = null;
    this.diversionDestPin = null;
  }

  private createDiversionBeacon(hexColor: number, ringRadius: number, poleHeight: number): THREE.Group {
    const g = new THREE.Group();
    const ringGeo = new THREE.RingGeometry(ringRadius * 0.58, ringRadius, 28);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: hexColor,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    });
    g.add(new THREE.Mesh(ringGeo, ringMat));

    const poleGeo = new THREE.CylinderGeometry(0.9, 1.3, poleHeight, 10);
    poleGeo.translate(0, poleHeight * 0.5, 0);
    const poleMat = new THREE.MeshBasicMaterial({
      color: hexColor,
      transparent: true,
      opacity: 0.85,
    });
    g.add(new THREE.Mesh(poleGeo, poleMat));

    const orbGeo = new THREE.SphereGeometry(ringRadius * 0.36, 14, 10);
    orbGeo.translate(0, poleHeight, 0);
    g.add(new THREE.Mesh(orbGeo, new THREE.MeshBasicMaterial({ color: hexColor })));
    return g;
  }

  private rebuildDiversionOverlay() {
    this.clearDiversionGroup();
    this.lastDiversionRenderKey = '';
    if (!this.activeDiversionId) {
      this.diversionGroup.visible = false;
      return;
    }
    const c =
      EMERGENCY_DIVERSION_CASES.find((d) => d.id === this.activeDiversionId) ??
      EMERGENCY_DIVERSION_CASES[0];
    const geom = computeDiversionComparison(c);

    // 1. Planned Globe Great Circle (Sky Cyan)
    const plannedGeo = new THREE.BufferGeometry();
    plannedGeo.setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array(geom.plannedGlobePts.length * 3), 3)
    );
    this.diversionPlannedLine = new THREE.Line(
      plannedGeo,
      new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.94 })
    );
    this.diversionGroup.add(this.diversionPlannedLine);

    // 2. Flat-Plane Straight Line (Violet Dashed)
    const flatGeo = new THREE.BufferGeometry();
    flatGeo.setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array(geom.flatChordPts.length * 3), 3)
    );
    this.diversionFlatChordLine = new THREE.Line(
      flatGeo,
      new THREE.LineDashedMaterial({
        color: 0xc084fc,
        dashSize: 16,
        gapSize: 9,
        transparent: true,
        opacity: 0.9,
      })
    );
    this.diversionGroup.add(this.diversionFlatChordLine);

    // 3. Actual Flown Path (Vertex-colored: Emerald on-corridor -> Amber -> Crimson on deviation)
    const actualAll = [
      ...geom.actualLeg1Pts,
      ...geom.actualLeg2Pts.slice(1),
    ];
    const actGeo = new THREE.BufferGeometry();
    actGeo.setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array(actualAll.length * 3), 3)
    );
    const colArr = new Float32Array(actualAll.length * 3);
    const tmpC = new THREE.Color();
    for (let i = 0; i < actualAll.length; i++) {
      tmpC.set(actualAll[i].colorHex);
      colArr[i * 3] = tmpC.r;
      colArr[i * 3 + 1] = tmpC.g;
      colArr[i * 3 + 2] = tmpC.b;
    }
    actGeo.setAttribute('color', new THREE.BufferAttribute(colArr, 3));
    this.diversionActualLine = new THREE.Line(
      actGeo,
      new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.98 })
    );
    this.diversionGroup.add(this.diversionActualLine);

    // 4. Airport Beacons (Origin Green, Emergency Stop Crimson, Destination Cyan)
    this.diversionOriginPin = this.createDiversionBeacon(0x34d399, 10, 18);
    this.diversionStopPin = this.createDiversionBeacon(0xf43f5e, 14, 28);
    this.diversionDestPin = this.createDiversionBeacon(0x38bdf8, 10, 18);
    this.diversionGroup.add(
      this.diversionOriginPin,
      this.diversionStopPin,
      this.diversionDestPin
    );

    this.diversionGroup.visible = true;
    this.syncDiversionOverlayMorph();
  }

  private syncDiversionOverlayMorph() {
    if (!this.activeDiversionId || !this.diversionGroup.visible) return;
    const uHS = this.uniforms.uHS.value;
    const key = `${this.activeDiversionId}|${this.gK.toFixed(6)}|${this.gY.toFixed(3)}|${uHS.toFixed(5)}`;
    if (key === this.lastDiversionRenderKey) return;
    this.lastDiversionRenderKey = key;

    const c =
      EMERGENCY_DIVERSION_CASES.find((d) => d.id === this.activeDiversionId) ??
      EMERGENCY_DIVERSION_CASES[0];
    const geom = computeDiversionComparison(c);
    const p = new THREE.Vector3();
    const n = new THREE.Vector3();
    const upRef = new THREE.Vector3(0, 1, 0);

    const fillArc = (
      line: THREE.Line | null,
      pts: Array<{ lon: number; lat: number }>,
      archLift: number,
      computeDash = false
    ) => {
      if (!line) return;
      const attr = line.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < pts.length; i++) {
        const pt = pts[i];
        const t = pts.length > 1 ? i / (pts.length - 1) : 0;
        const gM = Math.max(0, this.hAt(pt.lon, pt.lat));
        const lift = 6 + Math.sin(t * Math.PI) * archLift;
        const sDisk = ((90 - pt.lat) / 180) * DISK_RAD;
        morphPos(sDisk, pt.lon, gM * uHS + lift, this.gK, this.gY, p);
        attr.setXYZ(i, p.x, p.y, p.z);
      }
      attr.needsUpdate = true;
      line.geometry.computeBoundingSphere();
      if (computeDash) line.computeLineDistances();
    };

    fillArc(
      this.diversionPlannedLine,
      geom.plannedGlobePts.map(([lon, lat]) => ({ lon, lat })),
      22
    );
    fillArc(
      this.diversionFlatChordLine,
      geom.flatChordPts.map(([lon, lat]) => ({ lon, lat })),
      14,
      true
    );
    const actualAll = [...geom.actualLeg1Pts, ...geom.actualLeg2Pts.slice(1)];
    fillArc(this.diversionActualLine, actualAll, 28);

    const placePin = (pin: THREE.Group | null, lon: number, lat: number) => {
      if (!pin) return;
      const gM = Math.max(0, this.hAt(lon, lat));
      const sDisk = ((90 - lat) / 180) * DISK_RAD;
      morphPos(sDisk, lon, gM * uHS + 1.2, this.gK, this.gY, p);
      morphNormal(sDisk, lon, this.gK, n);
      pin.position.copy(p);
      pin.quaternion.setFromUnitVectors(upRef, n);
    };
    placePin(this.diversionOriginPin, c.origin.lon, c.origin.lat);
    placePin(this.diversionStopPin, c.diversionStop.lon, c.diversionStop.lat);
    placePin(this.diversionDestPin, c.plannedDest.lon, c.plannedDest.lat);
  }

  /* ---------- Multi-Stop Custom Route, Lighthouses & Flight Explorer ---------- */
  private computeCityPairMetrics() {
    this.cityPairLegKm = [];
    this.cityPairCumKm = [0];
    if (this.cityPairStops.length < 2) {
      this.cityPairGcKm = null;
      this.cityPairFlatKm = null;
      return;
    }
    let totalGc = 0;
    let totalFlat = 0;
    for (let i = 0; i < this.cityPairStops.length - 1; i++) {
      const a = this.cityPairStops[i];
      const b = this.cityPairStops[i + 1];
      const legGc = Math.max(1, haversineKm(a.lat, a.lon, b.lat, b.lon));
      totalGc += legGc;
      this.cityPairLegKm.push(legGc);
      this.cityPairCumKm.push(totalGc);
      const [ax, ay] = lonLatToPlaneXY(a.lon, a.lat);
      const [bx, by] = lonLatToPlaneXY(b.lon, b.lat);
      totalFlat += (Math.hypot(bx - ax, by - ay) * Math.PI * EARTH_RADIUS_KM) / DISK_RAD;
    }
    this.cityPairGcKm = Math.round(totalGc);
    this.cityPairFlatKm = Math.round(totalFlat);
  }

  private getCityPairFlightSnapshot() {
    const totalKm = this.cityPairGcKm ?? 0;
    const flownKm = Math.round(totalKm * this.cityPairFlightProgress);
    let legLabel = 'No Route';
    if (this.cityPairStops.length >= 2) {
      const idx = Math.min(this.cityPairLegKm.length - 1, Math.max(0, this.cityPairFlightLegIndex));
      const a = this.cityPairStops[idx];
      const b = this.cityPairStops[idx + 1];
      if (a && b) {
        legLabel = `${idx + 1}/${this.cityPairStops.length - 1}: ${a.name} → ${b.name}`;
      }
    }
    return {
      active: this.cityPairFlightActive,
      playing: this.cityPairFlightActive && !this.cityPairFlightPaused,
      paused: this.cityPairFlightPaused,
      cameraMode: this.cityPairFlightCamMode,
      speedMult: this.cityPairFlightSpeedMult,
      progress: this.cityPairFlightProgress,
      altitudeKm: this.cityPairFlightAltKm,
      curLat: this.cityPairFlightCurLat,
      curLon: this.cityPairFlightCurLon,
      headingDeg: Math.round(this.cityPairFlightHeadingDeg),
      legIndex: this.cityPairFlightLegIndex,
      legLabel,
      totalKm,
      flownKm,
    };
  }

  private sampleCityPairFlightAt(
    progress: number,
    outPos: THREE.Vector3,
    outUp: THREE.Vector3
  ): { lon: number; lat: number; legIndex: number } | null {
    if (this.cityPairStops.length < 2) return null;
    const legs = this.cityPairStops.length - 1;
    const totalKm = Math.max(1, this.cityPairCumKm[legs] || 1);
    const targetKm = THREE.MathUtils.clamp(progress, 0, 1) * totalKm;

    let legIdx = legs - 1;
    for (let i = 0; i < legs; i++) {
      if (targetKm <= this.cityPairCumKm[i + 1] + 1e-4 || i === legs - 1) {
        legIdx = i;
        break;
      }
    }
    const legStartKm = this.cityPairCumKm[legIdx] ?? 0;
    const legLen = Math.max(1, this.cityPairLegKm[legIdx] ?? totalKm);
    const localT = THREE.MathUtils.clamp((targetKm - legStartKm) / legLen, 0, 1);

    const a = this.cityPairStops[legIdx];
    const b = this.cityPairStops[legIdx + 1];
    const onGlobe = this.gm > 0.5;
    const [lon, lat] = onGlobe
      ? slerpLonLat(a.lon, a.lat, b.lon, b.lat, localT)
      : interpolateFlatDiskLonLat(a.lon, a.lat, b.lon, b.lat, localT);

    const uHS = this.uniforms.uHS.value;
    const gM = Math.max(0, this.hAt(lon, lat));
    const baseLift = 3 + Math.sin(localT * Math.PI) * (onGlobe ? 34 : 18);
    // At default altitudeKm = 18 km the plane glides right on the drawn line; adjusting altitude explores ground-skimming to high dome/stars
    const altOffset =
      this.cityPairFlightAltKm <= 18
        ? ((this.cityPairFlightAltKm - 18) / 16) * (baseLift * 0.72)
        : ((this.cityPairFlightAltKm - 18) / 382) * 285;
    const finalAltUnits = Math.max(gM * uHS + 1.8, gM * uHS + baseLift + altOffset);
    const sDisk = ((90 - lat) / 180) * DISK_RAD;
    morphPos(sDisk, lon, finalAltUnits, this.gK, this.gY, outPos);
    morphNormal(sDisk, lon, this.gK, outUp);
    return { lon, lat, legIndex: legIdx };
  }

  public setCityPairRoute(from: CityPairEndpoint, to: CityPairEndpoint) {
    this.setCityPairStops([from, to], { frameCamera: true });
  }

  public setCityPairStops(
    stops: CityPairEndpoint[],
    opts: { frameCamera?: boolean } = {}
  ) {
    if (stops.length === 0) {
      this.clearCityPairRoute();
      return;
    }
    if (this.localGroundState.active) this.exitLocalGroundExplorer(true);
    this.stopRide();
    this.goal = null;
    if (this.flightSystem.getStateSnapshot((lon, lat) => this.hAt(lon, lat)).cockpitView) {
      this.flightSystem.setCockpitView(false);
    }
    if (this.yachtSystem.getStateSnapshot().bowView) {
      this.yachtSystem.setBowView(false);
    }
    if (this.issSystem.getSnapshot(this.simT).cockpitView) {
      this.issSystem.setCockpitView(false);
    }
    if (this.eyeView) {
      this.toggleEyeView(false, true);
    }
    this.animateFlipTo(0);

    if (stops.length < 2 && this.cityPairFlightActive) {
      this.stopCityPairFlight(false);
    }

    this.cityPairStops = stops.map((s) => ({ ...s }));
    this.cityPairStopOffsets = this.cityPairStops.map((_, i) =>
      this.cityPairStopOffsets[i] ? { ...this.cityPairStopOffsets[i] } : { dx: 0, dy: 0 }
    );
    if (stops.length <= 2) {
      this.cityPairDistOffset = { dx: 0, dy: 0 };
    }
    this.computeCityPairMetrics();
    this.rebuildCityPairOverlay();

    const first = this.cityPairStops[0];
    if (first && opts.frameCamera !== false) {
      this.setObserver(first.lon, first.lat, null, first.name);
    }
    if (this.cityPairStops.length >= 2) {
      if (opts.frameCamera !== false) {
        this.frameCityPairOverview(this.cityPairStops);
      }
      const last = this.cityPairStops[this.cityPairStops.length - 1];
      const stopsStr =
        this.cityPairStops.length > 2 ? ` (${this.cityPairStops.length} stops)` : '';
      this.activePresetLabel = `${first.name} → ${last.name}${stopsStr} (${(
        this.cityPairGcKm ?? 0
      ).toLocaleString('en-US')} km)`;
    } else if (first) {
      this.activePresetLabel = `Path start: ${first.name} — tap map or add destination`;
    }
    this.emitSnapshot();
  }

  public addCityPairStop(stop: CityPairEndpoint, frameCamera = false) {
    const prev = this.cityPairStops[this.cityPairStops.length - 1];
    if (
      prev &&
      Math.abs(prev.lat - stop.lat) < 0.01 &&
      Math.abs(prev.lon - stop.lon) < 0.01
    ) {
      return;
    }
    const nextStops = [...this.cityPairStops, { ...stop }];
    this.setCityPairStops(nextStops, { frameCamera });
  }

  public removeCityPairStop(index: number) {
    if (index < 0 || index >= this.cityPairStops.length) return;
    const nextStops = this.cityPairStops.filter((_, i) => i !== index);
    this.cityPairStopOffsets = this.cityPairStopOffsets.filter((_, i) => i !== index);
    if (nextStops.length === 0) {
      this.clearCityPairRoute();
      return;
    }
    this.setCityPairStops(nextStops, { frameCamera: false });
  }

  public setCityPairDrawMode(active: boolean) {
    this.cityPairDrawMode = active;
    if (active) {
      this.rulerActive = false;
      if (this.cityPairFlightActive) {
        this.stopCityPairFlight(false);
      }
    }
    this.renderer.domElement.style.cursor = active ? 'crosshair' : '';
    this.emitSnapshot();
  }

  public clearCityPairRoute() {
    this.stopCityPairFlight(false);
    this.cityPairDrawMode = false;
    this.renderer.domElement.style.cursor = '';
    this.cityPairStops = [];
    this.cityPairLegKm = [];
    this.cityPairCumKm = [0];
    this.cityPairGcKm = null;
    this.cityPairFlatKm = null;
    this.cityPairStopOffsets = [];
    this.cityPairDistOffset = { dx: 0, dy: 0 };
    this.clearCityPairOverlay();
    this.cityPairGroup.visible = false;
    this.syncLabelDom(this.cityPairDistEl, false, 0, 0, 'translate(-50%,-50%)', 1, '');
    this.emitSnapshot();
  }

  public startCityPairFlight(camMode?: CityPairFlightCameraMode) {
    if (this.cityPairStops.length < 2) return;
    if (this.localGroundState.active) this.exitLocalGroundExplorer(true);
    if (this.raceSystem.isActive()) this.raceSystem.stopRace();
    this.stopRide();
    this.goal = null;
    this.cityPairDrawMode = false;
    this.renderer.domElement.style.cursor = '';
    if (this.flightSystem.getStateSnapshot((lon, lat) => this.hAt(lon, lat)).cockpitView) {
      this.flightSystem.setCockpitView(false);
    }
    if (this.yachtSystem.getStateSnapshot().bowView) {
      this.yachtSystem.setBowView(false);
    }
    if (this.issSystem.getSnapshot(this.simT).cockpitView) {
      this.issSystem.setCockpitView(false);
    }
    if (this.eyeView) {
      this.toggleEyeView(false, true);
    }
    this.animateFlipTo(0);

    this.cityPairFlightActive = true;
    this.cityPairFlightPaused = false;
    this.cityPairFlightCamMode = camMode ?? 'chase';
    if (this.cityPairFlightProgress >= 0.995) {
      this.cityPairFlightProgress = 0;
    }
    this.cityPairFlightLookYaw = 0;
    this.cityPairFlightLookPitch = 0;
    this.cityPairFlightCamZoom = 1.0;

    if (!this.cityPairPlane) {
      this.cityPairPlane = createJetMesh('#38bdf8', true);
      this.cityPairGroup.add(this.cityPairPlane);
    }
    this.cityPairPlane.visible = true;
    this.cityPairGroup.visible = true;

    if (this.cityPairFlightCamMode === 'explore') {
      this.controls.enabled = true;
      this.camera.up.set(0, 1, 0);
      this.frameCityPairOverview(this.cityPairStops);
    } else {
      this.controls.enabled = false;
    }
    this.emitSnapshot();
  }

  public stopCityPairFlight(frameAfter = true) {
    if (!this.cityPairFlightActive) return;
    this.cityPairFlightActive = false;
    this.cityPairFlightPaused = false;
    if (this.cityPairPlane) {
      this.cityPairPlane.visible = false;
    }
    this.controls.enabled = true;
    this.camera.up.set(0, 1, 0);
    if (Math.abs(this.camera.fov - 60) > 0.2) {
      this.camera.fov = 60;
      this.camera.updateProjectionMatrix();
    }
    if (frameAfter && this.cityPairStops.length >= 2) {
      this.frameCityPairOverview(this.cityPairStops);
    }
    this.emitSnapshot();
  }

  public setCityPairFlightPaused(paused: boolean) {
    if (!this.cityPairFlightActive) return;
    this.cityPairFlightPaused = paused;
    this.emitSnapshot();
  }

  public setCityPairFlightCameraMode(mode: CityPairFlightCameraMode) {
    this.cityPairFlightCamMode = mode;
    this.cityPairFlightLookYaw = 0;
    this.cityPairFlightLookPitch = 0;
    this.cityPairFlightCamZoom = 1.0;
    this.goal = null;
    if (mode === 'explore') {
      this.controls.enabled = true;
      this.camera.up.set(0, 1, 0);
      if (Math.abs(this.camera.fov - 60) > 0.2) {
        this.camera.fov = 60;
        this.camera.updateProjectionMatrix();
      }
      if (this.cityPairPlane) {
        this.disk.updateMatrixWorld();
        const planeWorld = this._v3.copy(this.cityPairPlane.position).applyMatrix4(this.disk.matrixWorld);
        const upWorld = this._cpUp.copy(this._cpNorm).transformDirection(this.disk.matrixWorld).normalize();
        const tgt = planeWorld.clone();
        const pos = planeWorld
          .clone()
          .addScaledVector(upWorld, 115)
          .add(new THREE.Vector3(0, 65, 160));
        this.goal = { pos, tgt, n: 0 };
      }
    } else if (this.cityPairFlightActive) {
      this.controls.enabled = false;
      if (Math.abs(this.camera.fov - 60) > 0.2) {
        this.camera.fov = 60;
        this.camera.updateProjectionMatrix();
      }
    }
    this.emitSnapshot();
  }

  public focusKobayashiOverview() {
    if (this.localGroundState.active) this.exitLocalGroundExplorer(true);
    this.stopRide();
    if (this.mode === 'magneticOnly') this.setMode('terrain');
    if (this.eyeView) this.toggleEyeView(false, true);
    if (this.gTarget) this.toggleGlobe(false);
    this.animateFlipTo(0);
    this.layers.kobayashiOuter = true;
    const aNow = astro(this.simT);
    const camLonRad = normLon(aNow.sLon - 20) * RAD_DEG;
    this.goal = {
      pos: new THREE.Vector3(
        -3360 * Math.sin(camLonRad),
        2440,
        -3360 * Math.cos(camLonRad)
      ),
      tgt: new THREE.Vector3(0, 25, 0),
      n: 0,
    };
    this.activePresetLabel = 'Kobayashi Map (Jan 1907) · 32 Outer Lands';
    this.emitSnapshot();
  }

  public selectKobayashiLand(
    landId: number,
    opts?: { eyeView?: boolean; frameCamera?: boolean }
  ) {
    const land = KOBAYASHI_OUTER_LANDS.find((l) => l.id === landId);
    if (!land) return;
    if (this.localGroundState.active) this.exitLocalGroundExplorer(true);
    this.stopRide();
    if (this.mode === 'magneticOnly') this.setMode('terrain');
    if (this.gTarget) this.toggleGlobe(false);
    this.animateFlipTo(0);

    this.layers.kobayashiOuter = true;
    this.selectedKobayashiLandId = land.id;
    this.selectedAntarcticaStationId = null;

    const peak = this.kobayashiSystem.landPeaks.get(land.id);
    const px = peak ? peak.x : land.wx;
    const pz = peak ? peak.z : land.wz;

    this.obs.u = px / PLANE_W + 0.5;
    this.obs.v = 0.5 - pz / PLANE_W;
    this.obs.bonus = 0;
    this.applyObserver();
    this.scheduleObserverWeather(true, `${land.name} (Belt ${land.belt})`);
    this.activePresetLabel = `Kobayashi 1907 · #${land.id} ${land.name}`;

    if (opts?.eyeView) {
      if (!this.eyeView) this.toggleEyeView(true);
      this.obs.agl = 0;
      this.eyeZoom = 20;
      this.applyObserver();
      const hotspotPos = this.kobayashiSystem.anchors.hotspot;
      const peakPos = this.leuchtturm.group.position;
      const toHotspot = hotspotPos.clone().sub(peakPos);
      if (toHotspot.lengthSq() > 1) {
        toHotspot.y = Math.max(12, toHotspot.y);
        toHotspot.normalize();
        this.yaw = Math.atan2(-toHotspot.x, -toHotspot.z);
        this.pitch = THREE.MathUtils.clamp(Math.asin(toHotspot.y), -0.45, 0.72);
      }
    } else if (opts?.frameCamera !== false) {
      if (this.eyeView) this.toggleEyeView(false, true);
      const peakLocal = new THREE.Vector3(px, peak ? Math.max(8, peak.y) : land.peakHeight * 0.65, pz);
      const rLen = Math.hypot(px, pz) || 1;
      const inward = new THREE.Vector3(-px / rLen, 0, -pz / rLen);
      const tang = new THREE.Vector3(-pz / rLen, 0, px / rLen);
      this.goal = {
        pos: peakLocal
          .clone()
          .addScaledVector(inward, 320)
          .addScaledVector(tang, 165)
          .add(new THREE.Vector3(0, 240, 0)),
        tgt: peakLocal.clone().add(new THREE.Vector3(0, 12, 0)),
        n: 0,
      };
    }
    this.emitSnapshot();
  }

  public setCityPairFlightSpeedMult(mult: number) {
    this.cityPairFlightSpeedMult = THREE.MathUtils.clamp(mult, 50, 8000);
    this.emitSnapshot();
  }

  public setCityPairFlightAltitudeKm(altKm: number) {
    this.cityPairFlightAltKm = THREE.MathUtils.clamp(altKm, 2, 400);
    this.emitSnapshot();
  }

  public setCityPairFlightProgress(t: number) {
    this.cityPairFlightProgress = THREE.MathUtils.clamp(t, 0, 1);
    this.emitSnapshot();
  }

  public resetCityPairFlightLook() {
    this.cityPairFlightLookYaw = 0;
    this.cityPairFlightLookPitch = 0;
    this.cityPairFlightCamZoom = 1.0;
    this.lookYawVel = 0;
    this.lookPitchVel = 0;
    if (Math.abs(this.camera.fov - 60) > 0.2) {
      this.camera.fov = 60;
      this.camera.updateProjectionMatrix();
    }
  }

  private clearCityPairOverlay() {
    for (const cleanup of this.cityPairBadgeCleanups) {
      cleanup();
    }
    this.cityPairBadgeCleanups = [];
    for (const el of this.cityPairStopEls) {
      el.remove();
    }
    this.cityPairStopEls = [];
    for (const tower of this.cityPairStopTowers) {
      tower.dispose();
    }
    this.cityPairStopTowers = [];
    this.cityPairStopRings = [];
    this.cityPairStopPositions = [];
    this.cityPairPlane = null;

    while (this.cityPairGroup.children.length > 0) {
      const ch = this.cityPairGroup.children[0];
      this.cityPairGroup.remove(ch);
      ch.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Line) {
          obj.geometry?.dispose();
          const mat = obj.material;
          if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
          else mat?.dispose();
        }
      });
    }
    this.cityPairGcLine = null;
    this.cityPairFlatLine = null;
  }

  private rebuildCityPairOverlay() {
    this.clearCityPairOverlay();
    this.lastCityPairRenderKey = '';
    if (this.cityPairStops.length === 0) {
      this.cityPairGroup.visible = false;
      return;
    }

    const mkBaseRing = (hexColor: number) => {
      const rGeo = new THREE.RingGeometry(4.4, 7.2, 32);
      rGeo.rotateX(-Math.PI / 2);
      return new THREE.Mesh(
        rGeo,
        new THREE.MeshBasicMaterial({
          color: hexColor,
          transparent: true,
          opacity: 0.9,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
    };

    const total = this.cityPairStops.length;
    for (let idx = 0; idx < total; idx++) {
      const isFirst = idx === 0;
      const isLast = idx === total - 1 && total >= 2;
      const hexCol = isFirst ? 0x34d399 : isLast ? 0x38bdf8 : 0xfbbf24;
      const borderCol = isFirst
        ? 'rgba(52,211,153,0.72)'
        : isLast
          ? 'rgba(56,189,248,0.72)'
          : 'rgba(251,191,36,0.72)';
      const textCol = isFirst ? '#6ee7b7' : isLast ? '#7dd3fc' : '#fde68a';

      const tower = createLeuchtturm();
      const ring = mkBaseRing(hexCol);
      this.cityPairStopTowers.push(tower);
      this.cityPairStopRings.push(ring);
      this.cityPairStopPositions.push(new THREE.Vector3());
      this.cityPairGroup.add(tower.group, ring);

      if (!this.cityPairStopOffsets[idx]) {
        this.cityPairStopOffsets[idx] = { dx: 0, dy: 0 };
      }

      const el = document.createElement('div');
      el.className = 'map-label';
      el.style.color = textCol;
      el.style.borderColor = borderCol;
      el.style.background = 'rgba(4, 10, 24, 0.92)';
      el.style.fontSize = '10.5px';
      el.style.fontWeight = '700';
      el.style.pointerEvents = 'auto';
      el.style.cursor = 'grab';
      el.style.userSelect = 'none';
      el.style.touchAction = 'none';
      el.style.display = 'none';
      el.title = 'Drag to reposition text · Double-click to reset';

      let dragging = false;
      let startX = 0;
      let startY = 0;
      let origDx = 0;
      let origDy = 0;
      const onDown = (ev: PointerEvent) => {
        if (ev.button !== 0 && ev.pointerType === 'mouse') return;
        ev.stopPropagation();
        ev.preventDefault();
        dragging = true;
        startX = ev.clientX;
        startY = ev.clientY;
        const off = this.cityPairStopOffsets[idx] ?? { dx: 0, dy: 0 };
        origDx = off.dx;
        origDy = off.dy;
        el.style.cursor = 'grabbing';
      };
      const onMove = (ev: PointerEvent) => {
        if (!dragging) return;
        this.cityPairStopOffsets[idx] = {
          dx: origDx + (ev.clientX - startX),
          dy: origDy + (ev.clientY - startY),
        };
      };
      const onUp = () => {
        if (!dragging) return;
        dragging = false;
        el.style.cursor = 'grab';
      };
      const onDblClick = (ev: MouseEvent) => {
        ev.stopPropagation();
        this.cityPairStopOffsets[idx] = { dx: 0, dy: 0 };
      };
      el.addEventListener('pointerdown', onDown);
      el.addEventListener('dblclick', onDblClick);
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);
      this.cityPairBadgeCleanups.push(() => {
        el.removeEventListener('pointerdown', onDown);
        el.removeEventListener('dblclick', onDblClick);
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
      });
      this.labelLayer.appendChild(el);
      this.cityPairStopEls.push(el);
    }

    if (total >= 2) {
      const N_PER_LEG = 36;
      const totalPts = (total - 1) * N_PER_LEG + 1;

      const gcGeo = new THREE.BufferGeometry();
      gcGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(totalPts * 3), 3));
      this.cityPairGcLine = new THREE.Line(
        gcGeo,
        new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.95 })
      );
      this.cityPairGcLine.frustumCulled = false;

      const flatGeo = new THREE.BufferGeometry();
      flatGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(totalPts * 3), 3));
      this.cityPairFlatLine = new THREE.Line(
        flatGeo,
        new THREE.LineDashedMaterial({
          color: 0xfbbf24,
          dashSize: 16,
          gapSize: 9,
          transparent: true,
          opacity: 0.92,
        })
      );
      this.cityPairFlatLine.frustumCulled = false;

      this.cityPairGroup.add(this.cityPairGcLine, this.cityPairFlatLine);

      this.cityPairPlane = createJetMesh('#38bdf8', true);
      this.cityPairPlane.visible = this.cityPairFlightActive;
      this.cityPairGroup.add(this.cityPairPlane);
    }

    this.cityPairGroup.visible = true;
    this.syncCityPairOverlayMorph();
  }

  private syncCityPairOverlayMorph() {
    if (this.cityPairStops.length === 0 || !this.cityPairGroup.visible) return;
    const uHS = this.uniforms.uHS.value;
    const stopSig = this.cityPairStops
      .map((s) => `${s.id}:${s.lat.toFixed(2)},${s.lon.toFixed(2)}`)
      .join('>');
    const key = `${stopSig}|${this.gK.toFixed(6)}|${this.gY.toFixed(3)}|${uHS.toFixed(5)}`;
    if (key === this.lastCityPairRenderKey) return;
    this.lastCityPairRenderKey = key;

    const total = this.cityPairStops.length;
    const N_PER_LEG = 36;

    if (total >= 2 && this.cityPairGcLine) {
      const attr = this.cityPairGcLine.geometry.attributes.position as THREE.BufferAttribute;
      let vIdx = 0;
      for (let leg = 0; leg < total - 1; leg++) {
        const a = this.cityPairStops[leg];
        const b = this.cityPairStops[leg + 1];
        const startI = leg === 0 ? 0 : 1;
        for (let i = startI; i <= N_PER_LEG; i++) {
          const t = i / N_PER_LEG;
          const [lon, lat] = slerpLonLat(a.lon, a.lat, b.lon, b.lat, t);
          const gM = Math.max(0, this.hAt(lon, lat));
          const lift = 3 + Math.sin(t * Math.PI) * 34;
          const sDisk = ((90 - lat) / 180) * DISK_RAD;
          morphPos(sDisk, lon, gM * uHS + lift, this.gK, this.gY, this._cpMidPos);
          attr.setXYZ(vIdx++, this._cpMidPos.x, this._cpMidPos.y, this._cpMidPos.z);
        }
      }
      attr.needsUpdate = true;
      this.cityPairGcLine.geometry.computeBoundingSphere();
    }

    if (total >= 2 && this.cityPairFlatLine) {
      const attr = this.cityPairFlatLine.geometry.attributes.position as THREE.BufferAttribute;
      let vIdx = 0;
      for (let leg = 0; leg < total - 1; leg++) {
        const a = this.cityPairStops[leg];
        const b = this.cityPairStops[leg + 1];
        const startI = leg === 0 ? 0 : 1;
        for (let i = startI; i <= N_PER_LEG; i++) {
          const t = i / N_PER_LEG;
          const [lon, lat] = interpolateFlatDiskLonLat(a.lon, a.lat, b.lon, b.lat, t);
          const gM = Math.max(0, this.hAt(lon, lat));
          const lift = 3 + Math.sin(t * Math.PI) * 18;
          const sDisk = ((90 - lat) / 180) * DISK_RAD;
          morphPos(sDisk, lon, gM * uHS + lift, this.gK, this.gY, this._cpMidPos);
          attr.setXYZ(vIdx++, this._cpMidPos.x, this._cpMidPos.y, this._cpMidPos.z);
        }
      }
      attr.needsUpdate = true;
      this.cityPairFlatLine.geometry.computeBoundingSphere();
      this.cityPairFlatLine.computeLineDistances();
    }

    for (let idx = 0; idx < total; idx++) {
      const stop = this.cityPairStops[idx];
      const tower = this.cityPairStopTowers[idx];
      const ring = this.cityPairStopRings[idx];
      const outPos = this.cityPairStopPositions[idx];
      if (!outPos) continue;
      const gM = Math.max(0, this.hAt(stop.lon, stop.lat));
      const sDisk = ((90 - stop.lat) / 180) * DISK_RAD;
      morphPos(sDisk, stop.lon, gM * uHS + 0.5, this.gK, this.gY, outPos);
      morphNormal(sDisk, stop.lon, this.gK, this._cpNorm);
      if (tower) {
        tower.group.position.copy(outPos);
        tower.group.quaternion.setFromUnitVectors(this._up, this._cpNorm);
      }
      if (ring) {
        ring.position.copy(outPos).addScaledVector(this._cpNorm, 0.35);
        ring.quaternion.setFromUnitVectors(this._up, this._cpNorm);
      }
    }
  }

  private frameCityPairOverview(stops: CityPairEndpoint[]) {
    if (stops.length < 2) return;
    const from = stops[0];
    const to = stops[stops.length - 1];
    const uHS = this.uniforms.uHS.value;
    const targetGK = this.gTarget ? Math.PI / DISK_RAD : 0;
    const targetGY = this.gTarget ? DISK_RAD / Math.PI : 0;
    const placeVec = (lon: number, lat: number) => {
      const gM = Math.max(0, this.hAt(lon, lat));
      const sDisk = ((90 - lat) / 180) * DISK_RAD;
      return morphPos(sDisk, lon, gM * uHS, targetGK, targetGY);
    };
    const pts = stops.map((s) => placeVec(s.lon, s.lat));
    const pA = pts[0];
    const pB = pts[pts.length - 1];
    let maxSpan = pA.distanceTo(pB);
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        maxSpan = Math.max(maxSpan, pts[i].distanceTo(pts[j]));
      }
    }
    const chord = Math.max(120, maxSpan);

    if (this.gTarget) {
      const uMid = new THREE.Vector3();
      for (const s of stops) {
        uMid.add(sphDir(s.lat, s.lon));
      }
      if (uMid.lengthSq() < 0.01) {
        const uA = sphDir(from.lat, from.lon);
        uMid.crossVectors(uA, new THREE.Vector3(0, 1, 0));
        if (uMid.lengthSq() < 0.01) uMid.set(1, 0, 0);
      }
      uMid.normalize();
      const globeR = DISK_RAD / Math.PI;
      const tgt = uMid.clone().multiplyScalar(globeR * 0.72);
      const camDist = THREE.MathUtils.clamp(380 + chord * 1.18, 420, 2250);

      // Align camera forward XZ with (pB - pA)_xz so the path projects vertically on screen
      const dAB = pB.clone().sub(pA);
      const dirXZ = new THREE.Vector3(dAB.x, 0, dAB.z);
      let pos: THREE.Vector3;
      if (Math.abs(dAB.y) > chord * 0.45 || dirXZ.lengthSq() <= 1e-4) {
        const perpAdj = dirXZ.lengthSq() > 1e-4 ? dirXZ.clone().normalize() : new THREE.Vector3(0, 0, 1);
        const uHoriz = new THREE.Vector3(uMid.x, 0, uMid.z);
        const radialAlign = uHoriz.lengthSq() > 1e-4 ? uHoriz.normalize().dot(perpAdj) : 1;
        const sgn = dAB.y < 0 ? 1 : -1;
        const hMag = Math.max(0.18, Math.abs(radialAlign) * 0.55);
        pos = tgt
          .clone()
          .add(
            new THREE.Vector3(sgn * perpAdj.x * hMag, uMid.y, sgn * perpAdj.z * hMag)
              .normalize()
              .multiplyScalar(camDist)
          );
      } else {
        dirXZ.normalize();
        const a = -dirXZ.dot(uMid);
        const b = uMid.y;
        const hComp = Math.max(0.28, a > 0 ? a : 0.45);
        const vComp = Math.abs(b) < 0.18 ? 0.35 : b;
        pos = tgt
          .clone()
          .add(
            new THREE.Vector3(-dirXZ.x * hComp, vComp, -dirXZ.z * hComp)
              .normalize()
              .multiplyScalar(camDist)
          );
      }
      this.goal = { pos, tgt, n: 0 };
    } else {
      const mid = new THREE.Vector3();
      for (const p of pts) mid.add(p);
      mid.multiplyScalar(1 / pts.length);
      const dirAB = pB.clone().sub(pA);
      dirAB.y = 0;
      if (dirAB.lengthSq() < 1e-4) dirAB.set(0, 0, -1);
      else dirAB.normalize();
      const viewDist = THREE.MathUtils.clamp(chord * 1.48, 420, 2600);
      const tgt = mid.clone().addScaledVector(dirAB, viewDist * 0.02);
      const pos = mid
        .clone()
        .addScaledVector(dirAB, -viewDist * 0.72)
        .add(new THREE.Vector3(0, viewDist * 1.05, 0));
      this.goal = { pos, tgt, n: 0 };
    }
  }

  /* ---------- Commercial Flights & Cockpit View ---------- */
  public selectFlightRoute(routeId: string) {
    this.flightSystem.selectRoute(routeId);
    this.layers.flightRoutes = true;
    this.flightSystem.setVisible(true);
    const fSnap = this.flightSystem.getStateSnapshot((lon, lat) => this.hAt(lon, lat));
    if (!fSnap.cockpitView) {
      this.focusCameraOnGeo(fSnap.curLat, fSnap.curLon, 540);
    }
    this.emitSnapshot();
  }

  public setFlightPlaying(playing: boolean) {
    this.flightSystem.setPlaying(playing);
    this.emitSnapshot();
  }

  public setFlightSpeed(speedMult: number) {
    this.flightSystem.setSpeedMult(speedMult);
    this.emitSnapshot();
  }

  public setFlightProgress(t: number) {
    this.flightSystem.setProgress(t);
    this.emitSnapshot();
  }

  public setFlightAltitudeMode(exaggerated: boolean) {
    this.flightSystem.setExaggeratedAlt(exaggerated);
    this.emitSnapshot();
  }

  public toggleFlightCockpitView(force?: boolean) {
    const cur = this.flightSystem.getStateSnapshot((lon, lat) => this.hAt(lon, lat)).cockpitView;
    const next = force !== undefined ? force : !cur;
    if (next === cur) return;

    if (next) {
      if (this.localGroundState.active) this.exitLocalGroundExplorer();
      if (this.yachtSystem.getStateSnapshot().bowView) {
        this.yachtSystem.setBowView(false);
      }
      if (this.issSystem.getSnapshot(this.simT).cockpitView) {
        this.issSystem.setCockpitView(false);
      }
      if (this.eyeView) this.toggleEyeView(false, true);
      this.stopRide();
      this.goal = null;
      this.animateFlipTo(0);
      this.layers.flightRoutes = true;
      this.flightSystem.setVisible(true);
      this.flightSystem.setCockpitView(true);
      this.controls.enabled = false;
      this.cockpitYaw = 0;
      this.cockpitPitch = -0.22;
      this.camera.fov = 64;
      this.camera.updateProjectionMatrix();
    } else {
      this.flightSystem.setCockpitView(false);
      this.camera.up.set(0, 1, 0);
      this.camera.fov = 50;
      this.camera.updateProjectionMatrix();
      this.controls.enabled = true;
      const fSnap = this.flightSystem.getStateSnapshot((lon, lat) => this.hAt(lon, lat));
      this.focusCameraOnGeo(fSnap.curLat, fSnap.curLon, 440);
    }
    this.emitSnapshot();
  }

  private syncYachtFlatOceans(turningOn: boolean) {
    if (turningOn) {
      if (this.prevFlatOceansBeforeYacht === null) {
        this.prevFlatOceansBeforeYacht = this.layers.flatOceans;
      }
      if (!this.layers.flatOceans) {
        this.layers.flatOceans = true;
        this.uniforms.uFlatOcean.value = 1;
        this.refreshLabels();
        this.applyObserver();
        this.rebuildRulerGeometry();
      }
      this.yachtSystem.invalidateTracks();
    } else if (this.prevFlatOceansBeforeYacht !== null) {
      const restore = this.prevFlatOceansBeforeYacht;
      this.prevFlatOceansBeforeYacht = null;
      if (this.layers.flatOceans !== restore) {
        this.layers.flatOceans = restore;
        this.uniforms.uFlatOcean.value = restore ? 1 : 0;
        this.refreshLabels();
        this.applyObserver();
        this.rebuildRulerGeometry();
      }
    }
  }

  /* ---------- World-Record Yacht Journeys & Bow View ---------- */
  public selectYachtRoute(routeId: string) {
    this.yachtSystem.selectRoute(routeId);
    this.layers.yachtRoutes = true;
    this.yachtSystem.setVisible(true);
    this.syncYachtFlatOceans(true);
    const ySnap = this.yachtSystem.getStateSnapshot();
    if (!ySnap.bowView) {
      this.focusCameraOnGeo(ySnap.curLat, ySnap.curLon, 380);
    }
    this.emitSnapshot();
  }

  public setYachtPlaying(playing: boolean) {
    this.yachtSystem.setPlaying(playing);
    this.emitSnapshot();
  }

  public setYachtSpeed(speedMult: number) {
    this.yachtSystem.setSpeedMult(speedMult);
    this.emitSnapshot();
  }

  public setYachtProgress(t: number) {
    this.yachtSystem.setProgress(t);
    this.emitSnapshot();
  }

  public toggleYachtBowView(force?: boolean) {
    const cur = this.yachtSystem.getStateSnapshot().bowView;
    const next = force !== undefined ? force : !cur;
    if (next === cur) return;

    if (next) {
      if (this.localGroundState.active) this.exitLocalGroundExplorer();
      if (this.flightSystem.getStateSnapshot((lon, lat) => this.hAt(lon, lat)).cockpitView) {
        this.flightSystem.setCockpitView(false);
      }
      if (this.issSystem.getSnapshot(this.simT).cockpitView) {
        this.issSystem.setCockpitView(false);
      }
      if (this.eyeView) this.toggleEyeView(false, true);
      this.stopRide();
      this.goal = null;
      this.animateFlipTo(0);
      this.layers.yachtRoutes = true;
      this.yachtSystem.setVisible(true);
      this.syncYachtFlatOceans(true);
      this.yachtSystem.setBowView(true);
      this.controls.enabled = false;
      this.bowYaw = 0;
      this.bowPitch = -0.05;
      this.camera.fov = 66;
      this.camera.updateProjectionMatrix();
    } else {
      this.yachtSystem.setBowView(false);
      this.camera.up.set(0, 1, 0);
      this.camera.fov = 50;
      this.camera.updateProjectionMatrix();
      this.controls.enabled = true;
      const ySnap = this.yachtSystem.getStateSnapshot();
      this.focusCameraOnGeo(ySnap.curLat, ySnap.curLon, 340);
    }
    this.emitSnapshot();
  }

  /* ---------- Gamified World Geography Race Mode ---------- */
  private syncRaceOceanRelief() {
    const mode: 'flat' | 'relief' | null = this.raceSystem.needsFlatOceans()
      ? 'flat'
      : this.raceSystem.needsReliefOceans()
        ? 'relief'
        : null;

    if (mode !== null) {
      if (this.prevFlatOceansBeforeRace === null) {
        this.prevFlatOceansBeforeRace = this.layers.flatOceans;
      }
      const targetFlat = mode === 'flat';
      if (this.layers.flatOceans !== targetFlat) {
        this.layers.flatOceans = targetFlat;
        this.uniforms.uFlatOcean.value = targetFlat ? 1 : 0;
        this.refreshLabels();
        this.applyObserver();
        this.rebuildRulerGeometry();
      }
      this.raceSystem.invalidateGeometry();
    } else if (this.prevFlatOceansBeforeRace !== null) {
      const restore = this.prevFlatOceansBeforeRace;
      this.prevFlatOceansBeforeRace = null;
      if (this.layers.flatOceans !== restore) {
        this.layers.flatOceans = restore;
        this.uniforms.uFlatOcean.value = restore ? 1 : 0;
        this.refreshLabels();
        this.applyObserver();
        this.rebuildRulerGeometry();
      }
    }
  }

  private syncRaceUndersideFlip(turningOn: boolean) {
    if (turningOn) {
      if (this.prevFlipBeforeRace === null) {
        this.prevFlipBeforeRace = this.flipTargetDeg;
        this.prevModeBeforeRace = this.mode;
        this.prevTrenchLabelsBeforeRace = this.layers.trenchLabels;
      }
      if (this.gTarget) {
        this.gTarget = 0;
      }
      this.flipAxis = 'x';
      this.animateFlipTo(180);
      this.mode = 'bathymetry';
      this.uniforms.uMode.value = 4;
      this.uniforms.uLOS.value = 0;
      this.magSystem.uniforms.uIsolated.value = 0;
      this.layers.trenchLabels = true;
      this.refreshLabels();
      this.raceSystem.invalidateGeometry();
    } else if (this.prevFlipBeforeRace !== null) {
      const restoreFlip = this.prevFlipBeforeRace;
      const restoreMode = this.prevModeBeforeRace ?? 'terrain';
      const restoreTrenchLabels = this.prevTrenchLabelsBeforeRace ?? true;
      this.prevFlipBeforeRace = null;
      this.prevModeBeforeRace = null;
      this.prevTrenchLabelsBeforeRace = null;
      this.animateFlipTo(restoreFlip);
      this.mode = restoreMode;
      const modeIdx =
        restoreMode === 'terrain' || restoreMode === 'seasons' || restoreMode === 'weather'
          ? 0
          : restoreMode === 'infrared'
            ? 1
            : restoreMode === 'sight'
              ? 2
              : restoreMode === 'magneticOnly'
                ? 3
                : restoreMode === 'bathymetry'
                  ? 4
                  : restoreMode === 'reliefSlope'
                    ? 5
                    : restoreMode === 'twilight'
                      ? 7
                      : 6;
      this.uniforms.uMode.value = modeIdx;
      this.uniforms.uLOS.value = restoreMode === 'sight' ? 1 : 0;
      this.magSystem.uniforms.uIsolated.value = restoreMode === 'magneticOnly' ? 1 : 0;
      this.layers.trenchLabels = restoreTrenchLabels;
      this.refreshLabels();
      this.raceSystem.invalidateGeometry();
    }
  }

  private syncRaceCelestialLayers(kind: 'analemma' | 'eclipse' | null) {
    if (kind !== null) {
      if (this.prevSimTBeforeRace === null) {
        this.prevSunMoonBeforeRace = this.layers.sunMoon;
        this.prevSunTrackBeforeRace = this.layers.sunTrack;
        this.prevDayNightBeforeRace = this.layers.dayNight;
        this.prevSimTBeforeRace = this.simT;
      }
      this.layers.sunMoon = true;
      this.layers.dayNight = true;
      this.uniforms.uDN.value = 1;
      this.layers.sunTrack = kind === 'analemma';
      const celSync = this.raceSystem.getCelestialSyncTimeMs();
      if (celSync) {
        this.simT = celSync.simTimeMs;
        this.lastAnaKey = '';
      }
    } else if (this.prevSimTBeforeRace !== null) {
      this.layers.sunMoon = this.prevSunMoonBeforeRace ?? true;
      this.layers.sunTrack = this.prevSunTrackBeforeRace ?? false;
      this.layers.dayNight = this.prevDayNightBeforeRace ?? true;
      this.uniforms.uDN.value = this.layers.dayNight ? 1 : 0;
      this.simT = this.prevSimTBeforeRace;
      this.lastAnaKey = '';
      this.prevSunMoonBeforeRace = null;
      this.prevSunTrackBeforeRace = null;
      this.prevDayNightBeforeRace = null;
      this.prevSimTBeforeRace = null;
    }
  }

  public startRace(trackId?: RaceTrackId, subRouteId?: string) {
    if (this.localGroundState.active) this.exitLocalGroundExplorer();
    if (this.eyeView) {
      this.eyeView = false;
      this.eyeZoom = 0;
      this.npcHintEl.style.display = 'none';
    }
    if (this.flightSystem.getStateSnapshot((lon, lat) => this.hAt(lon, lat)).cockpitView) {
      this.flightSystem.setCockpitView(false);
    }
    if (this.yachtSystem.getStateSnapshot().bowView) {
      this.yachtSystem.setBowView(false);
    }
    if (this.issSystem.getSnapshot(this.simT).cockpitView) {
      this.issSystem.setCockpitView(false);
    }
    this.stopRide();
    this.goal = null;

    this.raceSystem.startRace(trackId, subRouteId);
    this.syncRaceOceanRelief();
    if (this.raceSystem.needsUndersideFlip()) {
      this.syncRaceUndersideFlip(true);
    } else {
      this.syncRaceUndersideFlip(false);
      this.animateFlipTo(0);
    }
    const celSync = this.raceSystem.getCelestialSyncTimeMs();
    this.syncRaceCelestialLayers(celSync?.kind ?? null);
    this.controls.enabled = false;
    this.camera.fov = 60;
    this.camera.updateProjectionMatrix();
    const rSnap = this.raceSystem.getSnapshot();
    this.activePresetLabel = `Race · ${rSnap.trackName}`;
    this.emitSnapshot();
  }

  public swapRaceOrbitFast(trackId: RaceTrackId, subRouteId?: string) {
    if (this.localGroundState.active) this.exitLocalGroundExplorer();
    const wasPaused = this.raceSystem.isActive() && this.raceSystem.isPaused();
    if (this.flightSystem.getStateSnapshot((lon, lat) => this.hAt(lon, lat)).cockpitView) {
      this.flightSystem.setCockpitView(false);
    }
    if (this.yachtSystem.getStateSnapshot().bowView) {
      this.yachtSystem.setBowView(false);
    }
    if (this.issSystem.getSnapshot(this.simT).cockpitView) {
      this.issSystem.setCockpitView(false);
    }
    this.stopRide();
    this.goal = null;

    this.raceSystem.swapOrbitFast(trackId, subRouteId);
    this.syncRaceOceanRelief();
    if (this.raceSystem.needsUndersideFlip()) {
      this.syncRaceUndersideFlip(true);
    } else {
      this.syncRaceUndersideFlip(false);
      this.animateFlipTo(0);
    }
    const celSync = this.raceSystem.getCelestialSyncTimeMs();
    this.syncRaceCelestialLayers(celSync?.kind ?? null);
    if (wasPaused) {
      this.syncPauseNpcToRaceView();
    } else {
      this.eyeView = false;
      this.eyeZoom = 0;
      this.npcHintEl.style.display = 'none';
      this.controls.enabled = false;
      this.camera.fov = 60;
      this.camera.updateProjectionMatrix();
    }
    const rSnap = this.raceSystem.getSnapshot();
    this.activePresetLabel = `Race · ${rSnap.trackName}`;
    this.emitSnapshot();
  }

  public stopRace() {
    if (!this.raceSystem.isActive()) return;
    this.raceSystem.stopRace();
    this.virtualRaceSteer = 0;
    this.virtualRaceThrottle = 0;
    this.virtualRaceBoost = false;
    this.eyeView = false;
    this.eyeZoom = 0;
    this.npcHintEl.style.display = 'none';
    this.syncRaceOceanRelief();
    this.syncRaceUndersideFlip(false);
    this.syncRaceCelestialLayers(null);
    this.camera.up.set(0, 1, 0);
    this.camera.fov = 50;
    this.camera.near = 0.4;
    this.camera.updateProjectionMatrix();
    this.controls.enabled = true;
    const rSnap = this.raceSystem.getSnapshot();
    this.focusCameraOnGeo(rSnap.curLat, rSnap.curLon, this.gTarget ? 390 : 340);
    this.emitSnapshot();
  }

  public startFreeFlight(opts?: {
    lat?: number;
    lon?: number;
    headingDeg?: number;
    aircraftId?: FreeFlightAircraftId;
    questId?: string;
  }) {
    if (this.localGroundState.active) this.exitLocalGroundExplorer();
    if (this.raceSystem.isActive()) this.stopRace();
    if (this.eyeView) {
      this.eyeView = false;
      this.eyeZoom = 0;
      this.npcHintEl.style.display = 'none';
    }
    if (this.flightSystem.getStateSnapshot((lon, lat) => this.hAt(lon, lat)).cockpitView) {
      this.flightSystem.setCockpitView(false);
    }
    if (this.yachtSystem.getStateSnapshot().bowView) {
      this.yachtSystem.setBowView(false);
    }
    if (this.issSystem.getSnapshot(this.simT).cockpitView) {
      this.issSystem.setCockpitView(false);
    }
    if (this.gTarget) this.toggleGlobe(false);
    this.animateFlipTo(0);
    this.stopRide();
    this.goal = null;
    this.controls.enabled = false;
    if (opts?.questId) {
      this.freeFlightSystem.launchNearQuest(opts.questId);
    } else {
      const geo = this.obsGeo();
      this.freeFlightSystem.start({
        lat: opts?.lat ?? geo.lat,
        lon: opts?.lon ?? geo.lon,
        headingDeg: opts?.headingDeg,
        aircraftId: opts?.aircraftId,
      });
    }
    this.activePresetLabel = 'GTAiroplane 6 · Free Flight';
    const geoOverlay = this.ensureGeoOverlay3D();
    geoOverlay.refreshTerrainHeights((lon, lat) => this.hAt(lon, lat), this.uniforms.uHS.value);
    const ffSnap = this.freeFlightSystem.getSnapshot();
    geoOverlay.setOptions({
      showBorders: ffSnap.showBorders,
      showRivers: ffSnap.showRivers,
      showCityBars: ffSnap.showCityBars,
      showCityLabels: ffSnap.showGeoLabels,
      showPeakLabels: ffSnap.showGeoLabels,
      showGeoLabels: ffSnap.showGeoLabels,
    });
    geoOverlay.setDetailTier(AIRCRAFT_BY_ID[ffSnap.aircraftId].detailTier);
    geoOverlay.setVisible(true);
    this.emitSnapshot();
  }

  public stopFreeFlight() {
    if (!this.freeFlightSystem.isActive()) return;
    const snap = this.freeFlightSystem.getSnapshot();
    this.freeFlightSystem.stop();
    if (this.geoOverlay3D) {
      this.geoOverlay3D.setOptions({
        showBorders: true,
        showRivers: true,
        showCityBars: this.layers.cityLabels,
        showCityLabels: this.layers.cityLabels && !this.eyeView,
        showPeakLabels: this.layers.peakLabels && !this.eyeView,
        showGeoLabels: this.layers.geoLabels && !this.eyeView,
      });
      this.geoOverlay3D.setDetailTier('regional');
    }
    this.virtualFlightSteer = 0;
    this.virtualFlightPitch = 0;
    this.virtualFlightThrottleDelta = 0;
    this.virtualFlightBoost = false;
    this.camera.up.set(0, 1, 0);
    this.camera.fov = 50;
    this.camera.updateProjectionMatrix();
    this.controls.enabled = true;
    this.focusCameraOnGeo(snap.curLat, snap.curLon, 340);
    this.emitSnapshot();
  }

  public setFreeFlightAircraft(id: FreeFlightAircraftId) {
    this.freeFlightSystem.setAircraft(id);
    this.geoOverlay3D?.setDetailTier(AIRCRAFT_BY_ID[id].detailTier);
  }

  public setFreeFlightCamera(mode: FreeFlightCameraMode) {
    this.freeFlightSystem.setCameraMode(mode);
  }

  public setFreeFlightQuest(questId: string) {
    this.freeFlightSystem.setQuest(questId);
  }

  public advanceFreeFlightQuest() {
    this.freeFlightSystem.advanceNextQuest();
  }

  public launchFreeFlightAtQuest(questId: string) {
    this.startFreeFlight({ questId });
  }

  public setFreeFlightMuted(muted: boolean) {
    this.freeFlightSystem.setMuted(muted);
  }

  public setFreeFlightThrottle(t01: number) {
    this.freeFlightSystem.setThrottle(t01);
  }

  public setFreeFlightSpeedScale(mult: number) {
    this.freeFlightSystem.setSpeedScale(mult);
  }

  public setFreeFlightGeoOptions(opts: {
    showBorders?: boolean;
    showRivers?: boolean;
    showCityBars?: boolean;
    showGeoLabels?: boolean;
  }) {
    this.freeFlightSystem.setGeoOptions(opts);
    this.geoOverlay3D?.setOptions(opts);
  }

  public setFreeFlightPaused(paused: boolean) {
    if (!this.freeFlightSystem.isActive()) return;
    this.freeFlightSystem.setPaused(paused);
    if (paused) {
      this.virtualFlightSteer = 0;
      this.virtualFlightPitch = 0;
      this.virtualFlightThrottleDelta = 0;
      this.virtualFlightBoost = false;
      this.disk.updateMatrixWorld();
      const acWorld = this.freeFlightSystem.getAircraftLocalPos(this._v3).applyMatrix4(this.disk.matrixWorld);
      this.camera.up.set(0, 1, 0);
      this.camera.fov = 52;
      this.camera.updateProjectionMatrix();
      this.controls.enabled = true;
      this.controls.target.copy(acWorld);
      this.camera.position.set(acWorld.x, acWorld.y + 260, acWorld.z + 280);
      this.controls.update();
    } else {
      this.controls.enabled = false;
    }
    this.emitSnapshot();
  }

  public toggleFreeFlightPause() {
    if (!this.freeFlightSystem.isActive()) return;
    this.setFreeFlightPaused(!this.freeFlightSystem.isPaused());
  }

  public setOnSelectGeoInfo(cb: ((info: GeoInfoCardData) => void) | null) {
    this.onSelectGeoInfo = cb;
  }

  public setOnSelectHistoryName(cb: ((entry: HistoricalNameEntry) => void) | null) {
    this.onSelectHistoryName = cb;
  }

  public focusHistoryName(entry: HistoricalNameEntry) {
    if (!this.layers.historyNames) {
      this.layers.historyNames = true;
      this.historyNamesOverlay.setVisible(true);
    }
    this.animateFlipTo(0);
    this.setObserver(entry.lon, entry.lat, null);
    if (!this.eyeView) {
      this.focusCameraOnGeo(entry.lat, entry.lon, entry.kind === 'country' ? 560 : 320);
    }
    this.activePresetLabel = `${entry.antiqueName} → ${entry.modernName}`;
    this.emitSnapshot();
  }

  public flyOverGeoPoint(lat: number, lon: number) {
    if (!this.freeFlightSystem.isActive()) {
      this.startFreeFlight({ lat, lon });
      this.freeFlightSystem.launchNearPoint(lat, lon);
      this.emitSnapshot();
      return;
    }
    this.controls.enabled = false;
    this.freeFlightSystem.launchNearPoint(lat, lon);
    this.emitSnapshot();
  }

  public setFreeFlightInput(input: {
    steer?: number;
    pitch?: number;
    throttleDelta?: number;
    boost?: boolean;
  }) {
    if (input.steer !== undefined) this.virtualFlightSteer = input.steer;
    if (input.pitch !== undefined) this.virtualFlightPitch = input.pitch;
    if (input.throttleDelta !== undefined) this.virtualFlightThrottleDelta = input.throttleDelta;
    if (input.boost !== undefined) this.virtualFlightBoost = input.boost;
  }

  public clearFreeFlightDiscovery() {
    this.freeFlightSystem.clearLastDiscovery();
  }

  public addFreeFlightLookOffset(dYaw: number, dPitch: number) {
    this.freeFlightSystem.addLookOffset(dYaw, dPitch);
  }

  public adjustFreeFlightZoom(factor: number) {
    this.freeFlightSystem.adjustZoom(factor);
  }

  public resetFreeFlightLook() {
    this.freeFlightSystem.resetLook();
  }

  public getFreeFlightProgress() {
    return this.freeFlightSystem.getProgress();
  }

  public resetFreeFlightProgress() {
    this.freeFlightSystem.resetProgress();
  }

  public restartRace() {
    if (!this.raceSystem.isActive()) {
      this.startRace();
      return;
    }
    this.goal = null;
    this.eyeView = false;
    this.eyeZoom = 0;
    this.npcHintEl.style.display = 'none';
    this.controls.enabled = false;
    this.camera.fov = 60;
    this.camera.updateProjectionMatrix();
    this.raceSystem.restartRace();
    this.syncRaceUndersideFlip(this.raceSystem.needsUndersideFlip());
    if (!this.raceSystem.needsUndersideFlip()) {
      this.animateFlipTo(0);
    }
    const celSync = this.raceSystem.getCelestialSyncTimeMs();
    this.syncRaceCelestialLayers(celSync?.kind ?? null);
    this.emitSnapshot();
  }

  public setRaceSubRoute(subRouteId: string) {
    this.raceSystem.setSubRoute(subRouteId);
    if (this.raceSystem.isActive()) {
      this.syncRaceOceanRelief();
      this.syncRaceUndersideFlip(this.raceSystem.needsUndersideFlip());
      const celSync = this.raceSystem.getCelestialSyncTimeMs();
      this.syncRaceCelestialLayers(celSync?.kind ?? null);
      if (this.raceSystem.isPaused()) {
        this.syncPauseNpcToRaceView();
      }
    }
    this.emitSnapshot();
  }

  public setRaceCameraMode(mode: RaceCameraMode) {
    this.raceSystem.setCameraMode(mode);
    this.raceSystem.resetLookOffset();
    if (this.raceSystem.isActive() && this.raceSystem.isPaused() && this.eyeView) {
      this.syncPauseNpcToRaceView();
    }
    this.emitSnapshot();
  }

  public setRaceZoomDist(dist: number) {
    this.raceSystem.setZoomDist(dist);
    this.emitSnapshot();
  }

  public setRaceDifficulty(diff: RaceDifficulty) {
    this.raceSystem.setDifficulty(diff);
    this.emitSnapshot();
  }

  public setRaceSteerAssist(enabled: boolean) {
    this.raceSystem.setSteerAssist(enabled);
    this.emitSnapshot();
  }

  public setRaceMuted(muted: boolean) {
    this.raceSystem.setMuted(muted);
    this.emitSnapshot();
  }

  private syncPauseNpcToRaceView() {
    this.disk.updateMatrixWorld();
    const rSnap = this.raceSystem.getSnapshot();
    const gotCam = this.raceSystem.getCameraTransform(
      (lon, lat) => this.hAt(lon, lat),
      this.uniforms.uHS.value,
      this.gK,
      this.gY,
      this.layers.flatOceans,
      this._v3,
      this._v3b,
      this._v3c,
      0.016,
      this.moon.position
    );
    const camPosWorld = new THREE.Vector3();
    const lookDirWorld = new THREE.Vector3();
    if (gotCam) {
      camPosWorld.copy(this._v3).applyMatrix4(this.disk.matrixWorld);
      const lookAtWorld = this._v3b.clone().applyMatrix4(this.disk.matrixWorld);
      lookDirWorld.copy(lookAtWorld).sub(camPosWorld);
      if (lookDirWorld.lengthSq() < 1e-6) {
        lookDirWorld.set(0, -0.3, -1);
      }
      lookDirWorld.normalize();
    } else {
      camPosWorld.copy(this.camera.position);
      this.camera.getWorldDirection(lookDirWorld);
    }

    const [px, py] = lonLatToPlaneXY(rSnap.curLon, rSnap.curLat);
    this.obs.u = THREE.MathUtils.clamp((px / DISK_RAD + 1) / 2, 0, 1);
    this.obs.v = THREE.MathUtils.clamp((py / DISK_RAD + 1) / 2, 0, 1);
    this.obs.bonus = 0;
    this.obs.agl =
      rSnap.trackId === 'iss-orbit'
        ? 400000
        : rSnap.isPlaneRace || rSnap.isSeabedSection
          ? 1000
          : 0;
    this.eyeView = true;
    this.controls.enabled = false;
    this.goal = null;
    this.eyeMorphBearingRad = null;
    this.applyObserver();

    const npcWorld = this.getNpcWorldPos(this._v3d);
    const camOffset = this._v3e.copy(camPosWorld).sub(npcWorld);
    const projDist = Math.max(2, -camOffset.dot(lookDirWorld));
    this.eyeZoom = THREE.MathUtils.clamp(projDist, 2, EarthEngine.MAX_EYE_ZOOM);
    this.syncEyeYawPitchFromWorldDir(lookDirWorld);
    this.camera.fov = 62;
    this.camera.near = 0.25;
    this.camera.updateProjectionMatrix();
    this.scheduleObserverWeather(true, rSnap.currentRegionLabel);
  }

  public setRacePaused(paused: boolean) {
    if (!this.raceSystem.isActive()) return;
    const wasPaused = this.raceSystem.isPaused();
    if (paused && !wasPaused) {
      this.raceSystem.setPaused(true);
      this.syncPauseNpcToRaceView();
    } else if (!paused && wasPaused) {
      this.goal = null;
      const camPosWorld = this.camera.position.clone();
      const lookFwdWorld = new THREE.Vector3();
      this.camera.getWorldDirection(lookFwdWorld);
      const lookPosWorld = camPosWorld.clone().addScaledVector(lookFwdWorld, 60);

      this.eyeView = false;
      this.eyeZoom = 0;
      this.npcHintEl.style.display = 'none';
      this.controls.enabled = false;
      if (this.raceSystem.needsUndersideFlip()) {
        this.syncRaceUndersideFlip(true);
      } else {
        if (this.isUnderside(this.flipTargetDeg)) {
          this.animateFlipTo(0);
        }
        if (this.mode === 'bathymetry') {
          this.setMode('terrain');
        }
      }
      this.raceSystem.setPaused(false);
      this.disk.updateMatrixWorld();
      this.raceSystem.snapCameraFromWorld(camPosWorld, lookPosWorld, this.disk.matrixWorld);
      this.applyObserver();
    }
    this.emitSnapshot();
  }

  public toggleRaceSeabedExplore() {
    if (this.gTarget) {
      this.toggleGlobe(false);
    }
    const enteringSeabed = !(this.isUnderside(this.flipTargetDeg) || this.mode === 'bathymetry');
    if (enteringSeabed) {
      this.setMode('bathymetry');
    } else {
      this.setMode('terrain');
    }
  }

  public toggleRaceMagnetismExplore() {
    const isOn = this.layers.magDots || this.layers.magLines || this.layers.magRings;
    this.setMagnetismEnabled(!isOn);
  }

  public resetRaceLook() {
    this.raceSystem.resetLookOffset();
  }

  public setRaceVirtualControls(steer: number, throttle: number, boost: boolean) {
    this.virtualRaceSteer = steer;
    this.virtualRaceThrottle = throttle;
    this.virtualRaceBoost = boost;
  }

  /* ---------- Underwater Submarine Telecom Cables ---------- */
  public setSubseaCableOptions(opts: Partial<Omit<SubseaCableSnapshot, 'activeCount'>>) {
    if (opts.enabled !== undefined) {
      this.layers.subseaCables = opts.enabled;
      this.cableSystem.setVisible(opts.enabled);
    }
    const { enabled: _ignored, ...rest } = opts;
    if (Object.keys(rest).length > 0) {
      this.cableSystem.setOptions(rest);
    }
    this.emitSnapshot();
  }

  public focusSubseaCable(cableId: string) {
    const cable = SUBSEA_CABLES.find((c) => c.id === cableId);
    if (!cable) return;
    if (this.localGroundState.active) this.exitLocalGroundExplorer();
    this.layers.subseaCables = true;
    this.cableSystem.setVisible(true);
    const regionKey: Record<typeof cable.region, keyof Omit<SubseaCableSnapshot, 'activeCount'>> = {
      transatlantic: 'showTransatlantic',
      transpacific: 'showTranspacific',
      'eurasia-africa': 'showEurasiaAfrica',
      'americas-polar': 'showAmericasPolar',
    };
    this.cableSystem.setOptions({
      selectedCableId: cable.id,
      seabedMode: true,
      [regionKey[cable.region]]: true,
    });
    const mid = cable.waypoints[Math.floor(cable.waypoints.length / 2)];
    if (mid) {
      if (this.eyeView) {
        this.setObserver(mid[0], mid[1], null, cable.name);
        this.eyeZoom = Math.max(this.eyeZoom, 380);
      } else {
        this.focusCameraOnGeo(mid[1], mid[0], this.gTarget ? 540 : 680);
      }
    }
    this.activePresetLabel = `${cable.name} (${cable.lengthKm.toLocaleString('en-US')} km)`;
    this.emitSnapshot();
  }

  public inspectBottomSeabedCables() {
    this.layers.subseaCables = true;
    this.cableSystem.setVisible(true);
    this.cableSystem.setOptions({ seabedMode: true });
    this.setMode('bathymetry');
  }

  public traceCableOnRuler(cableId?: string) {
    const targetId = cableId ?? this.cableSystem.getSnapshot().selectedCableId;
    const cable = SUBSEA_CABLES.find((c) => c.id === targetId);
    if (!cable) return;
    this.rulerPoints = cable.waypoints.map(([lon, lat], idx) => ({
      id: `${cable.id}-${idx}-${Date.now()}`,
      lat,
      lon,
      alt: this.hAt(lon, lat),
    }));
    this.rulerActive = false;
    this.rebuildRulerGeometry();
    this.activePresetLabel = `${cable.name} · ${cable.lengthKm.toLocaleString('en-US')} km`;
    this.emitSnapshot();
  }

  /* ---------- ISS Orbit, Circular Cupola Cockpit & Earth-Wide Trail Lines ---------- */
  public setIssActive(active: boolean) {
    this.layers.issOrbit = active;
    this.issSystem.setActive(active);
    if (!active && this.issSystem.getSnapshot(this.simT).cockpitView) {
      this.toggleIssCockpitView(false);
      return;
    }
    this.emitSnapshot();
  }

  public toggleIssCockpitView(force?: boolean) {
    const cur = this.issSystem.getSnapshot(this.simT).cockpitView;
    const next = force !== undefined ? force : !cur;
    if (next === cur) return;

    if (next) {
      if (this.localGroundState.active) this.exitLocalGroundExplorer();
      if (this.flightSystem.getStateSnapshot((lon, lat) => this.hAt(lon, lat)).cockpitView) {
        this.flightSystem.setCockpitView(false);
      }
      if (this.yachtSystem.getStateSnapshot().bowView) {
        this.yachtSystem.setBowView(false);
      }
      if (this.eyeView) this.toggleEyeView(false, true);
      this.stopRide();
      this.goal = null;
      this.animateFlipTo(0);
      this.layers.issOrbit = true;
      this.issSystem.setActive(true);
      this.issSystem.setCockpitView(true);
      this.controls.enabled = false;
      this.issYaw = 0;
      this.issPitch = -0.82;
      this.camera.fov = 68;
      this.camera.updateProjectionMatrix();
    } else {
      this.issSystem.setCockpitView(false);
      this.camera.up.set(0, 1, 0);
      this.camera.fov = 50;
      this.camera.updateProjectionMatrix();
      this.controls.enabled = true;
      const iSnap = this.issSystem.getSnapshot(this.simT);
      this.focusCameraOnGeo(iSnap.curLat, iSnap.curLon, 560);
    }
    this.emitSnapshot();
  }

  public setIssPlaying(playing: boolean) {
    this.issSystem.setPlaying(playing);
    this.emitSnapshot();
  }

  public setIssSpeed(speedMult: number) {
    this.issSystem.setSpeedMult(speedMult);
    this.emitSnapshot();
  }

  public setIssTrailEnabled(enabled: boolean) {
    this.issSystem.setTrailEnabled(enabled);
    this.emitSnapshot();
  }

  public setIssTrailColor(hex: string) {
    this.issSystem.setTrailColor(hex);
    this.emitSnapshot();
  }

  public setIssTrailThickness(px: number) {
    this.issSystem.setTrailThickness(px);
    this.emitSnapshot();
  }

  public setIssShowFutureArc(show: boolean) {
    this.issSystem.setShowFutureArc(show);
    this.emitSnapshot();
  }

  public clearIssTrail() {
    this.issSystem.clearTrail();
    this.emitSnapshot();
  }

  /* ---------- Tilted ISS-Altitude Route & Network Overview ---------- */
  public focusIssOverview(subject: 'flights' | 'yachts' | 'iss' | 'cables' | 'weather' | 'disasters') {
    if (this.localGroundState.active) this.exitLocalGroundExplorer();
    if (this.flightSystem.getStateSnapshot((lon, lat) => this.hAt(lon, lat)).cockpitView) {
      this.flightSystem.setCockpitView(false);
    }
    if (this.yachtSystem.getStateSnapshot().bowView) {
      this.yachtSystem.setBowView(false);
    }
    if (this.issSystem.getSnapshot(this.simT).cockpitView) {
      this.issSystem.setCockpitView(false);
    }
    if (this.eyeView) this.toggleEyeView(false, true);
    this.stopRide();
    this.camera.up.set(0, 1, 0);
    this.camera.fov = 50;
    this.camera.updateProjectionMatrix();
    this.controls.enabled = true;
    this.animateFlipTo(0);

    let tgt = new THREE.Vector3(0, 0, 0);
    let camPos = this.gTarget ? new THREE.Vector3(0, 620, 880) : new THREE.Vector3(0, 960, 1280);

    if (subject === 'flights') {
      this.layers.flightRoutes = true;
      this.flightSystem.setVisible(true);
      const fSnap = this.flightSystem.getStateSnapshot((lon, lat) => this.hAt(lon, lat));
      const route = COMMERCIAL_FLIGHTS.find((r) => r.id === fSnap.activeRouteId) ?? COMMERCIAL_FLIGHTS[0];
      const centroid = new THREE.Vector3();
      for (const stop of route.stops) {
        const s = ((90 - stop.lat) / 180) * DISK_RAD;
        centroid.add(morphPos(s, stop.lon, 0, this.gK, this.gY));
      }
      if (route.stops.length > 0) centroid.divideScalar(route.stops.length);
      if (this.gTarget) {
        const dir = centroid.lengthSq() > 1e-2 ? centroid.clone().normalize() : new THREE.Vector3(0, 0.5, 1).normalize();
        const side = new THREE.Vector3(0, 1, 0).cross(dir);
        if (side.lengthSq() < 0.01) side.set(1, 0, 0);
        side.normalize();
        camPos = dir.clone().multiplyScalar(840).addScaledVector(side, 180).add(new THREE.Vector3(0, 220, 0));
        tgt = new THREE.Vector3(0, 0, 0);
      } else {
        tgt = centroid.multiplyScalar(0.45);
        camPos = new THREE.Vector3(tgt.x * 0.55 + 160, 920, tgt.z * 0.55 + 1140);
      }
      this.activePresetLabel = `ISS Route Overview · ${route.code}`;
    } else if (subject === 'yachts') {
      this.layers.yachtRoutes = true;
      this.yachtSystem.setVisible(true);
      this.syncYachtFlatOceans(true);
      const ySnap = this.yachtSystem.getStateSnapshot();
      const route = WORLD_RECORD_YACHTS.find((r) => r.id === ySnap.activeRouteId) ?? WORLD_RECORD_YACHTS[0];
      const centroid = new THREE.Vector3();
      for (const p of route.ports) {
        const s = ((90 - p.lat) / 180) * DISK_RAD;
        centroid.add(morphPos(s, p.lon, 0, this.gK, this.gY));
      }
      if (route.ports.length > 0) centroid.divideScalar(route.ports.length);
      if (this.gTarget) {
        const dir = centroid.lengthSq() > 1e-2 ? centroid.clone().normalize() : new THREE.Vector3(0, -0.3, 1).normalize();
        camPos = dir.clone().multiplyScalar(860).add(new THREE.Vector3(0, 260, 0));
        tgt = new THREE.Vector3(0, 0, 0);
      } else {
        tgt = centroid.multiplyScalar(0.3);
        camPos = new THREE.Vector3(tgt.x * 0.4, 960, tgt.z * 0.4 + 1240);
      }
      this.activePresetLabel = `ISS Voyage Overview · ${route.code}`;
    } else if (subject === 'iss') {
      this.layers.issOrbit = true;
      this.issSystem.setActive(true);
      camPos = this.gTarget ? new THREE.Vector3(0, 620, 900) : new THREE.Vector3(0, 980, 1280);
      this.activePresetLabel = 'ISS Orbital Track Overview';
    } else if (subject === 'cables') {
      this.layers.subseaCables = true;
      this.cableSystem.setVisible(true);
      this.cableSystem.setOptions({ seabedMode: true });
      camPos = this.gTarget ? new THREE.Vector3(0, 620, 900) : new THREE.Vector3(0, 980, 1280);
      this.activePresetLabel = 'ISS Subsea Cable Network Overview';
    } else if (subject === 'weather') {
      this.layers.weatherClouds = true;
      this.weatherSystem.setVisible(true);
      camPos = this.gTarget ? new THREE.Vector3(0, 620, 900) : new THREE.Vector3(0, 960, 1260);
      this.activePresetLabel = 'ISS Global Weather Overview';
    } else if (subject === 'disasters') {
      this.layers.disasters = true;
      this.disasterSystem.setVisible(true);
      camPos = this.gTarget ? new THREE.Vector3(0, 560, 860) : new THREE.Vector3(0, 960, 1260);
      this.activePresetLabel = 'ISS Tectonic & Volcanoes Overview';
    }

    this.goal = { pos: camPos, tgt, n: 0 };
    this.emitSnapshot();
  }

  /* ---------- WASD Target (Lighthouse NPC vs Minimal Map Panning) ---------- */
  public setWasdTarget(target: WasdTarget) {
    this.wasdTarget = target;
    this.emitSnapshot();
  }

  public nudgeWasd(code: string, fast = false) {
    const stepMult = fast ? 2.5 : 1.0;
    const f = code === 'KeyW' || code === 'ArrowUp' ? 1 : code === 'KeyS' || code === 'ArrowDown' ? -1 : 0;
    const sd = code === 'KeyD' || code === 'ArrowRight' ? 1 : code === 'KeyA' || code === 'ArrowLeft' ? -1 : 0;
    if (!f && !sd) return;

    this.goal = null;
    if (this.ride) this.stopRide();

    if (this.localGroundState.active) {
      const stepU = THREE.MathUtils.clamp(this.localEyeAglM * 0.014, 1.8, 36) * stepMult;
      const fwdX = -Math.sin(this.yaw);
      const fwdZ = -Math.cos(this.yaw);
      const rtX = Math.cos(this.yaw);
      const rtZ = -Math.sin(this.yaw);
      this.localPosX = THREE.MathUtils.clamp(
        this.localPosX + (fwdX * f + rtX * sd) * stepU,
        -95,
        95
      );
      this.localPosZ = THREE.MathUtils.clamp(
        this.localPosZ + (fwdZ * f + rtZ * sd) * stepU,
        -95,
        95
      );
      const geo = this.localStage.localXZToLatLon(this.localPosX, this.localPosZ);
      const [px, py] = lonLatToPlaneXY(geo.lon, geo.lat);
      this.obs.u = THREE.MathUtils.clamp((px / DISK_RAD + 1) / 2, 0, 1);
      this.obs.v = THREE.MathUtils.clamp((py / DISK_RAD + 1) / 2, 0, 1);
      this.emitSnapshot();
      return;
    }

    const dist = this.camera.position.distanceTo(this.controls.target);
    const uvStep = this.obs.agl <= 50 ? 0.004 : this.obs.agl <= 400000 ? 0.012 : 0.028;
    if (this.eyeView || this.wasdTarget === 'lighthouse') {
      const prevNpc = !this.eyeView ? this.getNpcWorldPos(new THREE.Vector3()) : null;
      this.moveLighthouseAlongCamera(f, sd, uvStep * stepMult);
      if (prevNpc) this.syncOrbitDeltaWithNpc(prevNpc);
      this.emitSnapshot();
      return;
    }

    if (this.gm > 0.5) {
      const off = this._v3.copy(this.camera.position).sub(this.controls.target);
      this._sph.setFromVector3(off);
      this._sph.theta -= sd * 0.065 * stepMult;
      this._sph.phi = THREE.MathUtils.clamp(this._sph.phi - f * 0.065 * stepMult, 0.05, Math.PI - 0.05);
      off.setFromSpherical(this._sph);
      this.camera.position.copy(this.controls.target).add(off);
    } else {
      this.camera.getWorldDirection(this._v3);
      this._v3.y = 0;
      if (this._v3.lengthSq() < 1e-4) {
        this._v3.copy(this.camera.up).applyQuaternion(this.camera.quaternion);
        this._v3.y = 0;
      }
      if (this._v3.lengthSq() < 1e-6) this._v3.set(0, 0, -1);
      this._v3.normalize();
      const rt = this._v3b.set(-this._v3.z, 0, this._v3.x);
      const nudgeDist = Math.max(dist, 30) * 0.045 * stepMult;
      const mv = this._v3c.copy(this._v3).multiplyScalar(f).addScaledVector(rt, sd).multiplyScalar(nudgeDist);
      this.camera.position.add(mv);
      this.controls.target.add(mv);
    }
    this.controls.update();
    this.emitSnapshot();
  }

  private moveLighthouseAlongCamera(f: number, sd: number, uvStepScale: number) {
    this.disk.updateMatrixWorld();
    const gObs = this.obsGeo();
    const sObs = ((90 - gObs.lat) / 180) * DISK_RAD;
    const surfUp = morphNormal(sObs, gObs.lon, this.gK, this._v3b)
      .multiplyScalar(this.getSideSign())
      .transformDirection(this.disk.matrixWorld)
      .normalize();

    this.camera.getWorldDirection(this._v3);
    const fwdTang = this._v3c.copy(this._v3).addScaledVector(surfUp, -this._v3.dot(surfUp));
    if (fwdTang.lengthSq() < 1e-4) {
      this.camera.getWorldDirection(this._v3);
      fwdTang.copy(this.camera.up).applyQuaternion(this.camera.quaternion);
      fwdTang.addScaledVector(surfUp, -fwdTang.dot(surfUp));
    }
    if (fwdTang.lengthSq() < 1e-4) fwdTang.set(0, 0, -1);
    fwdTang.normalize();

    const rtTang = this._v3d.crossVectors(fwdTang, surfUp).normalize();
    const mvWorld = this._v3e.copy(fwdTang).multiplyScalar(f).addScaledVector(rtTang, sd);
    if (mvWorld.lengthSq() < 1e-6) return;
    mvWorld.normalize();

    const invDiskQ = this._q1.setFromRotationMatrix(this.disk.matrixWorld).invert();
    const mvLocal = mvWorld.applyQuaternion(invDiskQ);

    if (this.gm > 0.5) {
      const pSph = sphDir(gObs.lat, gObs.lon, this._v3);
      const stepRad = uvStepScale * Math.PI;
      pSph.addScaledVector(mvLocal, stepRad).normalize();
      const newLat = THREE.MathUtils.clamp(Math.asin(THREE.MathUtils.clamp(pSph.y, -1, 1)) / RAD_DEG, -89.4, 89.4);
      const newLon = Math.atan2(pSph.x, pSph.z) / RAD_DEG;
      const [px, py] = lonLatToPlaneXY(newLon, newLat);
      this.obs.u = THREE.MathUtils.clamp((px / DISK_RAD + 1) / 2, 0, 1);
      this.obs.v = THREE.MathUtils.clamp((py / DISK_RAD + 1) / 2, 0, 1);
    } else {
      const nu = this.obs.u + mvLocal.x * uvStepScale;
      const nv = this.obs.v - mvLocal.z * uvStepScale;
      if (!this.inOuterExtent(nu, nv)) return;
      this.obs.u = nu;
      this.obs.v = nv;
    }

    this.obs.bonus = 0;
    let bob = 0;
    if (this.obs.agl <= 50) {
      this.walkBobPhase += 0.45;
      bob = Math.abs(Math.sin(this.walkBobPhase)) * 0.24;
    }
    this.applyObserver(bob);
    this.scheduleObserverWeather(false);
  }

  /* ---------- Live Weather & 3D Clouds ---------- */
  public togglePointWeather(force?: boolean) {
    const next = force !== undefined ? force : !this.pointWeatherEnabled;
    this.pointWeatherEnabled = next;
    if (next) {
      this.scheduleObserverWeather(true);
    } else {
      if (this.obsWeatherDebounceTimer !== null) {
        window.clearTimeout(this.obsWeatherDebounceTimer);
        this.obsWeatherDebounceTimer = null;
      }
      this.obsWeatherReqSeq++;
      const g = this.obsGeo();
      const placeName = this.resolveLocationLabel(g.lat, g.lon, this.obs.ground);
      this.obsWeather = {
        status: 'idle',
        placeName,
        lat: g.lat,
        lon: g.lon,
        tempC: null,
        humidityPct: null,
        pressureHpa: null,
        windKmh: null,
        windDirDeg: null,
        cloudTotalPct: null,
        wmoCode: null,
        wmoLabel: 'Weather off',
        precipKind: 'none',
      };
      if (this.layers.weatherClouds) {
        this.setLayer('weatherClouds', false);
        return;
      }
    }
    this.emitSnapshot();
  }

  public refreshWeather() {
    this.pointWeatherEnabled = true;
    this.layers.weatherClouds = true;
    this.weatherSystem.setVisible(true);
    this.scheduleObserverWeather(true);
    void this.weatherSystem.refreshLiveWeather(true);
    this.emitSnapshot();
  }

  public setWeatherPlaying(playing: boolean) {
    this.weatherSystem.setPlaying(playing);
    this.emitSnapshot();
  }

  public setWeatherSpeed(speedMult: number) {
    this.weatherSystem.setSpeedMult(speedMult);
    this.emitSnapshot();
  }

  public setWeatherRealAlt(realAlt: boolean) {
    this.weatherSystem.setRealAltMode(realAlt);
    this.emitSnapshot();
  }

  public setWeatherFilters(filters: {
    low?: boolean;
    mid?: boolean;
    high?: boolean;
    precip?: boolean;
  }) {
    this.weatherSystem.setLayerFilters(filters);
    this.emitSnapshot();
  }

  public selectWeatherStation(stationId: string) {
    this.weatherSystem.selectStation(stationId);
    this.layers.weatherClouds = true;
    this.weatherSystem.setVisible(true);
    const snapW = this.weatherSystem.getSnapshot();
    const st = snapW.stations.find((s) => s.id === stationId);
    if (st) {
      this.animateFlipTo(0);
      this.setObserver(st.lon, st.lat, null, st.name);
      if (this.eyeView) {
        this.eyeZoom = Math.max(this.eyeZoom, 95);
      } else {
        this.focusCameraOnGeo(st.lat, st.lon, this.gTarget ? 320 : 145, true);
      }
      this.activePresetLabel = `${st.name} · ${st.cloudName}`;
    }
    this.emitSnapshot();
  }

  /* ---------- Live World Disasters (USGS Earthquakes, Volcanoes & Ring of Fire) ---------- */
  public refreshDisasters() {
    this.layers.disasters = true;
    this.disasterSystem.setVisible(true);
    void this.disasterSystem.refreshLiveEarthquakes(true);
    this.emitSnapshot();
  }

  public setDisasterFilters(opts: { ringOfFire?: boolean; earthquakes?: boolean; volcanoes?: boolean }) {
    this.layers.disasters = true;
    this.disasterSystem.setVisible(true);
    this.disasterSystem.setFilters(opts);
    this.emitSnapshot();
  }

  public selectDisaster(id: string | null, moveCamera = true) {
    if (id !== null) {
      this.layers.disasters = true;
      this.disasterSystem.setVisible(true);
    }
    const ev = this.disasterSystem.selectEvent(id);
    if (ev && moveCamera) {
      this.animateFlipTo(0);
      this.setObserver(ev.lon, ev.lat, null, ev.title);
      if (this.eyeView) {
        this.eyeZoom = Math.max(this.eyeZoom, 140);
      } else {
        this.focusCameraOnGeo(ev.lat, ev.lon, this.gTarget ? 360 : 280);
      }
      this.activePresetLabel = ev.title;
    }
    this.emitSnapshot();
  }

  public focusRingOfFire() {
    this.layers.disasters = true;
    this.disasterSystem.setVisible(true);
    this.disasterSystem.setFilters({ ringOfFire: true });
    this.animateFlipTo(0);
    if (this.eyeView) {
      this.setObserver(170, 18, null, 'Pacific Ring of Fire');
      this.eyeZoom = Math.max(this.eyeZoom, 720);
      this.pitch = -1.25;
    } else {
      // Focus near center of Pacific Basin (180° / Equatorial-North Pacific) so whole horseshoe/ring frames clearly
      this.focusCameraOnGeo(18, 170, this.gTarget ? 540 : 980);
    }
    this.activePresetLabel = 'Pacific Ring of Fire · Seismic & Volcanic Arc';
    this.emitSnapshot();
  }

  private focusCameraOnGeo(lat: number, lon: number, dist = 460, scenicSky = false) {
    const s = ((90 - lat) / 180) * DISK_RAD;
    const hVal = this.isUnderside(this.flipTargetDeg) || this.mode === 'bathymetry'
      ? this.hAt(lon, lat)
      : Math.max(0, this.hAt(lon, lat));
    const h = hVal * this.uniforms.uHS.value;
    const pLocal = morphPos(s, lon, h, this.gK, this.gY);
    if (this.gTarget) {
      const dir = sphDir(lat, lon);
      if (scenicSky) {
        const upVec = dir.clone().normalize();
        const refAxis = Math.abs(upVec.y) > 0.92 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
        const east = new THREE.Vector3().crossVectors(refAxis, upVec).normalize();
        const north = new THREE.Vector3().crossVectors(upVec, east).normalize();
        const viewDir = north.clone().multiplyScalar(0.82).addScaledVector(east, 0.57).normalize();
        this.goal = {
          pos: pLocal.clone().addScaledVector(viewDir, -118).addScaledVector(upVec, 30),
          tgt: pLocal.clone().addScaledVector(viewDir, 65).addScaledVector(upVec, 24),
          n: 0,
        };
      } else {
        this.goal = {
          pos: dir.clone().multiplyScalar(320 + dist * 0.72),
          tgt: pLocal,
          n: 0,
        };
      }
    } else if (scenicSky) {
      const toCenter = new THREE.Vector3(-pLocal.x, 0, -pLocal.z);
      if (toCenter.lengthSq() < 1e-2) toCenter.set(0, 0, -1);
      else toCenter.normalize();
      const side = new THREE.Vector3(-toCenter.z, 0, toCenter.x);
      const viewDir = toCenter.clone().multiplyScalar(0.82).addScaledVector(side, 0.57).normalize();
      const targetRad = this.flipTargetDeg * RAD_DEG;
      const eul = new THREE.Euler(
        this.flipAxis === 'x' ? targetRad : 0,
        0,
        this.flipAxis === 'z' ? targetRad : 0
      );
      const pWorld = pLocal.clone().applyEuler(eul);
      const vWorld = viewDir.clone().applyEuler(eul);
      const upWorld = new THREE.Vector3(0, 1, 0).applyEuler(eul);
      const horizDist = Math.max(95, Math.min(185, dist));
      this.goal = {
        pos: pWorld.clone().addScaledVector(vWorld, -horizDist).addScaledVector(upWorld, 26),
        tgt: pWorld.clone().addScaledVector(vWorld, horizDist * 0.58).addScaledVector(upWorld, 23),
        n: 0,
      };
    } else {
      const targetRad = this.flipTargetDeg * RAD_DEG;
      const eul = new THREE.Euler(
        this.flipAxis === 'x' ? targetRad : 0,
        0,
        this.flipAxis === 'z' ? targetRad : 0
      );
      const pWorld = pLocal.clone().applyEuler(eul);
      this.goal = {
        pos: pWorld.clone().add(new THREE.Vector3(0, dist * 0.55, dist * 0.75)),
        tgt: pWorld,
        n: 0,
      };
    }
  }

  public setCernActive(active: boolean) {
    this.cernActive = active;
    this.magSystem.setCernActive(active);
    this.emitSnapshot();
  }

  public setCernMode(mode: CernMagneticMode) {
    this.cernMode = mode;
    this.magSystem.setCernMode(mode);
    if (!this.cernActive) {
      this.cernActive = true;
      this.magSystem.setCernActive(true);
    }
    this.emitSnapshot();
  }

  public setCernVortexTwist(enabled: boolean) {
    this.cernVortexTwist = enabled;
    this.magSystem.setCernVortexTwist(enabled);
    this.emitSnapshot();
  }

  public setEclipseCauseMode(mode: EclipseCauseMode) {
    this.eclipseCauseMode = mode;
    if (mode === 'polarVortex') {
      this.layers.polarEclipseBeam = true;
      if (this.gTarget) {
        this.toggleGlobe(false);
      }
    } else if (mode === 'globeUmbra' && !this.gTarget) {
      this.toggleGlobe(true);
    }
    this.emitSnapshot();
  }

  public setLayer<K extends keyof LayerToggles>(key: K, value: LayerToggles[K]) {
    this.layers[key] = value;
    if (key === 'graticule') this.uniforms.uGrat.value = value ? 1 : 0;
    if (key === 'antarcticaPins') {
      if (!value) {
        for (const entry of this.antarcticaPinEntries) {
          this.syncLabelDom(entry.el, false, 0, 0, 'translate(-50%,-130%)', 1, '');
        }
      }
    }
    if (key === 'dayNight') this.uniforms.uDN.value = value ? 1 : 0;
    if (key === 'terminatorLine') this.uniforms.uTermLine.value = value ? 1 : 0;
    if (key === 'faceted') this.uniforms.uFacet.value = value ? 1 : 0;
    if (key === 'wireframe') {
      if (value && !this.wire) this.ensureWireframeMesh();
      if (this.wire) this.wire.visible = Boolean(value);
    }
    if (key === 'seasonalSnow') this.uniforms.uSnow.value = value ? 1 : 0;
    if (key === 'flatOceans') {
      this.prevFlatOceansBeforeYacht = null;
      this.prevFlatOceansBeforeRace = null;
      this.uniforms.uFlatOcean.value = value ? 1 : 0;
      this.refreshLabels();
      this.applyObserver();
      this.rebuildRulerGeometry();
      this.raceSystem.invalidateGeometry();
    }
    if (key === 'altitudeSlice') this.applyObserver();
    if (key === 'weatherClouds') {
      if (value) {
        this.pointWeatherEnabled = true;
        this.scheduleObserverWeather(true);
      }
      this.weatherSystem.setVisible(Boolean(value));
      if (!value && this.mode === 'weather') {
        this.setMode('terrain');
        return;
      }
    }
    if (key === 'flightRoutes') {
      this.flightSystem.setVisible(Boolean(value));
      if (!value && this.flightSystem.getStateSnapshot((lon, lat) => this.hAt(lon, lat)).cockpitView) {
        this.toggleFlightCockpitView(false);
        return;
      }
    }
    if (key === 'flightRadar') {
      this.flightRadarLayer.setEnabled(Boolean(value));
    }
    if (key === 'yachtRoutes') {
      this.yachtSystem.setVisible(Boolean(value));
      this.syncYachtFlatOceans(Boolean(value));
      if (!value && this.yachtSystem.getStateSnapshot().bowView) {
        this.toggleYachtBowView(false);
        return;
      }
    }
    if (key === 'subseaCables') {
      this.cableSystem.setVisible(Boolean(value));
    }
    if (key === 'issOrbit') {
      this.issSystem.setActive(Boolean(value));
      if (!value && this.issSystem.getSnapshot(this.simT).cockpitView) {
        this.toggleIssCockpitView(false);
        return;
      }
    }
    if (key === 'disasters') {
      this.disasterSystem.setVisible(Boolean(value));
    }
    if (key === 'historyMap') {
      this.syncHistoryOverlay();
    }
    if (key === 'historyNames') {
      this.historyNamesOverlay.setVisible(Boolean(value));
    }
    if (key === 'radialTimeZones' || key === 'actualTimeZones') {
      this.timeZonesOverlay.setVisible(this.layers.radialTimeZones, this.layers.actualTimeZones);
    }
    if (key === 'visionDome') {
      this.tfeLastRingKey = '';
    }
    this.emitSnapshot();
  }

  public setExaggeration(v: number) {
    const clamped = THREE.MathUtils.clamp(v, 10, 500);
    if (this.gTarget) this.exGlobe = clamped;
    else this.exDisk = clamped;
    this.applyExaggeration(this.exBlend());
    this.emitSnapshot();
  }

  private exBlend(): number {
    return this.exDisk * (1 - this.gm) + this.exGlobe * this.gm;
  }

  private applyExaggeration(v: number) {
    this.uniforms.uHS.value = v / M_PER_UNIT;
    this.refreshLabels();
    this.applyObserver();
    this.rebuildRulerGeometry();
    this.raceSystem.invalidateGeometry();
    if (this.geoOverlay3D) {
      this.geoOverlay3D.refreshTerrainHeights(
        (lon, lat) => this.hAt(lon, lat),
        this.uniforms.uHS.value
      );
    }
  }

  public setBandStep(v: number) {
    this.uniforms.uBand.value = v;
    this.applyObserver();
    this.emitSnapshot();
  }

  public setAgl(v: number, followCamera = true) {
    if (this.localGroundState.active) {
      this.localEyeAglM = THREE.MathUtils.clamp(Math.max(15, v), 15, 22000);
      this.localGroundState = { ...this.localGroundState, eyeAglM: this.localEyeAglM };
      this.emitSnapshot();
      return;
    }
    const prevNpc = !this.eyeView && followCamera ? this.getNpcWorldPos(new THREE.Vector3()) : null;
    this.obs.agl = THREE.MathUtils.clamp(v, 0, NPC_MAX_AGL_M);
    this.obs.bonus = 0;
    this.applyObserver();
    if (prevNpc) {
      this.syncOrbitDeltaWithNpc(prevNpc);
    }
    this.emitSnapshot();
  }

  public setMeshDetail(detail: number) {
    this.autoMeshLod = false;
    this.buildTerrain(Math.max(512, detail));
    this.applyObserver();
    this.emitSnapshot();
  }

  public setAutoMeshLod(enabled: boolean) {
    this.autoMeshLod = enabled;
    if (enabled) {
      const dist = this.eyeView
        ? this.eyeZoom
        : this.camera.position.distanceTo(this.controls.target);
      this.maybeUpdateAutoMeshLod(dist, true);
    }
    this.emitSnapshot();
  }

  private maybeUpdateAutoMeshLod(curCamDist: number, force = false) {
    if (!this.loaded || !this.merc || !this.autoMeshLod) return;
    const now = performance.now();
    if (!force && now - this.lastAutoLodMs < 1800) return;
    if (!force && Math.abs(this.gm - this.gTarget) > 0.02) return;

    const effDist = this.eyeView ? Math.min(180, this.eyeZoom + 40) : curCamDist;
    let targetN = this.N;

    if (this.isSoftwareGl) {
      targetN = 512;
    } else if ((window.innerWidth || 1280) < 768) {
      const desired = effDist < 550 ? 512 : 384;
      if (force || this.N < 384) {
        targetN = desired;
      } else if (desired !== this.N) {
        const ok = (desired === 512 && effDist < 480) || (desired === 384 && effDist >= 720);
        if (ok) targetN = desired;
      }
    } else {
      const desired = effDist < 550 ? 768 : 512;
      if (force || this.N < 512) {
        targetN = desired;
      } else if (desired !== this.N) {
        const ok = (desired === 768 && effDist < 480) || (desired === 512 && effDist >= 720);
        if (ok) targetN = desired;
      }
    }

    if (targetN !== this.N) {
      this.lastAutoLodMs = now;
      this.buildTerrain(targetN, (window.innerWidth || 1280) < 768);
      this.applyObserver();
      this.emitSnapshot();
    } else if (force) {
      this.lastAutoLodMs = now;
    }
  }

  private isUnderside(deg = this.flipDeg): boolean {
    const norm = ((deg % 360) + 360) % 360;
    return norm > 90 && norm < 270;
  }

  private animateFlipTo(targetDeg: number) {
    const clamped = THREE.MathUtils.clamp(targetDeg, 0, 360);
    if (Math.abs(clamped - this.flipDeg) < 0.01) {
      this.flipDeg = clamped;
      this.flipFromDeg = clamped;
      this.flipTargetDeg = clamped;
      this.flipAnimT = 1;
      return;
    }
    this.flipFromDeg = this.flipDeg;
    this.flipTargetDeg = clamped;
    this.flipAnimT = 0;
  }

  public setDiskFlipDeg(deg: number) {
    if (this.gTarget) return;
    const clamped = THREE.MathUtils.clamp(deg, 0, 360);
    this.flipDeg = clamped;
    this.flipFromDeg = clamped;
    this.flipTargetDeg = clamped;
    this.flipAnimT = 1;
    this.emitSnapshot();
  }

  public flipByDeg(deltaDeg: number) {
    if (this.gTarget) return;
    const next = (((this.flipDeg + deltaDeg) % 360) + 360) % 360;
    this.setDiskFlipDeg(next);
  }

  public setFlipAxis(axis: FlipAxis) {
    if (axis === this.flipAxis) return;
    this.flipAxis = axis;
    this.emitSnapshot();
  }

  public toggleFlip() {
    if (this.gTarget) return;
    this.animateFlipTo(this.isUnderside(this.flipTargetDeg) ? 0 : 180);
    this.emitSnapshot();
  }

  private getNpcWorldPos(out = new THREE.Vector3()): THREE.Vector3 {
    this.disk.updateMatrixWorld();
    return out.copy(this.leuchtturm.group.position).applyMatrix4(this.disk.matrixWorld);
  }

  private getEyeSurfaceBasis(latDeg: number, lonDeg: number, gKVal = this.gK) {
    this.disk.updateMatrixWorld();
    const sObs = ((90 - latDeg) / 180) * DISK_RAD;
    const surfUp = morphNormal(sObs, lonDeg, gKVal)
      .multiplyScalar(this.getSideSign())
      .transformDirection(this.disk.matrixWorld)
      .normalize();
    const refAxis =
      Math.abs(surfUp.y) > 0.92 ? new THREE.Vector3(0, 0, -1) : new THREE.Vector3(0, 1, 0);
    const surfRight = new THREE.Vector3().crossVectors(refAxis, surfUp).normalize();
    const surfNorth = new THREE.Vector3().crossVectors(surfUp, surfRight).normalize();
    return { surfNorth, surfRight, surfUp };
  }

  private getEyeLookDirWorld(yawVal = this.yaw, pitchVal = this.pitch, gKVal = this.gK): THREE.Vector3 {
    const g = this.obsGeo();
    const { surfNorth, surfRight, surfUp } = this.getEyeSurfaceBasis(g.lat, g.lon, gKVal);
    const cosP = Math.cos(pitchVal);
    return new THREE.Vector3()
      .addScaledVector(surfNorth, -Math.cos(yawVal) * cosP)
      .addScaledVector(surfRight, -Math.sin(yawVal) * cosP)
      .addScaledVector(surfUp, Math.sin(pitchVal))
      .normalize();
  }

  private syncEyeYawPitchFromWorldDir(lookWorld: THREE.Vector3, gKVal = this.gK) {
    const g = this.obsGeo();
    const { surfNorth, surfRight, surfUp } = this.getEyeSurfaceBasis(g.lat, g.lon, gKVal);
    const dNorth = lookWorld.dot(surfNorth);
    const dRight = lookWorld.dot(surfRight);
    const dUp = THREE.MathUtils.clamp(lookWorld.dot(surfUp), -1, 1);
    this.pitch = THREE.MathUtils.clamp(Math.asin(dUp), -1.54, 1.54);
    if (dNorth * dNorth + dRight * dRight > 1e-6) {
      this.yaw = Math.atan2(-dRight, -dNorth);
    }
  }

  private getGeoCompassBasis(latDeg: number, lonDeg: number, gKVal = this.gK) {
    this.disk.updateMatrixWorld();
    const sObs = ((90 - latDeg) / 180) * DISK_RAD;
    const surfUp = morphNormal(sObs, lonDeg, gKVal)
      .transformDirection(this.disk.matrixWorld)
      .normalize();
    const lonRad = lonDeg * RAD_DEG;
    const geoEast = new THREE.Vector3(Math.cos(lonRad), 0, -Math.sin(lonRad)).transformDirection(
      this.disk.matrixWorld
    );
    geoEast.addScaledVector(surfUp, -geoEast.dot(surfUp));
    if (geoEast.lengthSq() < 1e-6) geoEast.set(1, 0, 0);
    else geoEast.normalize();
    const geoNorth = new THREE.Vector3().crossVectors(surfUp, geoEast).normalize();
    return { geoNorth, geoEast, surfUp };
  }

  private getTrueCompassBasis(latDeg: number, lonDeg: number, gKVal = this.gK) {
    this.disk.updateMatrixWorld();
    const sObs = ((90 - latDeg) / 180) * DISK_RAD;
    const surfUp = morphNormal(sObs, lonDeg, gKVal)
      .multiplyScalar(this.getSideSign())
      .transformDirection(this.disk.matrixWorld)
      .normalize();
    const lonRad = lonDeg * RAD_DEG;
    const th = gKVal * sObs;
    const geoNorth = new THREE.Vector3(
      -Math.cos(th) * Math.sin(lonRad),
      Math.sin(th),
      -Math.cos(th) * Math.cos(lonRad)
    ).transformDirection(this.disk.matrixWorld);
    geoNorth.addScaledVector(surfUp, -geoNorth.dot(surfUp));
    if (geoNorth.lengthSq() < 1e-6) geoNorth.set(0, 0, -1);
    else geoNorth.normalize();
    const geoEast = new THREE.Vector3(Math.cos(lonRad), 0, -Math.sin(lonRad)).transformDirection(
      this.disk.matrixWorld
    );
    geoEast.addScaledVector(surfUp, -geoEast.dot(surfUp));
    geoEast.addScaledVector(geoNorth, -geoEast.dot(geoNorth));
    if (geoEast.lengthSq() < 1e-6) geoEast.crossVectors(geoNorth, surfUp);
    geoEast.normalize();
    return { geoNorth, geoEast, surfUp };
  }

  private cardinalFromDeg(deg: number): string {
    const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
    const idx = Math.round((((deg % 360) + 360) % 360) / 45) % 8;
    return dirs[idx];
  }

  private computeOrientationTelemetry() {
    let focusLat = 0;
    let focusLon = 0;
    let headingDeg = 0;
    let pitchDeg = 0;
    let rollDeg = this.camRollDeg;
    let altM = 0;

    if (this.localGroundState.active && this.localStage.getPack()) {
      const g = this.obsGeo();
      focusLat = g.lat;
      focusLon = g.lon;
      headingDeg = (((-this.yaw / RAD_DEG) % 360) + 360) % 360;
      pitchDeg = THREE.MathUtils.clamp(this.pitch / RAD_DEG, -90, 90);
      rollDeg = this.camRollDeg;
      const groundM = this.localStage.sampleGroundMetersAtXZ(this.localPosX, this.localPosZ);
      altM = Math.round(groundM + this.localEyeAglM);
    } else if (this.eyeView) {
      const g = this.obsGeo();
      focusLat = g.lat;
      focusLon = g.lon;
      const { geoNorth, geoEast, surfUp } = this.getTrueCompassBasis(focusLat, focusLon, this.gK);
      const lookDir = this.getEyeLookDirWorld();
      const dN = lookDir.dot(geoNorth);
      const dE = lookDir.dot(geoEast);
      const dU = THREE.MathUtils.clamp(lookDir.dot(surfUp), -1, 1);
      if (Math.hypot(dN, dE) > 0.12) {
        headingDeg = ((Math.atan2(dE, dN) / RAD_DEG) + 360) % 360;
      } else {
        const camUp = new THREE.Vector3(0, 1, 0).applyQuaternion(this.camera.quaternion).normalize();
        if (dU > 0) camUp.negate();
        const uN = camUp.dot(geoNorth);
        const uE = camUp.dot(geoEast);
        headingDeg =
          Math.hypot(uN, uE) > 1e-4
            ? ((Math.atan2(uE, uN) / RAD_DEG) + 360) % 360
            : (((-this.yaw / RAD_DEG) % 360) + 360) % 360;
      }
      pitchDeg = Math.asin(dU) / RAD_DEG;
      rollDeg = this.camRollDeg;
      altM = Math.round(
        this.obs.ground + this.obs.agl + this.obs.bonus + Math.max(0, this.eyeZoom - 18) * 1200
      );
    } else {
      const raceSnap = this.raceSystem.getSnapshot();
      this.disk.updateMatrixWorld();
      if (raceSnap.active) {
        const pGeo = this.raceSystem.getPlayerLatLon();
        focusLat = pGeo.lat;
        focusLon = pGeo.lon;
      } else {
        const lc = this.disk.worldToLocal(this._v3c.copy(this.controls.target));
        if (this.gm > 0.5) {
          const gvX = lc.x;
          const gvY = lc.y - this.gY;
          const gvZ = lc.z;
          const gvLen = Math.hypot(gvX, gvY, gvZ);
          if (gvLen > 1e-2) {
            focusLat = Math.asin(THREE.MathUtils.clamp(gvY / gvLen, -1, 1)) / RAD_DEG;
            focusLon = Math.atan2(gvX, gvZ) / RAD_DEG;
          } else {
            const camLc = this.disk.worldToLocal(this._v3d.copy(this.camera.position));
            const cvY = camLc.y - this.gY;
            const cvLen = Math.hypot(camLc.x, cvY, camLc.z) || 1;
            focusLat = Math.asin(THREE.MathUtils.clamp(cvY / cvLen, -1, 1)) / RAD_DEG;
            focusLon = Math.atan2(camLc.x, camLc.z) / RAD_DEG;
          }
        } else {
          const lr = Math.hypot(lc.x, lc.z);
          const rr = Math.min(1, lr / DISK_RAD);
          focusLat = 90 - 180 * rr;
          focusLon = lr < 4 ? 0 : Math.atan2(lc.x, lc.z) / RAD_DEG;
        }
      }

      const { geoNorth, geoEast, surfUp } = this.getTrueCompassBasis(focusLat, focusLon, this.gK);
      const lookDir = this.captureCurrentLookDirWorld();
      const dN = lookDir.dot(geoNorth);
      const dE = lookDir.dot(geoEast);
      const dU = THREE.MathUtils.clamp(lookDir.dot(surfUp), -1, 1);

      if (Math.hypot(dN, dE) > 0.12) {
        headingDeg = ((Math.atan2(dE, dN) / RAD_DEG) + 360) % 360;
      } else {
        const camUp = new THREE.Vector3(0, 1, 0).applyQuaternion(this.camera.quaternion).normalize();
        if (dU > 0) camUp.negate();
        const uN = camUp.dot(geoNorth);
        const uE = camUp.dot(geoEast);
        headingDeg =
          Math.hypot(uN, uE) > 1e-4
            ? ((Math.atan2(uE, uN) / RAD_DEG) + 360) % 360
            : this.getCamRotDeg();
      }
      pitchDeg = Math.asin(dU) / RAD_DEG;

      if (Math.abs(dU) < 0.96) {
        const horizRight = new THREE.Vector3().crossVectors(lookDir, surfUp);
        if (horizRight.lengthSq() > 1e-6) {
          horizRight.normalize();
          const horizUp = new THREE.Vector3().crossVectors(horizRight, lookDir).normalize();
          const camUp = new THREE.Vector3(0, 1, 0).applyQuaternion(this.camera.quaternion).normalize();
          rollDeg = Math.atan2(camUp.dot(horizRight), camUp.dot(horizUp)) / RAD_DEG;
        }
      }

      if (this.gm > 0.5) {
        const globeCenter = new THREE.Vector3(0, this.gY, 0).applyMatrix4(this.disk.matrixWorld);
        const rGlobe = DISK_RAD / Math.PI;
        altM = Math.round((this.camera.position.distanceTo(globeCenter) - rGlobe) * M_PER_UNIT);
      } else {
        const camLocalY = this.disk.worldToLocal(this._v3d.copy(this.camera.position)).y;
        altM = Math.round(Math.abs(camLocalY) * M_PER_UNIT);
      }
    }

    const normalizedHeading = ((headingDeg % 360) + 360) % 360;
    return {
      compassDeg: -normalizedHeading,
      compassHeadingDeg: Math.round(normalizedHeading) % 360,
      compassCardinal: this.cardinalFromDeg(normalizedHeading),
      compassFocusLat: focusLat,
      compassFocusLon: focusLon,
      gyroPitchDeg: Math.round(THREE.MathUtils.clamp(pitchDeg, -90, 90) * 10) / 10,
      gyroRollDeg: Math.round(THREE.MathUtils.clamp(rollDeg, -180, 180) * 10) / 10,
      gyroCamAltM: altM,
    };
  }

  private captureCurrentLookDirWorld(): THREE.Vector3 {
    if (this.localGroundState.active) {
      const g = this.obsGeo();
      const { geoNorth, geoEast, surfUp } = this.getGeoCompassBasis(g.lat, g.lon, this.gK);
      const bearingRad = -this.yaw;
      const cosP = Math.cos(this.pitch);
      return new THREE.Vector3()
        .addScaledVector(geoNorth, Math.cos(bearingRad) * cosP)
        .addScaledVector(geoEast, Math.sin(bearingRad) * cosP)
        .addScaledVector(surfUp, Math.sin(this.pitch))
        .normalize();
    }
    if (this.eyeView) {
      return this.getEyeLookDirWorld();
    }
    const dir = new THREE.Vector3();
    this.camera.getWorldDirection(dir);
    if (dir.lengthSq() < 1e-8) return new THREE.Vector3(0, -0.35, -0.94).normalize();
    return dir.normalize();
  }

  private syncOrbitAroundNpc(lookDir: THREE.Vector3, orbitDist = 260) {
    const npcWorld = this.getNpcWorldPos();
    this.controls.target.copy(npcWorld);
    const back = lookDir.clone().normalize().multiplyScalar(-1);
    if (!this.gTarget && back.y < 0.04) {
      const horiz = new THREE.Vector3(back.x, 0, back.z);
      if (horiz.lengthSq() < 1e-6) horiz.set(0, 0, 1);
      horiz.normalize();
      back.copy(horiz).multiplyScalar(Math.sqrt(1 - 0.06 * 0.06));
      back.y = 0.06;
    }
    this.camera.position.copy(npcWorld).addScaledVector(back, orbitDist);
  }

  public toggleGlobe(on?: boolean) {
    const prevLook = this.captureCurrentLookDirWorld();
    const g = this.obsGeo();
    const { geoNorth, geoEast, surfUp } = this.getGeoCompassBasis(g.lat, g.lon, this.gK);
    const dN = prevLook.dot(geoNorth);
    const dE = prevLook.dot(geoEast);
    const dU = THREE.MathUtils.clamp(prevLook.dot(surfUp), -1, 1);
    const bearingRad = dN * dN + dE * dE > 1e-6 ? Math.atan2(dE, dN) : -this.yaw;
    const savedPitch = Math.asin(dU);
    const wasLocal = this.localGroundState.active;
    const prevDist = this.camera.position.distanceTo(this.controls.target);

    if (wasLocal) this.exitLocalGroundExplorer(true);

    const next = on !== undefined ? on : !this.gTarget;
    this.gTarget = next ? 1 : 0;
    const inCockpit = this.flightSystem.getStateSnapshot((lon, lat) => this.hAt(lon, lat)).cockpitView;
    const inBow = this.yachtSystem.getStateSnapshot().bowView;
    const inIss = this.issSystem.getSnapshot(this.simT).cockpitView;

    if (next) {
      if (!this.inDisc(this.obs.u, this.obs.v)) {
        const dx = this.obs.u - 0.5;
        const dy = this.obs.v - 0.5;
        const mag = Math.hypot(dx, dy) || 1;
        this.obs.u = 0.5 + (dx / mag) * 0.49;
        this.obs.v = 0.5 + (dy / mag) * 0.49;
        this.selectedKobayashiLandId = null;
      }
      this.animateFlipTo(0);
      this.analemmaForegroundLock = false;
      this.analemmaEarthSpinAuto = false;
      this.analemmaEarthSpinDeg = 0;
      this.disk.rotation.y = 0;
      this.celestialPivot.rotation.y = 0;
    }
    this.stopRide();

    if (!inCockpit && !inBow && !inIss) {
      if (this.eyeView) {
        this.eyeMorphBearingRad = bearingRad;
        this.pitch = THREE.MathUtils.clamp(savedPitch, -1.54, 1.54);
        this.goal = null;
      } else {
        const targetGK = next ? Math.PI / DISK_RAD : 0;
        const targetGY = next ? DISK_RAD / Math.PI : 0;
        const targetHS = (next ? this.exGlobe : this.exDisk) / M_PER_UNIT;
        const sObs = ((90 - g.lat) / 180) * DISK_RAD;
        const groundH = (this.obs.ground + this.obs.bonus) * targetHS;
        const npcH = groundH + this.npcSceneOffset(this.obs.agl, targetHS);
        const tgtLocal = morphPos(sObs, g.lon, npcH, targetGK, targetGY);
        this.disk.updateMatrixWorld();
        const tgtWorld = tgtLocal.clone().applyMatrix4(this.disk.matrixWorld);
        const targetBasis = this.getGeoCompassBasis(g.lat, g.lon, targetGK);
        const effPitch = next
          ? savedPitch
          : THREE.MathUtils.clamp(savedPitch, -1.48, -0.05);
        const cosP = Math.cos(effPitch);
        const targetLook = new THREE.Vector3()
          .addScaledVector(targetBasis.geoNorth, Math.cos(bearingRad) * cosP)
          .addScaledVector(targetBasis.geoEast, Math.sin(bearingRad) * cosP)
          .addScaledVector(targetBasis.surfUp, Math.sin(effPitch))
          .normalize();
        const orbitDist = wasLocal ? 320 : THREE.MathUtils.clamp(prevDist, 60, 2800);
        const posWorld = tgtWorld.clone().addScaledVector(targetLook, -orbitDist);
        this.goal = { pos: posWorld, tgt: tgtWorld, n: 0 };
      }
    }
    this.emitSnapshot();
  }

  public setCameraPresetView(v: 'top' | 'tilt' | 'edge') {
    if (this.localGroundState.active) {
      if (v === 'top') {
        this.localPosX = 0;
        this.localPosZ = 0;
        this.localEyeAglM = 16000;
        this.yaw = 0;
        this.pitch = -1.42;
      } else if (v === 'tilt') {
        this.localPosX = 0;
        this.localPosZ = 48;
        this.localEyeAglM = 3200;
        this.yaw = 0;
        this.pitch = -0.58;
      } else {
        this.localPosX = 0;
        this.localPosZ = 28;
        this.localEyeAglM = 140;
        this.yaw = 0;
        this.pitch = -0.14;
      }
      this.localGroundState = { ...this.localGroundState, eyeAglM: this.localEyeAglM };
      this.emitSnapshot();
      return;
    }
    if (this.eyeView) {
      this.eyeMorphBearingRad = null;
      this.goal = null;
      this.stopRide();
      if (v === 'top') {
        this.pitch = -1.48;
        this.eyeZoom = Math.max(this.eyeZoom, this.gTarget ? 340 : 380);
      } else if (v === 'tilt') {
        this.pitch = -0.68;
        this.eyeZoom = this.eyeZoom < 36 ? 150 : this.eyeZoom;
      } else {
        this.pitch = -0.08;
        this.eyeZoom = this.eyeZoom > 240 ? 95 : Math.max(24, this.eyeZoom);
      }
      this.emitSnapshot();
      return;
    }

    const lookDir = this.captureCurrentLookDirWorld();
    const g = this.obsGeo();
    const { surfUp } = this.getEyeSurfaceBasis(g.lat, g.lon, this.gK);
    const prevOrbitDist = this.camera.position.distanceTo(this.controls.target);

    if (this.flightSystem.getStateSnapshot((lon, lat) => this.hAt(lon, lat)).cockpitView) {
      this.toggleFlightCockpitView(false);
    }
    if (this.yachtSystem.getStateSnapshot().bowView) {
      this.toggleYachtBowView(false);
    }
    if (this.issSystem.getSnapshot(this.simT).cockpitView) {
      this.toggleIssCockpitView(false);
    }
    this.stopRide();
    this.applyObserver();

    const tgtWorld = this.getNpcWorldPos();
    const horiz = lookDir.clone().addScaledVector(surfUp, -lookDir.dot(surfUp));
    if (horiz.lengthSq() < 1e-6) {
      // Fallback to previous horizontal camera-to-target vector when currently looking straight down
      horiz.copy(tgtWorld).sub(this.camera.position);
      horiz.addScaledVector(surfUp, -horiz.dot(surfUp));
    }
    if (horiz.lengthSq() < 1e-6) {
      horiz.set(0, 0, -1).addScaledVector(surfUp, surfUp.z);
    }
    horiz.normalize();

    const elevDeg = v === 'top' ? 86 : v === 'tilt' ? 40 : 4;
    const elevRad = elevDeg * RAD_DEG;
    const dist = THREE.MathUtils.clamp(prevOrbitDist, 80, 4000);
    const camOffset = new THREE.Vector3()
      .addScaledVector(horiz, -Math.cos(elevRad) * dist)
      .addScaledVector(surfUp, Math.sin(elevRad) * dist);
    this.goal = { pos: tgtWorld.clone().add(camOffset), tgt: tgtWorld, n: 0 };
  }

  public setCameraHeadingDeg(deg: number) {
    const targetDeg = ((deg % 360) + 360) % 360;
    this.goal = null;
    if (this.ride) this.stopRide();

    if (this.localGroundState.active) {
      this.yaw = -targetDeg * RAD_DEG;
      this.emitSnapshot();
      return;
    }

    const telem = this.computeOrientationTelemetry();
    const { geoNorth, geoEast, surfUp } = this.getTrueCompassBasis(
      telem.compassFocusLat,
      telem.compassFocusLon,
      this.gK
    );
    const hRad = targetDeg * RAD_DEG;
    const pRad = THREE.MathUtils.clamp(telem.gyroPitchDeg, -88, 84) * RAD_DEG;
    const cosP = Math.cos(pRad);
    const desiredLook = new THREE.Vector3()
      .addScaledVector(geoNorth, Math.cos(hRad) * cosP)
      .addScaledVector(geoEast, Math.sin(hRad) * cosP)
      .addScaledVector(surfUp, Math.sin(pRad))
      .normalize();

    if (this.eyeView) {
      this.eyeMorphBearingRad = null;
      this.syncEyeYawPitchFromWorldDir(desiredLook, this.gK);
      this.emitSnapshot();
      return;
    }

    const dist = THREE.MathUtils.clamp(
      this.camera.position.distanceTo(this.controls.target),
      16,
      18000
    );
    if (telem.gyroPitchDeg > -4) {
      this.controls.target.copy(this.camera.position).addScaledVector(desiredLook, dist);
    } else {
      this.camera.position.copy(this.controls.target).addScaledVector(desiredLook, -dist);
    }
    this.controls.update();
    this.emitSnapshot();
  }

  public setCameraTiltDeg(pitchDeg: number) {
    const clampedPitch = THREE.MathUtils.clamp(pitchDeg, -89.5, 88.5);
    this.goal = null;
    if (this.ride) this.stopRide();

    if (this.localGroundState.active) {
      this.pitch = THREE.MathUtils.clamp(clampedPitch * RAD_DEG, -1.46, 1.54);
      this.emitSnapshot();
      return;
    }
    if (this.eyeView) {
      this.eyeMorphBearingRad = null;
      this.pitch = THREE.MathUtils.clamp(clampedPitch * RAD_DEG, -1.54, 1.545);
      this.emitSnapshot();
      return;
    }

    const telem = this.computeOrientationTelemetry();
    const { geoNorth, geoEast, surfUp } = this.getTrueCompassBasis(
      telem.compassFocusLat,
      telem.compassFocusLon,
      this.gK
    );
    const hRad = telem.compassHeadingDeg * RAD_DEG;
    const pRad = clampedPitch * RAD_DEG;
    const cosP = Math.cos(pRad);
    const desiredLook = new THREE.Vector3()
      .addScaledVector(geoNorth, Math.cos(hRad) * cosP)
      .addScaledVector(geoEast, Math.sin(hRad) * cosP)
      .addScaledVector(surfUp, Math.sin(pRad))
      .normalize();

    const dist = THREE.MathUtils.clamp(
      this.camera.position.distanceTo(this.controls.target),
      20,
      18000
    );

    if (clampedPitch > -4) {
      this.analemmaTiltUnlocked = true;
      if (this.gm <= 0.5 && !this.isUnderside(this.flipDeg)) {
        const minCamY = Math.max(2.0, this.effectiveH(this.obs.ground) * this.uniforms.uHS.value + 1.8);
        if (this.camera.position.y < minCamY) {
          this.camera.position.y = minCamY;
        }
      }
      this.controls.target.copy(this.camera.position).addScaledVector(desiredLook, dist);
    } else {
      if (this.gm <= 0.5) {
        this.analemmaTiltUnlocked = false;
        if (this.controls.target.y > 40) this.controls.target.y = 2;
      } else if (this.gm > 0.5) {
        const tgtLen = this.controls.target.distanceTo(new THREE.Vector3(0, this.gY, 0));
        const rGlobe = DISK_RAD / Math.PI;
        if (tgtLen > rGlobe + 45) {
          this.controls.target.copy(this.getNpcWorldPos());
        }
      }
      this.camera.position.copy(this.controls.target).addScaledVector(desiredLook, -dist);
    }
    this.controls.update();
    this.emitSnapshot();
  }

  public stepCameraTiltDeg(deltaDeg: number) {
    const telem = this.computeOrientationTelemetry();
    this.setCameraTiltDeg(telem.gyroPitchDeg + deltaDeg);
  }

  public setCameraRollDeg(rollDeg: number) {
    this.camRollDeg = THREE.MathUtils.clamp(rollDeg, -180, 180);
    this.emitSnapshot();
  }

  public jumpToVitDPeak(mode: 'localNoon' | 'summerNoon' = 'localNoon') {
    if (this.localGroundState.active) this.exitLocalGroundExplorer(true);
    this.stopRide();
    this.animateFlipTo(0);
    this.layers.sunMoon = true;
    const g = this.obsGeo();
    this.simT = findLocalSolarNoonMs(g.lat, g.lon, this.simT, mode === 'summerNoon');
    this.anaMode = false;
    this.moonAnaMode = false;
    this.speed = 1;
    this.speedMag = 1;
    this.speedValue = '1';
    this.lastAnaKey = '';
    this.obs.agl = 0;
    this.applyObserver();

    if (this.eyeView) {
      this.eyeZoom = Math.max(26, Math.min(68, this.eyeZoom));
      this.pitch = -0.35;
    } else {
      const targetPos = this.leuchtturm.group.position.clone();
      const outR = new THREE.Vector3(targetPos.x, 0, targetPos.z);
      if (outR.lengthSq() < 1) outR.set(0, 0, 1);
      outR.normalize();
      const sideR = new THREE.Vector3(-outR.z, 0, outR.x);
      this.goal = {
        pos: targetPos
          .clone()
          .addScaledVector(outR, 42)
          .addScaledVector(sideR, 26)
          .add(new THREE.Vector3(0, 36, 0)),
        tgt: targetPos.clone().add(new THREE.Vector3(0, 2, 0)),
        n: 0,
      };
    }
    this.activePresetLabel =
      mode === 'summerNoon'
        ? 'Peak Summer Solar Noon · Vitamin D Shadow'
        : 'Local Solar Noon · Vitamin D Shadow';
    this.emitSnapshot();
  }

  public moveAnalemmaToLon(targetLonDeg: number, targetKind?: 'sun' | 'moon') {
    const kind = targetKind ?? (!this.layers.sunTrack && this.layers.moonTrack ? 'moon' : 'sun');
    const rateDegPerHr = kind === 'moon' ? OMEGA_MOON_REL_DEG_PER_DAY / 24 : 360.98564736629 / 24;
    for (let iter = 0; iter < 2; iter++) {
      const q = astro(this.simT);
      const curLon = kind === 'moon' ? q.mLon : q.sLon;
      const dLon = normLon(targetLonDeg - curLon);
      this.simT -= (dLon / rateDegPerHr) * 36e5;
    }
    this.lastAnaKey = '';
    this.lastMoonAnaPhaseMs = -1;
    this.emitSnapshot();
  }

  public stepAnalemmaLon(deltaDeg: number, targetKind?: 'sun' | 'moon') {
    const kind = targetKind ?? (!this.layers.sunTrack && this.layers.moonTrack ? 'moon' : 'sun');
    const q = astro(this.simT);
    const curLon = kind === 'moon' ? q.mLon : q.sLon;
    this.moveAnalemmaToLon(normLon(curLon + deltaDeg), kind);
  }

  public setAnalemmaForegroundLock(enabled: boolean) {
    this.analemmaForegroundLock = enabled;
    if (enabled) {
      this.animateFlipTo(0);
      this.analemmaTiltUnlocked = true;
      this.controls.enabled = true;
    } else {
      this.analemmaEarthSpinAuto = false;
      this.analemmaEarthSpinDeg = 0;
      this.disk.rotation.y = 0;
      this.celestialPivot.rotation.y = 0;
    }
    this.emitSnapshot();
  }

  public setAnalemmaEarthSpinDeg(deg: number) {
    this.animateFlipTo(0);
    this.analemmaTiltUnlocked = true;
    this.analemmaForegroundLock = true;
    this.analemmaEarthSpinDeg = ((deg % 360) + 360) % 360;
    this.emitSnapshot();
  }

  public setAnalemmaEarthSpinAuto(enabled: boolean) {
    if (enabled) {
      this.animateFlipTo(0);
      this.analemmaTiltUnlocked = true;
      this.analemmaForegroundLock = true;
    }
    this.analemmaEarthSpinAuto = enabled;
    this.emitSnapshot();
  }

  public activateAnalemmaCleanPreset(opts?: {
    target?: 'sun' | 'moon' | 'both';
    viewPreset?:
      | 'top'
      | 'oblique'
      | 'groundUp'
      | 'horizon'
      | 'fromEurope'
      | 'foregroundSpin'
      | 'globeShowcase';
    heightKey?: 'ground' | '1km' | '10km' | '50km' | '400km' | 'space';
    clearDistractions?: boolean;
  }) {
    if (this.localGroundState.active) this.exitLocalGroundExplorer(true);
    if (this.flightSystem.getStateSnapshot((lon, lat) => this.hAt(lon, lat)).cockpitView) {
      this.toggleFlightCockpitView(false);
    }
    if (this.yachtSystem.getStateSnapshot().bowView) {
      this.toggleYachtBowView(false);
    }
    if (this.issSystem.getSnapshot(this.simT).cockpitView) {
      this.toggleIssCockpitView(false);
    }
    if (this.eyeView) this.toggleEyeView(false, true);
    this.stopRide();
    this.animateFlipTo(0);
    const vp = opts?.viewPreset;
    if (vp === 'globeShowcase') {
      if (!this.gTarget) this.toggleGlobe(true);
    } else if (vp !== 'foregroundSpin' && this.gTarget) {
      this.toggleGlobe(false);
    }

    if (opts?.clearDistractions !== false) {
      this.setMagnetismEnabled(false);
      this.layers.magDots = false;
      this.layers.magLines = false;
      this.layers.magRings = false;
      this.layers.aurora = false;
      this.layers.weatherClouds = false;
      this.layers.flightRoutes = false;
      this.layers.yachtRoutes = false;
      this.layers.issOrbit = false;
      this.layers.subseaCables = false;
      this.layers.disasters = false;
      this.weatherSystem.setVisible(false);
      this.flightSystem.setVisible(false);
      this.yachtSystem.setVisible(false);
      this.issSystem.setActive(false);
      this.cableSystem.setVisible(false);
      this.disasterSystem.setVisible(false);
      this.auroraSystem.setVisible(false);
      if (this.cernActive) this.setCernActive(false);
      this.setMode('terrain');
    }

    if (opts?.target === 'moon') {
      this.layers.sunTrack = false;
      this.layers.moonTrack = true;
      this.moonAnaMode = true;
      this.anaMode = false;
      this.speed = 0;
      this.speedValue = 'moonAna';
    } else if (opts?.target === 'both') {
      this.layers.sunTrack = true;
      this.layers.moonTrack = true;
    } else if (opts?.target === 'sun') {
      this.layers.sunTrack = true;
      this.layers.moonTrack = false;
    } else if (!this.layers.sunTrack && !this.layers.moonTrack) {
      this.layers.sunTrack = true;
    }

    this.layers.sunMoon = true;
    this.layers.tropicLabels = true;
    this.analemmaTiltUnlocked = true;
    this.controls.enabled = true;

    const useMoonBody =
      opts?.target === 'moon' || (!this.layers.sunTrack && this.layers.moonTrack);
    const bodyKind: 'sun' | 'moon' = useMoonBody ? 'moon' : 'sun';
    const bodyHeight = useMoonBody ? HMOON : HSUN;
    const labelPrefix =
      opts?.target === 'both'
        ? 'Sun & Moon Analemma'
        : useMoonBody
          ? 'Moon Analemma (24h50m)'
          : 'Sun Analemma';

    const hk = opts?.heightKey;

    if (vp === 'globeShowcase') {
      this.layers.sunTrack = true;
      this.layers.moonTrack = false;
      this.layers.dayNight = true;
      this.uniforms.uDN.value = 1;
      this.anaMode = true;
      this.moonAnaMode = false;
      this.speed = 0;
      this.speedValue = 'ana';
      this.analemmaForegroundLock = true;
      this.analemmaEarthSpinAuto = true;
      this.lastAnaKey = '';
      const aNow = astro(this.simT);
      const rGlobe = DISK_RAD / Math.PI;
      const bodyDir = sphDir(0, aNow.sLon, new THREE.Vector3());
      const camPos = new THREE.Vector3(bodyDir.x * 920, rGlobe + 245, bodyDir.z * 920);
      this.lastLockCamAzDeg = Math.atan2(camPos.x, camPos.z) / RAD_DEG;
      this.goal = {
        pos: camPos,
        tgt: new THREE.Vector3(0, rGlobe + 16, 0),
        n: 0,
      };
      this.activePresetLabel = 'Globe Analemma Showcase · Sun Locked · Earth Rotating';
      this.emitSnapshot();
      return;
    }

    if (vp === 'fromEurope') {
      this.analemmaForegroundLock = false;
      this.analemmaEarthSpinAuto = false;
      this.analemmaEarthSpinDeg = 0;
      this.disk.rotation.y = 0;
      this.celestialPivot.rotation.y = 0;
      this.moveAnalemmaToLon(14, bodyKind);
      const camPos = gpos(12, 50, 26, new THREE.Vector3());
      const tgtPos = gpos(14, 6, bodyHeight * 0.72, new THREE.Vector3());
      this.goal = { pos: camPos, tgt: tgtPos, n: 0 };
      this.activePresetLabel = `${labelPrefix} · From Europe ↑`;
      this.emitSnapshot();
      return;
    }

    const a = astro(this.simT);
    const bodyLat = useMoonBody ? a.mLat : a.sLat;
    const bodyLon = useMoonBody ? a.mLon : a.sLon;
    const bodyPt = new THREE.Vector3();
    gpos(bodyLon, bodyLat, bodyHeight, bodyPt);
    const bodyRad = Math.max(120, Math.hypot(bodyPt.x, bodyPt.z));
    const bodyOut = new THREE.Vector3(bodyPt.x, 0, bodyPt.z);
    if (bodyOut.lengthSq() < 1) bodyOut.set(0, 0, 1);
    bodyOut.normalize();

    if (vp === 'foregroundSpin') {
      this.analemmaForegroundLock = true;
      this.analemmaEarthSpinAuto = true;
      if (this.gTarget) {
        const rGlobe = DISK_RAD / Math.PI;
        const bodyDir = sphDir(0, bodyLon, new THREE.Vector3());
        const camPos = new THREE.Vector3(bodyDir.x * 920, rGlobe + 245, bodyDir.z * 920);
        this.lastLockCamAzDeg = Math.atan2(camPos.x, camPos.z) / RAD_DEG;
        this.goal = { pos: camPos, tgt: new THREE.Vector3(0, rGlobe + 16, 0), n: 0 };
        this.activePresetLabel = `${labelPrefix} · Globe Rotating Beneath ⟳`;
      } else {
        const camAzRad = Math.atan2(bodyPt.x, bodyPt.z);
        this.lastLockCamAzDeg = camAzRad / RAD_DEG;
        this.goal = {
          pos: bodyOut.clone().multiplyScalar(1260).add(new THREE.Vector3(0, 540, 0)),
          tgt: bodyOut.clone().multiplyScalar(180).add(new THREE.Vector3(0, bodyHeight * 0.48, 0)),
          n: 0,
        };
        this.activePresetLabel = `${labelPrefix} · Earth Spins Beneath ⟳`;
      }
      this.emitSnapshot();
      return;
    }

    if (vp === 'top') {
      this.goal = {
        pos: new THREE.Vector3(0, 1980, 95),
        tgt: new THREE.Vector3(0, 15, 0),
        n: 0,
      };
      this.activePresetLabel = `${labelPrefix} · Top-Down View`;
    } else if (vp === 'oblique') {
      this.goal = {
        pos: bodyOut.clone().multiplyScalar(1180).add(new THREE.Vector3(0, 920, 0)),
        tgt: new THREE.Vector3(0, bodyHeight * 0.45, 0),
        n: 0,
      };
      this.activePresetLabel = `${labelPrefix} · 45° Tilt View`;
    } else if (vp === 'groundUp') {
      const camAnchor = bodyOut.clone().multiplyScalar(bodyRad * 1.18);
      camAnchor.y = 14;
      const skyTgt = bodyPt.clone();
      skyTgt.y = bodyHeight * 0.78;
      this.goal = { pos: camAnchor, tgt: skyTgt, n: 0 };
      this.activePresetLabel = `${labelPrefix} · Ground Look Up ↑`;
    } else if (vp === 'horizon') {
      this.goal = {
        pos: bodyOut.clone().multiplyScalar(1780).add(new THREE.Vector3(0, 70, 0)),
        tgt: new THREE.Vector3(0, bodyHeight * 0.52, 0),
        n: 0,
      };
      this.activePresetLabel = `${labelPrefix} · Horizon Edge`;
    } else if (hk) {
      const heightMap: Record<NonNullable<typeof hk>, { camY: number; tgtY: number; distR: number; lbl: string }> = {
        ground: { camY: 8, tgtY: bodyHeight * 0.72, distR: bodyRad * 0.88, lbl: '0 m Ground Look Up' },
        '1km': { camY: 32, tgtY: bodyHeight * 0.62, distR: bodyRad * 0.98, lbl: '1 km Sky Altitude' },
        '10km': { camY: 140, tgtY: bodyHeight * 0.5, distR: bodyRad * 1.18, lbl: '10 km Cruise Height' },
        '50km': { camY: 360, tgtY: bodyHeight * 0.4, distR: 980, lbl: '50 km Stratosphere' },
        '400km': { camY: 780, tgtY: bodyHeight * 0.25, distR: 1350, lbl: '400 km ISS Altitude' },
        space: { camY: 1650, tgtY: 10, distR: 1650, lbl: 'Space Overview' },
      };
      const cfg = heightMap[hk];
      this.goal = {
        pos: bodyOut.clone().multiplyScalar(cfg.distR).add(new THREE.Vector3(0, cfg.camY, 0)),
        tgt: new THREE.Vector3(bodyPt.x * 0.35, cfg.tgtY, bodyPt.z * 0.35),
        n: 0,
      };
      this.activePresetLabel = `${labelPrefix} · ${cfg.lbl}`;
    } else {
      this.goal = {
        pos: bodyOut.clone().multiplyScalar(1200).add(new THREE.Vector3(0, 980, 0)),
        tgt: new THREE.Vector3(0, bodyHeight * 0.42, 0),
        n: 0,
      };
      this.activePresetLabel = `${labelPrefix} · Clean Terrain & Speed`;
    }
    this.emitSnapshot();
  }

  public viewConstellationHemisphere(hemi: 'north' | 'south') {
    if (this.localGroundState.active) this.exitLocalGroundExplorer(true);
    if (this.flightSystem.getStateSnapshot((lon, lat) => this.hAt(lon, lat)).cockpitView) {
      this.toggleFlightCockpitView(false);
    }
    if (this.yachtSystem.getStateSnapshot().bowView) {
      this.toggleYachtBowView(false);
    }
    if (this.issSystem.getSnapshot(this.simT).cockpitView) {
      this.toggleIssCockpitView(false);
    }
    this.stopRide();
    this.animateFlipTo(0);
    if (this.mode === 'magneticOnly') this.setMode('terrain');
    this.layers.dayNight = true;
    this.uniforms.uDN.value = 1;
    this.layers.sunMoon = true;
    this.layers.constellations = true;
    this.layers.weatherClouds = false;
    this.weatherSystem.setVisible(false);
    this.analemmaTiltUnlocked = true;

    const a = astro(this.simT);
    const nightLon = ((((a.sLon + 180) % 360) + 540) % 360) - 180;
    const obsLat = hemi === 'north' ? 50 : -44;

    if (hemi === 'south' && !this.gTarget) {
      this.toggleGlobe(true);
    }
    this.setObserver(nightLon, obsLat, 1000);
    if (!this.eyeView) {
      this.toggleEyeView(true, true);
    }
    this.eyeZoom = 22;
    this.camera.fov = 68;
    this.camera.updateProjectionMatrix();

    // Point camera cleanly into Northern (Polaris/Big Dipper) or Southern (Crux/Carina) night sky
    const targetAz = hemi === 'north' ? 0 : 180;
    const lookDir = this.skyDir(targetAz, 38);
    if (this.gTarget) {
      const basis = this.getGeoCompassBasis(obsLat, nightLon, Math.PI / DISK_RAD);
      const ca = Math.cos(38 * RAD_DEG);
      const azRad = targetAz * RAD_DEG;
      lookDir
        .copy(basis.geoNorth)
        .multiplyScalar(Math.cos(azRad) * ca)
        .addScaledVector(basis.geoEast, Math.sin(azRad) * ca)
        .addScaledVector(basis.surfUp, Math.sin(38 * RAD_DEG))
        .normalize();
    }
    this.syncEyeYawPitchFromWorldDir(lookDir);
    this.pitch = 38 * RAD_DEG;
    this.eyeMorphBearingRad = hemi === 'north' ? 0 : Math.PI;
    this.activePresetLabel =
      hemi === 'north'
        ? 'Northern Night Sky · Polaris & Big Dipper'
        : 'Southern Night Sky · Crux & Alpha Centauri';
    this.emitSnapshot();
  }

  public setGlobeBodyView(which: 'moon' | 'sun') {
    if (this.flightSystem.getStateSnapshot((lon, lat) => this.hAt(lon, lat)).cockpitView) {
      this.toggleFlightCockpitView(false);
    }
    if (this.yachtSystem.getStateSnapshot().bowView) {
      this.toggleYachtBowView(false);
    }
    if (this.issSystem.getSnapshot(this.simT).cockpitView) {
      this.toggleIssCockpitView(false);
    }
    const a = astro(this.simT);
    if (this.eyeView) {
      this.layers.sunMoon = true;
      this.disk.updateMatrixWorld();
      const targetWorld = (which === 'moon' ? this.moon.position : this.sun.position)
        .clone()
        .applyMatrix4(this.disk.matrixWorld);
      const npcWorld = this.getNpcWorldPos(this._v3d);
      const dirToBody = targetWorld.sub(npcWorld);
      if (dirToBody.lengthSq() > 1e-4) {
        this.syncEyeYawPitchFromWorldDir(dirToBody.normalize());
      }
      this.emitSnapshot();
      return;
    }
    if (which === 'moon') {
      const dm = sphDir(a.mLat, a.mLon);
      const side = new THREE.Vector3().crossVectors(dm, this._up).normalize();
      if (side.lengthSq() < 0.1) side.set(1, 0, 0);
      this.goal = {
        pos: side.multiplyScalar(26000).add(new THREE.Vector3(0, 4000, 0)),
        tgt: dm.clone().multiplyScalar(9600),
        n: -60,
      };
    } else {
      const ds = sphDir(a.sLat, a.sLon);
      const side = new THREE.Vector3().crossVectors(ds, this._up).normalize();
      this.goal = {
        pos: ds.clone().multiplyScalar(-1500).addScaledVector(side, 500),
        tgt: new THREE.Vector3(),
        n: 0,
      };
    }
  }

  public toggleEyeView(force?: boolean, preserveCam = false) {
    const prevLook = this.captureCurrentLookDirWorld();
    const wasLocal = this.localGroundState.active;
    if (wasLocal) {
      this.exitLocalGroundExplorer(true);
      if (force === false) {
        if (!preserveCam) {
          this.syncOrbitAroundNpc(prevLook, 320);
          this.controls.update();
        }
        return;
      }
    }
    const next = force !== undefined ? force : !this.eyeView;
    if (next === this.eyeView) return;
    if (next && this.flightSystem.getStateSnapshot((lon, lat) => this.hAt(lon, lat)).cockpitView) {
      this.flightSystem.setCockpitView(false);
      this.camera.up.set(0, 1, 0);
    }
    if (next && this.yachtSystem.getStateSnapshot().bowView) {
      this.yachtSystem.setBowView(false);
      this.camera.up.set(0, 1, 0);
    }
    if (next && this.issSystem.getSnapshot(this.simT).cockpitView) {
      this.issSystem.setCockpitView(false);
      this.camera.up.set(0, 1, 0);
    }
    this.eyeView = next;
    this.controls.enabled = !next;
    this.eyeMorphBearingRad = null;
    if (next) {
      this.eyeZoom = 28;
      this.syncEyeYawPitchFromWorldDir(prevLook);
      this.camera.fov = 64;
      this.camera.near = 0.25;
      this.goal = null;
      this.stopRide();
      if (this.obs.agl <= 0) {
        this.obs.agl = 1000;
      }
      this.obs.bonus = 0;
      this.applyObserver();
      this.scheduleObserverWeather(true);
      if (this.mode === 'lidarXray') {
        this.ensureLidarPatchForObserver();
      }
    } else {
      this.eyeZoom = 0;
      this.npcHintEl.style.display = 'none';
      this.camera.up.set(0, 1, 0);
      this.camera.rotation.order = 'XYZ';
      this.camera.fov = 50;
      this.camera.near = 0.4;
      this.applyObserver();
      if (!preserveCam) {
        this.syncOrbitAroundNpc(prevLook, 220);
      } else {
        this.controls.target.copy(this.getNpcWorldPos());
      }
      this.controls.update();
    }
    this.camera.updateProjectionMatrix();
    this.emitSnapshot();
  }

  public setEyeAltitudePreset(preset: EyeAltitudePreset) {
    const prevLook = this.captureCurrentLookDirWorld();
    const wasLocal = this.localGroundState.active;
    const wasEye = this.eyeView;
    if (wasLocal) {
      this.exitLocalGroundExplorer(true);
    }
    if (this.flightSystem.getStateSnapshot((lon, lat) => this.hAt(lon, lat)).cockpitView) {
      this.flightSystem.setCockpitView(false);
    }
    if (this.yachtSystem.getStateSnapshot().bowView) {
      this.yachtSystem.setBowView(false);
    }
    if (this.issSystem.getSnapshot(this.simT).cockpitView) {
      this.issSystem.setCockpitView(false);
    }
    this.stopRide();
    this.goal = null;
    this.eyeView = true;
    this.controls.enabled = false;
    this.camera.fov = 64;
    this.camera.near = 0.25;
    this.camera.updateProjectionMatrix();

    if (!wasEye) {
      this.syncEyeYawPitchFromWorldDir(prevLook);
    }

    if (preset === 'diver') {
      this.layers.flatOceans = false;
      this.animateFlipTo(0);
      if (this.mode !== 'bathymetry') this.setMode('bathymetry');
      if (this.exBlend() < 240) this.setExaggeration(280);
      const curG = this.obsGeo();
      const rawH = this.hAt(curG.lon, curG.lat);
      if (rawH > -150) {
        let bestLon = 142.2;
        let bestLat = 11.37;
        let bestH = -10935;
        let foundLocal = false;
        const radii = [5, 11, 18, 26];
        for (const rDeg of radii) {
          for (let aIdx = 0; aIdx < 12; aIdx++) {
            const ang = (aIdx / 12) * Math.PI * 2;
            const tLat = THREE.MathUtils.clamp(curG.lat + Math.sin(ang) * rDeg, -82, 82);
            const tLon = (((curG.lon + Math.cos(ang) * rDeg + 180) % 360) + 360) % 360 - 180;
            const hSample = this.hAt(tLon, tLat);
            if (hSample < -800 && (!foundLocal || hSample < bestH)) {
              bestLon = tLon;
              bestLat = tLat;
              bestH = hSample;
              foundLocal = true;
            }
          }
          if (foundLocal) break;
        }
        this.setObserver(bestLon, bestLat, null, foundLocal ? undefined : 'Mariana Abyss');
      }
      this.obs.agl = 25;
      this.eyeZoom = 20;
      this.pitch = -0.18;
      this.activePresetLabel = `${this.obsWeather.placeName} · Seabed Diver`;
    } else if (preset === 'ground') {
      this.obs.agl = 0;
      if (!wasEye) this.eyeZoom = 22;
      this.activePresetLabel = `${this.obsWeather.placeName} · Ground Walk`;
    } else if (preset === 'lighthouse') {
      this.obs.agl = 1000;
      if (!wasEye) this.eyeZoom = 28;
      this.activePresetLabel = `${this.obsWeather.placeName} · 1 km Lighthouse`;
    } else if (preset === 'airliner') {
      this.obs.agl = 10000;
      if (!wasEye) this.eyeZoom = 36;
      this.activePresetLabel = `${this.obsWeather.placeName} · 10 km Airliner`;
    } else if (preset === 'stratos35km') {
      this.obs.agl = 35000;
      if (!wasEye) this.eyeZoom = 44;
      this.activePresetLabel = `${this.obsWeather.placeName} · 35 km Stratos (Baumgartner)`;
    } else if (preset === 'iss') {
      this.obs.agl = 400000;
      if (!wasEye) this.eyeZoom = 52;
      this.activePresetLabel = `${this.obsWeather.placeName} · 400 km ISS Orbit`;
    } else if (preset === 'moon') {
      this.obs.agl = NPC_MOON_AGL_M;
      if (!wasEye) this.eyeZoom = 64;
      this.activePresetLabel = `${this.obsWeather.placeName} · Moon Height (${Math.round(NPC_MOON_AGL_M / 1000).toLocaleString('en-US')} km)`;
    } else {
      this.obs.agl = NPC_SUN_AGL_M;
      if (!wasEye) this.eyeZoom = 72;
      this.activePresetLabel = `${this.obsWeather.placeName} · Sun Height (${Math.round(NPC_SUN_AGL_M / 1000).toLocaleString('en-US')} km)`;
    }
    this.obs.bonus = 0;
    this.applyObserver();
    if (preset === 'sun' || preset === 'moon') {
      // Gently face toward the Sun or Moon at eye level so user immediately sees it nearby
      this.disk.updateMatrixWorld();
      const targetWorld = (preset === 'sun' ? this.sun.position : this.moon.position)
        .clone()
        .applyMatrix4(this.disk.matrixWorld);
      const npcWorld = this.getNpcWorldPos(this._v3d);
      const dirToBody = targetWorld.sub(npcWorld);
      if (dirToBody.lengthSq() > 1e-4) {
        this.syncEyeYawPitchFromWorldDir(dirToBody.normalize());
      }
    }
    this.emitSnapshot();
  }

  /* ---------- HD Local Ground Explorer (~28 m Terrain, Mountains, Rivers & Offline Packs) ---------- */
  private syncLocalLabels() {
    for (const el of this.localLabelEls.values()) {
      el.remove();
    }
    this.localLabelEls.clear();

    const kindBadge: Record<LocalFeaturePoint['kind'], string> = {
      peak: '▲',
      hill: '⌒',
      river: '〰',
      lake: '◈',
      town: '●',
      landmark: '★',
    };

    for (const pf of this.localStage.getProjectedFeatures()) {
      const f = pf.feature;
      const el = document.createElement('div');
      el.className = `map-label local-feature kind-${f.kind}`;
      el.textContent =
        f.altM !== null
          ? `${kindBadge[f.kind]} ${f.name} · ${f.altM.toLocaleString('en-US')} m`
          : `${kindBadge[f.kind]} ${f.name}`;
      el.style.display = 'none';
      el.onclick = (ev) => {
        ev.stopPropagation();
        this.focusLocalFeature(f.lat, f.lon);
      };
      this.labelLayer.appendChild(el);
      this.localLabelEls.set(f.id, el);
    }
  }

  public async enterLocalGroundExplorer(
    targetLat?: number,
    targetLon?: number,
    explicitLabel?: string,
    options: { forceRefresh?: boolean; pinOffline?: boolean } = {}
  ) {
    const wasLocalActive = this.localGroundState.active;
    const prevLook = this.captureCurrentLookDirWorld();

    if (this.flightSystem.getStateSnapshot((lon, lat) => this.hAt(lon, lat)).cockpitView) {
      this.flightSystem.setCockpitView(false);
    }
    if (this.yachtSystem.getStateSnapshot().bowView) {
      this.yachtSystem.setBowView(false);
    }
    if (this.issSystem.getSnapshot(this.simT).cockpitView) {
      this.issSystem.setCockpitView(false);
    }
    this.stopRide();
    this.goal = null;
    this.eyeView = false;
    this.eyeMorphBearingRad = null;
    this.controls.enabled = false;

    if (targetLat !== undefined && targetLon !== undefined) {
      const [px, py] = lonLatToPlaneXY(targetLon, targetLat);
      this.obs.u = THREE.MathUtils.clamp((px / DISK_RAD + 1) / 2, 0, 1);
      this.obs.v = THREE.MathUtils.clamp((py / DISK_RAD + 1) / 2, 0, 1);
      this.obs.bonus = 0;
    }

    const g = this.obsGeo();
    const lat = targetLat ?? g.lat;
    const lon = targetLon ?? g.lon;
    const label = explicitLabel ?? this.resolveLocationLabel(lat, lon, this.obs.ground);

    this.localPosX = 0;
    this.localPosZ = 18;
    this.localEyeAglM = wasLocalActive
      ? THREE.MathUtils.clamp(this.localEyeAglM, 15, 22000)
      : 360;
    if (!wasLocalActive) {
      const { geoNorth, geoEast } = this.getGeoCompassBasis(lat, lon, this.gK);
      const dN = prevLook.dot(geoNorth);
      const dE = prevLook.dot(geoEast);
      if (dN * dN + dE * dE > 1e-6) {
        this.yaw = -Math.atan2(dE, dN);
      } else {
        this.yaw = 0.25;
      }
      // Frame a scenic downward terrain vista immediately instead of inheriting vertical sky/ground pitch
      this.pitch = -0.30;
    }
    this.camera.fov = 60;
    this.camera.near = 0.15;
    this.camera.far = 3600;
    this.camera.updateProjectionMatrix();

    // Render instant synchronous relief preview on frame 1 so the stage is never blank during tile fetch
    const previewPack = buildImmediateLocalPreviewPack(lat, lon, label, (lo, la) => this.hAt(lo, la));
    this.localStage.loadPack(
      previewPack,
      this.localGroundState.reliefScale,
      this.localGroundState.wireframe,
      this.localGroundState.showRivers
    );
    this.localStage.group.visible = true;
    this.syncLocalLabels();

    const seq = ++this.localGroundReqSeq;
    this.localGroundState = {
      ...this.localGroundState,
      active: true,
      status: 'loading',
      dataSource: previewPack.dataSource,
      areaLabel: label,
      centerLat: lat,
      centerLon: lon,
      minAltM: Math.round(previewPack.minAltM),
      maxAltM: Math.round(previewPack.maxAltM),
      eyeAglM: this.localEyeAglM,
      errorText: null,
    };
    this.activePresetLabel = `${label} · Ground Detail HD`;
    this.emitSnapshot();

    try {
      const pack = await loadLocalGroundPack(
        lat,
        lon,
        label,
        (lo, la) => this.hAt(lo, la),
        options
      );
      if (this.disposed || seq !== this.localGroundReqSeq || !this.localGroundState.active) return;

      this.localStage.loadPack(
        pack,
        this.localGroundState.reliefScale,
        this.localGroundState.wireframe,
        this.localGroundState.showRivers
      );
      this.syncLocalLabels();

      const savedAreas = await listSavedLocalPacks();
      if (this.disposed || seq !== this.localGroundReqSeq) return;

      this.localGroundState = {
        ...this.localGroundState,
        active: true,
        status: 'ready',
        dataSource: pack.dataSource,
        areaLabel: pack.label,
        centerLat: pack.centerLat,
        centerLon: pack.centerLon,
        radiusKm: pack.radiusKm,
        resolutionM: pack.resolutionM,
        minAltM: Math.round(pack.minAltM),
        maxAltM: Math.round(pack.maxAltM),
        eyeAglM: this.localEyeAglM,
        pinnedOffline: pack.pinnedOffline,
        features: pack.features,
        waterwaysCount: pack.waterways.length,
        savedAreas,
        errorText: null,
      };
      this.scheduleObserverWeather(true, pack.label);
      this.emitSnapshot();
    } catch (err) {
      if (this.disposed || seq !== this.localGroundReqSeq) return;
      this.localGroundState = {
        ...this.localGroundState,
        status: 'error',
        errorText: err instanceof Error ? err.message : 'Unable to load local HD terrain.',
      };
      this.emitSnapshot();
    }
  }

  public exitLocalGroundExplorer(silent = false) {
    if (!this.localGroundState.active) return;
    const prevLook = this.captureCurrentLookDirWorld();
    this.localGroundReqSeq++;
    this.localGroundState = {
      ...this.localGroundState,
      active: false,
    };
    this.localStage.group.visible = false;
    this.disk.visible = true;
    this.skyDome.scale.setScalar(1);
    for (const el of this.localLabelEls.values()) {
      el.style.display = 'none';
    }
    this.syncEyeYawPitchFromWorldDir(prevLook);
    this.camera.up.set(0, 1, 0);
    this.camera.fov = 50;
    this.camera.near = 0.4;
    this.camera.far = 100000;
    this.camera.updateProjectionMatrix();
    if (!silent) {
      this.controls.enabled = true;
      this.applyObserver();
      this.syncOrbitAroundNpc(prevLook, 320);
      this.controls.update();
      this.activePresetLabel = this.localGroundState.areaLabel;
      this.emitSnapshot();
    }
  }

  public saveCurrentLocalAreaOffline() {
    if (!this.localGroundState.active) return;
    void this.enterLocalGroundExplorer(
      this.localGroundState.centerLat,
      this.localGroundState.centerLon,
      this.localGroundState.areaLabel,
      { forceRefresh: false, pinOffline: true }
    );
  }

  public loadSavedLocalArea(lat: number, lon: number, label: string) {
    void this.enterLocalGroundExplorer(lat, lon, label);
  }

  public async deleteSavedLocalArea(key: string) {
    await deleteLocalPack(key);
    const savedAreas = await listSavedLocalPacks();
    if (this.disposed) return;
    this.localGroundState = {
      ...this.localGroundState,
      savedAreas,
      pinnedOffline:
        savedAreas.find((s) => s.key === `loc:${(Math.round(this.localGroundState.centerLat / 0.04) * 0.04).toFixed(2)},${(Math.round(this.localGroundState.centerLon / 0.04) * 0.04).toFixed(2)}`)
          ?.pinnedOffline ?? this.localGroundState.pinnedOffline,
    };
    this.emitSnapshot();
  }

  public focusLocalFeature(lat: number, lon: number) {
    if (!this.localGroundState.active) return;
    const [fx, fz] = this.localStage.latLonToLocalXZ(lat, lon);
    // Step to a clear ~900 m south-west vantage point overlooking the selected peak, river, or landmark
    const vx = THREE.MathUtils.clamp(fx - 6.5, -(LOCAL_STAGE_SPAN * 0.49), LOCAL_STAGE_SPAN * 0.49);
    const vz = THREE.MathUtils.clamp(fz + 8.5, -(LOCAL_STAGE_SPAN * 0.49), LOCAL_STAGE_SPAN * 0.49);
    this.localPosX = vx;
    this.localPosZ = vz;
    this.localEyeAglM = THREE.MathUtils.clamp(this.localEyeAglM, 95, 950);
    const dx = fx - vx;
    const dz = fz - vz;
    this.yaw = Math.atan2(-dx, -dz);
    const targetY = this.localStage.sampleWorldYAtXZ(fx, fz) + 1.2;
    const camY =
      this.localStage.sampleWorldYAtXZ(vx, vz) +
      (this.localEyeAglM / 100) * Math.max(0.95, Math.min(1.85, this.localGroundState.reliefScale * 0.78));
    const distHoriz = Math.max(1, Math.hypot(dx, dz));
    this.pitch = THREE.MathUtils.clamp(Math.atan2(targetY - camY, distHoriz), -0.95, 0.72);

    const geo = this.localStage.localXZToLatLon(vx, vz);
    const [px, py] = lonLatToPlaneXY(geo.lon, geo.lat);
    this.obs.u = THREE.MathUtils.clamp((px / DISK_RAD + 1) / 2, 0, 1);
    this.obs.v = THREE.MathUtils.clamp((py / DISK_RAD + 1) / 2, 0, 1);
    this.localGroundState = { ...this.localGroundState, eyeAglM: this.localEyeAglM };
    this.emitSnapshot();
  }

  public setLocalGroundOptions(opts: {
    reliefScale?: number;
    wireframe?: boolean;
    showRivers?: boolean;
    showLabels?: boolean;
    filter?: LocalGroundSnapshot['filter'];
    eyeAglM?: number;
    posX?: number;
    posZ?: number;
    yawRad?: number;
    pitchRad?: number;
  }) {
    let next = { ...this.localGroundState };
    if (opts.reliefScale !== undefined) {
      next.reliefScale = THREE.MathUtils.clamp(opts.reliefScale, 0.8, 3.2);
      this.localStage.setReliefScale(next.reliefScale);
      this.syncLocalLabels();
    }
    if (opts.wireframe !== undefined) {
      next.wireframe = opts.wireframe;
      this.localStage.setWireframeVisible(opts.wireframe);
    }
    if (opts.showRivers !== undefined) {
      next.showRivers = opts.showRivers;
      this.localStage.setRiversVisible(opts.showRivers);
    }
    if (opts.showLabels !== undefined) {
      next.showLabels = opts.showLabels;
    }
    if (opts.filter !== undefined) {
      next.filter = opts.filter;
    }
    if (opts.eyeAglM !== undefined) {
      this.localEyeAglM = THREE.MathUtils.clamp(opts.eyeAglM, 15, 22000);
      next.eyeAglM = this.localEyeAglM;
    }
    if (opts.posX !== undefined) {
      this.localPosX = THREE.MathUtils.clamp(opts.posX, -95, 95);
    }
    if (opts.posZ !== undefined) {
      this.localPosZ = THREE.MathUtils.clamp(opts.posZ, -95, 95);
    }
    if (opts.yawRad !== undefined) {
      this.yaw = opts.yawRad;
    }
    if (opts.pitchRad !== undefined) {
      this.pitch = THREE.MathUtils.clamp(opts.pitchRad, -1.46, 1.25);
    }
    this.localGroundState = next;
    this.emitSnapshot();
  }

  public reversePolarity() {
    this.magSystem.uniforms.uDir.value *= -1;
    this.bathymetryFlow.uniforms.uDir.value *= -1;
    this.emitSnapshot();
  }

  public setWireframeColor(hex: string) {
    try {
      const c = new THREE.Color(hex);
      this.wireframeColor = `#${c.getHexString()}`;
      this.uniforms.uWireColor.value.copy(c);
      this.emitSnapshot();
    } catch {
      // Ignore malformed color input
    }
  }

  public setSpeed(val: string) {
    this.speedValue = val;
    this.anaMode = val === 'ana';
    this.moonAnaMode = val === 'moonAna';
    if (this.anaMode || this.moonAnaMode) {
      this.speed = 0;
    } else {
      const n = Number(val);
      if (!Number.isFinite(n) || n === 0) {
        this.speed = 0;
        this.speedValue = '0';
      } else {
        this.timeDir = n < 0 ? -1 : 1;
        this.speedMag = THREE.MathUtils.clamp(Math.abs(n), 1, MAX_WARP_SPS);
        this.speed = this.timeDir * this.speedMag;
        this.speedValue = String(this.speed);
      }
    }
    this.emitSnapshot();
  }

  public setTimeWarpSpeed(speedMag: number, dir?: 1 | -1) {
    this.anaMode = false;
    this.moonAnaMode = false;
    if (dir !== undefined) this.timeDir = dir;
    this.speedMag = THREE.MathUtils.clamp(Math.abs(speedMag), 1, MAX_WARP_SPS);
    this.speed = this.timeDir * this.speedMag;
    this.speedValue = String(this.speed);
    this.emitSnapshot();
  }

  public setTimePlayback(action: 'play' | 'pause' | 'reverse') {
    if (action === 'pause') {
      this.anaMode = false;
      this.moonAnaMode = false;
      this.speed = 0;
      this.speedValue = '0';
      this.emitSnapshot();
      return;
    }
    if (action === 'play') {
      this.timeDir = 1;
      if (this.anaMode) {
        this.speedValue = 'ana';
      } else if (this.moonAnaMode) {
        this.speedValue = 'moonAna';
      } else {
        this.speedMag = Math.max(1, this.speedMag);
        this.speed = this.speedMag;
        this.speedValue = String(this.speed);
      }
      this.emitSnapshot();
      return;
    }
    // Reverse playback
    this.timeDir = -1;
    if (this.anaMode) {
      this.speedValue = 'ana';
    } else if (this.moonAnaMode) {
      this.speedValue = 'moonAna';
    } else {
      if (this.speedMag < 3600) this.speedMag = 3600;
      this.speed = -this.speedMag;
      this.speedValue = String(this.speed);
    }
    this.emitSnapshot();
  }

  public jumpHours(hours: number) {
    this.simT += hours * 36e5;
    this.emitSnapshot();
  }

  public jumpYears(years: number) {
    const dt = new Date(this.simT);
    const yr = THREE.MathUtils.clamp(dt.getUTCFullYear() + years, 1800, 2200);
    const m = dt.getUTCMonth();
    const d = Math.min(dt.getUTCDate(), m === 1 ? 28 : 30);
    const tod = ((this.simT % 864e5) + 864e5) % 864e5;
    this.simT = Date.UTC(yr, m, d) + tod;
    this.anaMode = false;
    this.moonAnaMode = false;
    this.emitSnapshot();
  }

  public setSimYearDate(isoDate: string) {
    const parts = isoDate.split('-').map(Number);
    if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return;
    const [yr, mo, dy] = parts;
    const tod = ((this.simT % 864e5) + 864e5) % 864e5;
    this.simT = Date.UTC(THREE.MathUtils.clamp(yr, 1800, 2200), mo - 1, dy) + tod;
    this.anaMode = false;
    this.moonAnaMode = false;
    this.emitSnapshot();
  }

  public startCelestialMotion(
    kind: 'sunDay' | 'moonCycle' | 'tropicsYear' | 'causticDance' | 'sarosMultiYear'
  ) {
    this.stopRide();
    this.activeEclipseId = null;
    if (this.mode === 'magneticOnly') this.setMode('terrain');
    this.layers.sunMoon = true;
    this.layers.dayNight = true;
    this.uniforms.uDN.value = 1;

    if (kind === 'sunDay') {
      this.setSpeed('3600');
      this.activePresetLabel = 'Sun Diurnal Circle (1h/s)';
    } else if (kind === 'moonCycle') {
      this.setSpeed('86400');
      this.activePresetLabel = 'Moon 29.5d Cycle Motion (1d/s)';
    } else if (kind === 'tropicsYear') {
      this.layers.sunTrack = true;
      this.setSpeed('2592000');
      this.activePresetLabel = 'Annual Tropics & Analemma (30d/s)';
    } else if (kind === 'causticDance') {
      this.layers.coffeeCup = true;
      this.layers.secondSunCusp = true;
      this.setSpeed('2592000');
      this.activePresetLabel = '2nd Sun Caustic Dance (30d/s)';
    } else {
      this.layers.sunTrack = true;
      this.setSpeed('34713360');
      this.activePresetLabel = 'Multi-Year Solar & Lunar Drift (1.1y/s)';
    }
    this.emitSnapshot();
  }

  public setVirtualKey(code: string, down: boolean) {
    this.keys[code] = down;
    if (down) {
      this.goal = null;
      if (this.ride) this.stopRide();
    }
  }

  public setCameraZoomDistance(dist: number) {
    this.goal = null;
    if (this.ride) this.stopRide();
    if (this.localGroundState.active) {
      this.localEyeAglM = THREE.MathUtils.clamp(dist, 15, 22000);
      this.localGroundState = { ...this.localGroundState, eyeAglM: this.localEyeAglM };
      this.emitSnapshot();
      return;
    }
    if (this.eyeView) {
      this.eyeZoom = THREE.MathUtils.clamp(dist, 0, EarthEngine.MAX_EYE_ZOOM);
      this.emitSnapshot();
      return;
    }
    const clamped = THREE.MathUtils.clamp(dist, 12, 9500);
    const off = this._v3.copy(this.camera.position).sub(this.controls.target);
    if (off.lengthSq() < 1e-4) off.set(0, 1, 1);
    off.setLength(clamped);
    if (this.gm <= 0.5 && off.y < Math.max(1.2, clamped * 0.04)) {
      off.y = Math.max(1.2, clamped * 0.04);
      off.setLength(clamped);
    }
    this.camera.position.copy(this.controls.target).add(off);
    this.controls.update();
    this.emitSnapshot();
  }

  public zoomByFactor(factor: number) {
    if (this.localGroundState.active) {
      this.localEyeAglM = THREE.MathUtils.clamp(this.localEyeAglM * factor, 15, 22000);
      this.localGroundState = { ...this.localGroundState, eyeAglM: this.localEyeAglM };
      this.emitSnapshot();
      return;
    }
    if (this.eyeView) {
      if (factor < 1) {
        const nextZ = this.eyeZoom * factor - 6;
        this.eyeZoom = nextZ < 1.5 ? 0 : Math.max(0, nextZ);
      } else {
        const nextZ = this.eyeZoom < 6 ? 18 : this.eyeZoom * factor + 8;
        this.eyeZoom = THREE.MathUtils.clamp(nextZ, 0, EarthEngine.MAX_EYE_ZOOM);
      }
      this.emitSnapshot();
      return;
    }
    const cur = this.camera.position.distanceTo(this.controls.target);
    this.setCameraZoomDistance(cur * factor);
  }

  public setDiskRotationDeg(deg: number) {
    this.goal = null;
    if (this.ride) this.stopRide();
    if (this.eyeView) {
      this.yaw = -deg * RAD_DEG;
      this.emitSnapshot();
      return;
    }
    const off = this._v3.copy(this.camera.position).sub(this.controls.target);
    if (off.lengthSq() < 1e-4) off.set(0, 1000, 1);
    this._sph.setFromVector3(off);
    this._sph.phi = THREE.MathUtils.clamp(
      this._sph.phi,
      0.002,
      this.gm > 0.5 ? Math.PI - 0.002 : Math.PI * 0.482
    );
    this._sph.theta = deg * RAD_DEG;
    off.setFromSpherical(this._sph);
    this.camera.position.copy(this.controls.target).add(off);
    this.controls.update();
    this.emitSnapshot();
  }

  public rotateByDeg(deltaDeg: number) {
    const curDeg = this.getCamRotDeg();
    this.setDiskRotationDeg((((curDeg + deltaDeg) % 360) + 360) % 360);
  }

  public applySphereControl(
    dx: number,
    dy: number,
    dz: number,
    controlMode: SphereControlMode = 'auto',
    speedMult = 1,
    dtSec = 0.016
  ) {
    if (
      Math.abs(dx) < 1e-4 &&
      Math.abs(dy) < 1e-4 &&
      Math.abs(dz) < 1e-4
    ) {
      return;
    }

    this.goal = null;
    if (this.ride) this.stopRide();

    const dt = THREE.MathUtils.clamp(dtSec, 0.004, 0.08);
    const flightSnap = this.flightSystem.getStateSnapshot((lon, lat) => this.hAt(lon, lat));
    const yachtSnap = this.yachtSystem.getStateSnapshot();
    const issSnap = this.issSystem.getSnapshot(this.simT);
    const inVehicleCam = flightSnap.cockpitView || yachtSnap.bowView || issSnap.cockpitView;

    let resolved: 'move' | 'orbit' | 'look';
    if (controlMode === 'auto') {
      if (inVehicleCam) resolved = 'look';
      else if (this.eyeView || this.localGroundState.active) resolved = 'move';
      else resolved = 'orbit';
    } else {
      resolved = controlMode;
    }

    if (resolved === 'look') {
      if (flightSnap.cockpitView) {
        this.cockpitYaw = THREE.MathUtils.clamp(
          this.cockpitYaw + dx * 1.85 * speedMult * dt,
          -1.65,
          1.65
        );
        this.cockpitPitch = THREE.MathUtils.clamp(
          this.cockpitPitch + dy * 1.35 * speedMult * dt,
          -1.25,
          0.72
        );
        return;
      }
      if (yachtSnap.bowView) {
        this.bowYaw = THREE.MathUtils.clamp(this.bowYaw + dx * 1.85 * speedMult * dt, -1.85, 1.85);
        this.bowPitch = THREE.MathUtils.clamp(this.bowPitch + dy * 1.2 * speedMult * dt, -0.75, 0.75);
        return;
      }
      if (issSnap.cockpitView) {
        this.issYaw += dx * 1.85 * speedMult * dt;
        this.issPitch = THREE.MathUtils.clamp(this.issPitch + dy * 1.35 * speedMult * dt, -1.48, 0.25);
        return;
      }
      if (this.eyeView || this.localGroundState.active) {
        this.yaw -= dx * 1.95 * speedMult * dt;
        this.pitch = THREE.MathUtils.clamp(this.pitch + dy * 1.45 * speedMult * dt, -1.54, 1.54);
        if (Math.abs(dz) > 1e-4) {
          if (this.localGroundState.active) {
            this.localEyeAglM = THREE.MathUtils.clamp(
              this.localEyeAglM + dz * Math.max(120, this.localEyeAglM * 0.9) * speedMult * dt,
              15,
              22000
            );
            this.localGroundState = { ...this.localGroundState, eyeAglM: this.localEyeAglM };
          } else {
            const zStep = Math.max(90, this.eyeZoom * 1.1) * speedMult * dt;
            this.eyeZoom = THREE.MathUtils.clamp(
              this.eyeZoom - dz * zStep,
              0,
              EarthEngine.MAX_EYE_ZOOM
            );
          }
        }
        return;
      }
      resolved = 'orbit';
    }

    if (resolved === 'move') {
      if (this.localGroundState.active) {
        const stepU = THREE.MathUtils.clamp(this.localEyeAglM * 0.14, 18, 220) * speedMult * dt;
        const fwdX = -Math.sin(this.yaw);
        const fwdZ = -Math.cos(this.yaw);
        const rtX = Math.cos(this.yaw);
        const rtZ = -Math.sin(this.yaw);
        this.localPosX = THREE.MathUtils.clamp(
          this.localPosX + (fwdX * dy + rtX * dx) * stepU,
          -95,
          95
        );
        this.localPosZ = THREE.MathUtils.clamp(
          this.localPosZ + (fwdZ * dy + rtZ * dx) * stepU,
          -95,
          95
        );
        const geo = this.localStage.localXZToLatLon(this.localPosX, this.localPosZ);
        const [px, py] = lonLatToPlaneXY(geo.lon, geo.lat);
        this.obs.u = THREE.MathUtils.clamp((px / DISK_RAD + 1) / 2, 0, 1);
        this.obs.v = THREE.MathUtils.clamp((py / DISK_RAD + 1) / 2, 0, 1);
        if (Math.abs(dz) > 1e-4) {
          this.localEyeAglM = THREE.MathUtils.clamp(
            this.localEyeAglM + dz * Math.max(120, this.localEyeAglM * 0.9) * speedMult * dt,
            15,
            22000
          );
          this.localGroundState = { ...this.localGroundState, eyeAglM: this.localEyeAglM };
        }
        this.emitSnapshot();
        return;
      }

      if (this.eyeView || this.wasdTarget === 'lighthouse') {
        const uvBase =
          this.obs.agl <= 50 ? 0.08 : this.obs.agl <= 2500 ? 0.16 : 0.36;
        const moveMag = Math.hypot(dx, dy);
        if (moveMag > 1e-4) {
          this.moveLighthouseAlongCamera(dy, dx, uvBase * moveMag * speedMult * dt);
        }
        if (Math.abs(dz) > 1e-4) {
          const prevNpc = !this.eyeView ? this.getNpcWorldPos(new THREE.Vector3()) : null;
          const factor = 1 + Math.abs(dz) * 2.4 * speedMult * dt;
          if (dz > 0) {
            const nextAgl = this.obs.agl < 18 ? 18 : this.obs.agl * factor;
            this.obs.agl = THREE.MathUtils.clamp(Math.round(nextAgl), 0, NPC_MAX_AGL_M);
          } else {
            const nextAgl = this.obs.agl / factor;
            this.obs.agl = nextAgl < 10 ? 0 : Math.round(nextAgl);
          }
          this.obs.bonus = 0;
          this.applyObserver();
          if (prevNpc) this.syncOrbitDeltaWithNpc(prevNpc);
        }
        this.emitSnapshot();
        return;
      }

      // Orbit-mode ground panning + Z altitude/zoom
      if (this.gm > 0.5) {
        const off = this._v3.copy(this.camera.position).sub(this.controls.target);
        this._sph.setFromVector3(off);
        this._sph.theta -= dx * 1.7 * speedMult * dt;
        this._sph.phi = THREE.MathUtils.clamp(
          this._sph.phi - dy * 1.4 * speedMult * dt,
          0.03,
          Math.PI - 0.03
        );
        if (Math.abs(dz) > 1e-4) {
          this._sph.radius = THREE.MathUtils.clamp(
            this._sph.radius * Math.exp(-dz * 1.5 * speedMult * dt),
            12,
            9500
          );
        }
        off.setFromSpherical(this._sph);
        this.camera.position.copy(this.controls.target).add(off);
      } else {
        const dist = this.camera.position.distanceTo(this.controls.target);
        this.camera.getWorldDirection(this._v3);
        this._v3.y = 0;
        if (this._v3.lengthSq() < 1e-4) {
          this._v3.copy(this.camera.up).applyQuaternion(this.camera.quaternion);
          this._v3.y = 0;
        }
        if (this._v3.lengthSq() < 1e-6) this._v3.set(0, 0, -1);
        this._v3.normalize();
        const rt = this._v3b.set(-this._v3.z, 0, this._v3.x);
        const mv = this._v3c
          .copy(this._v3)
          .multiplyScalar(dy)
          .addScaledVector(rt, dx)
          .multiplyScalar(Math.max(dist, 30) * 1.45 * speedMult * dt);
        this.camera.position.add(mv);
        this.controls.target.add(mv);
        if (Math.abs(dz) > 1e-4) {
          const off = this._v3.copy(this.camera.position).sub(this.controls.target);
          off.setLength(
            THREE.MathUtils.clamp(
              off.length() * Math.exp(-dz * 1.6 * speedMult * dt),
              12,
              9500
            )
          );
          this.camera.position.copy(this.controls.target).add(off);
        }
      }
      this.controls.update();
      this.emitSnapshot();
      return;
    }

    // resolved === 'orbit'
    if (this.eyeView || this.localGroundState.active) {
      this.yaw -= dx * 1.85 * speedMult * dt;
      this.pitch = THREE.MathUtils.clamp(this.pitch + dy * 1.4 * speedMult * dt, -1.54, 1.54);
      if (Math.abs(dz) > 1e-4) {
        if (this.localGroundState.active) {
          this.localEyeAglM = THREE.MathUtils.clamp(
            this.localEyeAglM + dz * 260 * speedMult * dt,
            2,
            1500
          );
        } else {
          const zStep = Math.max(90, this.eyeZoom * 1.1) * speedMult * dt;
          this.eyeZoom = THREE.MathUtils.clamp(
            this.eyeZoom - dz * zStep,
            0,
            EarthEngine.MAX_EYE_ZOOM
          );
        }
      }
      return;
    }

    const off = this._v3.copy(this.camera.position).sub(this.controls.target);
    if (off.lengthSq() < 1e-4) off.set(0, 1000, 1);
    this._sph.setFromVector3(off);
    this._sph.theta -= dx * 1.95 * speedMult * dt;
    this._sph.phi = THREE.MathUtils.clamp(
      this._sph.phi - dy * 1.55 * speedMult * dt,
      0.02,
      Math.PI - 0.02
    );
    if (Math.abs(dz) > 1e-4) {
      this._sph.radius = THREE.MathUtils.clamp(
        this._sph.radius * Math.exp(-dz * 1.65 * speedMult * dt),
        12,
        9500
      );
    }
    off.setFromSpherical(this._sph);
    this.camera.position.copy(this.controls.target).add(off);
    this.controls.update();
    this.emitSnapshot();
  }

  private getCamRotDeg(): number {
    if (this.eyeView) {
      return (((-this.yaw / RAD_DEG) % 360) + 360) % 360;
    }
    const off = this._v3.copy(this.camera.position).sub(this.controls.target);
    const deg = Math.atan2(off.x, off.z) / RAD_DEG;
    return ((deg % 360) + 360) % 360;
  }

  public setNow() {
    this.simT = Date.now();
    this.emitSnapshot();
  }

  public setDayOfYear(doy: number) {
    const tod = ((this.simT % 864e5) + 864e5) % 864e5;
    const yr = new Date(this.simT).getUTCFullYear();
    this.simT = utcYearStartMs(yr) + (doy - 1) * 864e5 + tod;
    this.emitSnapshot();
  }

  public setSeason(season: 'mar' | 'jun' | 'sep' | 'dec') {
    const map: Record<'mar' | 'jun' | 'sep' | 'dec', [number, number]> = {
      mar: [2, 20],
      jun: [5, 21],
      sep: [8, 22],
      dec: [11, 21],
    };
    const [m, d] = map[season];
    const tod = ((this.simT % 864e5) + 864e5) % 864e5;
    this.simT = Date.UTC(new Date(this.simT).getUTCFullYear(), m, d) + tod;
    this.emitSnapshot();
  }

  private setSimDate(m: number, d: number, h: number) {
    this.simT = Date.UTC(new Date(this.simT).getUTCFullYear(), m, d, h);
    this.anaMode = false;
    this.moonAnaMode = false;
  }

  private getStationCoords(station: VisionDomeStationId): {
    lat: number;
    lon: number;
    label: string;
  } {
    return station === 'puntaArenas'
      ? { lat: PUNTA_ARENAS_LAT, lon: PUNTA_ARENAS_LON, label: 'Punta Arenas' }
      : { lat: UNION_GLACIER_LAT, lon: UNION_GLACIER_LON, label: 'Union Glacier Camp' };
  }

  private frameTfeStation(
    lat: number,
    lon: number,
    station: VisionDomeStationId,
    eyeView?: boolean
  ) {
    if (eyeView !== undefined) {
      if (eyeView && !this.eyeView) this.toggleEyeView(true);
      else if (!eyeView && this.eyeView) this.toggleEyeView(false);
    }
    if (this.eyeView) {
      this.obs.agl = 0;
      this.eyeZoom = 20;
      this.applyObserver();
      const a0 = astro(this.simT);
      const sa = azAlt(lat, lon, a0.sLat, a0.sLon);
      const dv = this.skyDir(sa.az, Math.max(-6, sa.alt));
      this.yaw = Math.atan2(-dv.x, -dv.z);
      this.pitch = THREE.MathUtils.clamp(Math.max(-6, sa.alt) * RAD_DEG, -1.4, 1.4);
      return;
    }
    const m = this.leuchtturm.group.position.clone();
    const rLen = Math.hypot(m.x, m.z) || 1;
    const out = new THREE.Vector3(m.x / rLen, 0, m.z / rLen);
    const east = new THREE.Vector3(m.z / rLen, 0, -m.x / rLen);
    if (this.gTarget) {
      const targetDir = sphDir(lat, lon);
      this.goal = {
        pos:
          station === 'puntaArenas'
            ? targetDir.clone().multiplyScalar(540).add(new THREE.Vector3(85, -80, 95))
            : targetDir.clone().multiplyScalar(560).add(new THREE.Vector3(90, -120, 90)),
        tgt: targetDir.clone().multiplyScalar(280),
        n: 0,
      };
    } else {
      this.goal = {
        pos: m.clone().addScaledVector(out, -305).addScaledVector(east, 185).add(new THREE.Vector3(0, 275, 0)),
        tgt: m.clone().addScaledVector(out, 110).add(new THREE.Vector3(0, 22, 0)),
        n: 0,
      };
    }
  }

  public setTfeUnionMode(
    enabled: boolean,
    opts?: {
      eyeView?: boolean;
      utcIso?: string;
      station?: VisionDomeStationId;
      phase?: 'sunrise' | 'noon' | 'sunset' | 'midnight' | 'now';
    }
  ) {
    this.tfeUnionMode = enabled;
    if (enabled) {
      const station = opts?.station ?? this.tfeStationId ?? 'unionGlacier';
      this.tfeStationId = station;
      if (this.localGroundState.active) this.exitLocalGroundExplorer();
      this.stopRide();
      if (this.flightSystem.getStateSnapshot((lon, lat) => this.hAt(lon, lat)).cockpitView) {
        this.flightSystem.setCockpitView(false);
      }
      if (this.issSystem.getSnapshot(this.simT).cockpitView) {
        this.issSystem.setCockpitView(false);
      }
      if (this.mode === 'magneticOnly') this.setMode('terrain');
      this.animateFlipTo(0);
      this.layers.sunMoon = true;
      this.layers.dayNight = true;
      this.layers.sunTrack = true;
      this.layers.visionDome = true;
      this.layers.secondSunCusp = station === 'unionGlacier';
      this.layers.kobayashiOuter = true;
      this.layers.antarcticaPins = true;
      this.selectedAntarcticaStationId = station === 'unionGlacier' ? 'union-glacier' : null;
      this.uniforms.uDN.value = 1;
      this.anaMode = false;
      this.moonAnaMode = false;

      const coords = this.getStationCoords(station);
      if (opts?.utcIso) {
        this.simT = Date.parse(opts.utcIso);
      } else if (station === 'unionGlacier' && !opts?.phase) {
        this.simT = TFE_EVENT_UTC_MS;
      } else if (opts?.phase && opts.phase !== 'now') {
        const ev = findStationSolarEvents(coords.lat, coords.lon, this.simT);
        if (opts.phase === 'sunrise') {
          this.simT = ev.sunriseUtcMs ?? ev.solarNoonUtcMs;
        } else if (opts.phase === 'sunset') {
          this.simT = ev.sunsetUtcMs ?? ev.solarNoonUtcMs;
        } else if (opts.phase === 'midnight') {
          this.simT = ev.solarMidnightUtcMs;
        } else {
          this.simT = ev.solarNoonUtcMs;
        }
      }

      this.tfeLastRingKey = '';
      this.tfeShadowCacheKey = '';
      this.setObserver(coords.lon, coords.lat, null, coords.label);
      this.activeEclipseId = null;
      this.activePresetLabel =
        station === 'puntaArenas'
          ? 'Punta Arenas Atmospheric Vision Dome'
          : 'Union Glacier TFE Dec 14 Anniversary';
      this.frameTfeStation(coords.lat, coords.lon, station, opts?.eyeView);
    } else {
      this.stripDaylightForStars = false;
    }
    this.emitSnapshot();
  }

  public activateVisionDomeStation(
    station: VisionDomeStationId,
    opts?: {
      phase?: 'sunrise' | 'noon' | 'sunset' | 'midnight' | 'now';
      datePreset?: 'today' | 'equinox' | 'dec14' | 'solstice';
      eyeView?: boolean;
    }
  ) {
    const yr = new Date(this.simT).getUTCFullYear();
    let utcIso: string | undefined;
    if (opts?.datePreset === 'dec14') {
      utcIso = new Date(TFE_EVENT_UTC_MS).toISOString();
    } else if (opts?.datePreset === 'equinox') {
      utcIso = new Date(Date.UTC(yr, 2, 20, 15, 0, 0)).toISOString();
    } else if (opts?.datePreset === 'solstice') {
      utcIso = new Date(Date.UTC(yr, 11, 21, 15, 0, 0)).toISOString();
    } else if (opts?.datePreset === 'today') {
      utcIso = new Date(Date.now()).toISOString();
    }
    if (utcIso) this.simT = Date.parse(utcIso);

    const defaultPhase =
      opts?.phase ?? (station === 'puntaArenas' ? 'sunrise' : opts?.datePreset ? 'now' : undefined);
    this.setTfeUnionMode(true, {
      station,
      eyeView: opts?.eyeView,
      phase: defaultPhase,
    });
  }

  public jumpTfePhase(
    phase: 'sunrise' | 'noon' | 'sunset' | 'midnight',
    datePreset?: 'today' | 'equinox' | 'dec14' | 'solstice'
  ) {
    this.tfeUnionMode = true;
    this.layers.visionDome = true;
    this.anaMode = false;
    this.moonAnaMode = false;
    if (datePreset === 'dec14') {
      this.simT = TFE_EVENT_UTC_MS;
    } else if (datePreset === 'equinox') {
      this.simT = Date.UTC(new Date(this.simT).getUTCFullYear(), 2, 20, 15, 0, 0);
    } else if (datePreset === 'solstice') {
      this.simT = Date.UTC(new Date(this.simT).getUTCFullYear(), 11, 21, 15, 0, 0);
    } else if (datePreset === 'today') {
      this.simT = Date.now();
    }

    const coords = this.getStationCoords(this.tfeStationId);
    const ev = findStationSolarEvents(coords.lat, coords.lon, this.simT);
    if (phase === 'sunrise') this.simT = ev.sunriseUtcMs ?? ev.solarNoonUtcMs;
    else if (phase === 'sunset') this.simT = ev.sunsetUtcMs ?? ev.solarNoonUtcMs;
    else if (phase === 'midnight') this.simT = ev.solarMidnightUtcMs;
    else this.simT = ev.solarNoonUtcMs;

    this.speed = 0;
    this.speedValue = '0';
    this.tfeLastRingKey = '';
    this.tfeShadowCacheKey = '';
    this.setObserver(coords.lon, coords.lat, null, coords.label);
    const phaseLabel =
      phase === 'sunrise'
        ? 'Sunrise'
        : phase === 'sunset'
          ? 'Sunset'
          : phase === 'midnight'
            ? 'Solar Midnight'
            : 'Solar Noon';
    this.activePresetLabel = `${coords.label} · ${phaseLabel}`;
    if (this.eyeView) {
      const a0 = astro(this.simT);
      const sa = azAlt(coords.lat, coords.lon, a0.sLat, a0.sLon);
      const dv = this.skyDir(sa.az, Math.max(-6, sa.alt));
      this.yaw = Math.atan2(-dv.x, -dv.z);
      this.pitch = THREE.MathUtils.clamp(Math.max(-6, sa.alt) * RAD_DEG, -1.4, 1.4);
    }
    this.emitSnapshot();
  }

  public setStripDaylightForStars(enabled: boolean) {
    this.stripDaylightForStars = enabled;
    if (enabled) {
      this.layers.constellations = true;
      this.layers.sunMoon = true;
    }
    this.emitSnapshot();
  }

  public setDomeParams(opts: {
    height?: number;
    convexity?: number;
    shape?: FirmamentShapeMode;
    waterIor?: number;
    shellThickness?: number;
  }) {
    if (typeof opts.height === 'number' && Number.isFinite(opts.height)) {
      this.domeHeight = THREE.MathUtils.clamp(opts.height, MIN_DOME_HEIGHT, MAX_DOME_HEIGHT);
    }
    if (typeof opts.convexity === 'number' && Number.isFinite(opts.convexity)) {
      this.domeConvexity = THREE.MathUtils.clamp(
        opts.convexity,
        MIN_DOME_CONVEXITY,
        MAX_DOME_CONVEXITY
      );
    }
    if (opts.shape === 'waterSphere' || opts.shape === 'upperCap') {
      this.firmamentShape = opts.shape;
    }
    if (typeof opts.waterIor === 'number' && Number.isFinite(opts.waterIor)) {
      this.firmamentWaterIor = THREE.MathUtils.clamp(
        opts.waterIor,
        MIN_WATER_IOR,
        MAX_WATER_IOR
      );
    }
    if (typeof opts.shellThickness === 'number' && Number.isFinite(opts.shellThickness)) {
      this.firmamentShellThickness = THREE.MathUtils.clamp(
        opts.shellThickness,
        MIN_SHELL_THICKNESS,
        MAX_SHELL_THICKNESS
      );
    }
    this.tfeShadowCacheKey = '';
    this.emitSnapshot();
  }

  public focusWanderingStar(id: string) {
    const entry = this.wanderingStarsSystem.entries.find((e) => e.id === id);
    if (!entry) return;
    this.layers.wanderingStars = true;
    this.layers.kobayashiOuter = true;
    if (this.eyeView) {
      const dv = this.skyDir(entry.telemetry.obsAzDeg, Math.max(-18, entry.telemetry.obsAltDeg));
      this.yaw = Math.atan2(-dv.x, -dv.z);
      this.pitch = Math.asin(Math.max(-0.95, Math.min(0.95, dv.y)));
      this.activePresetLabel = `Sky Sightline · ${entry.telemetry.symbol} ${entry.telemetry.name}`;
      this.emitSnapshot();
      return;
    }
    const wp = entry.worldPos.clone().applyMatrix4(this.disk.matrixWorld);
    const radialDir = wp.clone().normalize();
    const camPos = wp.clone().addScaledVector(radialDir, 1180).add(new THREE.Vector3(0, 320, 0));
    const tgtPos = wp.clone().multiplyScalar(0.55);
    this.goal = { pos: camPos, tgt: tgtPos, n: 0 };
    this.activePresetLabel = `Firmament Shell · ${entry.telemetry.symbol} ${entry.telemetry.name}`;
    this.emitSnapshot();
  }

  public jumpTfeCheckpoint(utcHour: 0 | 6 | 12 | 18, solsticeDec21 = false) {
    this.tfeUnionMode = true;
    this.layers.visionDome = true;
    this.anaMode = false;
    this.moonAnaMode = false;
    this.simT = Date.UTC(2024, 11, solsticeDec21 ? 21 : 14, utcHour, 0, 0);
    this.speed = 0;
    this.speedValue = '0';
    this.tfeLastRingKey = '';
    this.tfeShadowCacheKey = '';
    const coords = this.getStationCoords(this.tfeStationId);
    this.setObserver(coords.lon, coords.lat, null, coords.label);
    this.activePresetLabel = solsticeDec21
      ? `${coords.label} Dec 21 Solstice (${String(utcHour).padStart(2, '0')}:00 UTC)`
      : `${coords.label} Dec 14 (${String(utcHour).padStart(2, '0')}:00 UTC)`;
    if (this.eyeView) {
      const a0 = astro(this.simT);
      const sa = azAlt(coords.lat, coords.lon, a0.sLat, a0.sLon);
      const dv = this.skyDir(sa.az, Math.max(-6, sa.alt));
      this.yaw = Math.atan2(-dv.x, -dv.z);
      this.pitch = THREE.MathUtils.clamp(Math.max(-6, sa.alt) * RAD_DEG, -1.4, 1.4);
    }
    this.emitSnapshot();
  }

  public focusAntarcticaOverview(enablePins = true) {
    if (this.localGroundState.active) this.exitLocalGroundExplorer(true);
    this.stopRide();
    if (this.mode === 'magneticOnly') this.setMode('terrain');
    if (this.eyeView) this.toggleEyeView(false, true);
    this.animateFlipTo(0);
    if (enablePins) {
      this.layers.antarcticaPins = true;
    }
    if (this.gTarget > 0.5) {
      this.goal = {
        pos: new THREE.Vector3(0, -680, 440),
        tgt: new THREE.Vector3(0, -255, 0),
        n: 0,
      };
    } else {
      this.goal = {
        pos: new THREE.Vector3(0, 1480, 2120),
        tgt: new THREE.Vector3(0, 10, 0),
        n: 0,
      };
    }
    this.activePresetLabel = 'Antarctica Stations Overview (34 Bases)';
    this.emitSnapshot();
  }

  public selectAntarcticaStation(
    stationId: string,
    opts?: { eyeView?: boolean; frameCamera?: boolean }
  ) {
    const station = ANTARCTICA_STATIONS.find((s) => s.id === stationId);
    if (!station) return;
    if (this.localGroundState.active) this.exitLocalGroundExplorer(true);
    this.stopRide();
    if (this.mode === 'magneticOnly') this.setMode('terrain');
    this.animateFlipTo(0);

    this.selectedAntarcticaStationId = station.id;
    this.layers.antarcticaPins = true;
    this.setObserver(station.lon, station.lat, null, station.shortName);
    this.activePresetLabel = `${station.flag} ${station.shortName} · ${station.country}`;

    if (opts?.eyeView) {
      if (!this.eyeView) this.toggleEyeView(true);
      this.obs.agl = 0;
      this.eyeZoom = 20;
      this.applyObserver();
      const a0 = astro(this.simT);
      const sa = azAlt(station.lat, station.lon, a0.sLat, a0.sLon);
      const dv = this.skyDir(sa.az, Math.max(4, sa.alt));
      this.yaw = Math.atan2(-dv.x, -dv.z);
      this.pitch = THREE.MathUtils.clamp(sa.alt * RAD_DEG, -1.35, 1.35);
    } else if (opts?.frameCamera !== false) {
      if (this.eyeView) this.toggleEyeView(false, true);
      const m = this.leuchtturm.group.position.clone();
      if (this.gTarget > 0.5) {
        const dir = sphDir(station.lat, station.lon);
        const east = new THREE.Vector3(-dir.z, 0, dir.x).normalize();
        this.goal = {
          pos: dir.clone().multiplyScalar(510).addScaledVector(east, 110).add(new THREE.Vector3(0, -140, 0)),
          tgt: dir.clone().multiplyScalar(295),
          n: 0,
        };
      } else {
        const rLen = Math.hypot(m.x, m.z) || 1;
        const radial = new THREE.Vector3(m.x / rLen, 0, m.z / rLen);
        const east = new THREE.Vector3(m.z / rLen, 0, -m.x / rLen);
        this.goal = {
          pos: m.clone().addScaledVector(radial, -210).addScaledVector(east, 140).add(new THREE.Vector3(0, 230, 0)),
          tgt: m.clone().add(new THREE.Vector3(0, 14, 0)),
          n: 0,
        };
      }
    }
    this.emitSnapshot();
  }

  public startRide(mode: Exclude<RideSpeedMode, null>) {
    if (this.gTarget) this.toggleGlobe(false);
    if (this.eyeView) this.toggleEyeView(false);
    if (this.flightSystem.getStateSnapshot((lon, lat) => this.hAt(lon, lat)).cockpitView) {
      this.flightSystem.setCockpitView(false);
      this.camera.up.set(0, 1, 0);
      this.camera.fov = 50;
      this.camera.updateProjectionMatrix();
    }
    if (this.issSystem.getSnapshot(this.simT).cockpitView) {
      this.issSystem.setCockpitView(false);
      this.camera.up.set(0, 1, 0);
      this.camera.fov = 50;
      this.camera.updateProjectionMatrix();
    }
    this.animateFlipTo(0);
    this.goal = null;
    this.ride = mode;
    this.controls.enabled = false;
    if (mode === 'ana') {
      this.setSpeed('ana');
    } else if (mode === 'real') {
      this.setSpeed('1');
    } else {
      this.setSpeed('2880');
    }
    this.emitSnapshot();
  }

  public stopRide() {
    if (!this.ride) return;
    this.ride = null;
    if (!this.eyeView) this.controls.enabled = true;
    this.emitSnapshot();
  }

  private ensureLidarPatchForObserver() {
    const g = this.obsGeo();
    const near = LIDAR_ARCHAEOLOGY_SITES.find(
      (s) => Math.hypot(s.lat - g.lat, s.lon - g.lon) < 0.45
    );
    if (near && this.lidarPatchSiteId !== near.id) {
      void this.loadLidarSitePatch(near);
    }
  }

  private async loadLidarSitePatchById(siteId: string) {
    const site = LIDAR_ARCHAEOLOGY_SITES.find((s) => s.id === siteId);
    if (site) await this.loadLidarSitePatch(site);
  }

  private async loadLidarSitePatch(site: LidarArchaeologySite) {
    const seq = ++this.lidarPatchReqSeq;
    try {
      const scan = await fetchNasaLidarTileScan(site.lat, site.lon, 11);
      if (this.disposed || seq !== this.lidarPatchReqSeq) return;

      if (this.lidarPatchMesh) {
        this.lidarPatchGroup.remove(this.lidarPatchMesh);
        this.lidarPatchMesh.geometry.dispose();
        (this.lidarPatchMesh.material as THREE.Material).dispose();
        this.lidarPatchMesh = null;
      }

      const segs = 95;
      const size = 34;
      const geo = new THREE.PlaneGeometry(size, size, segs, segs);
      geo.rotateX(-Math.PI / 2);

      const pos = geo.attributes.position as THREE.BufferAttribute;
      const colors = new Float32Array(pos.count * 3);
      const W = 256;
      const halfSpanPx = 28;
      const minRel = -120;
      const maxRel = 240;
      const vScale = Math.max(0.015, this.uniforms.uHS.value * 1.15);

      const sampleElev = (px: number, py: number): number => {
        const cx = THREE.MathUtils.clamp(px, 0, W - 1.001);
        const cy = THREE.MathUtils.clamp(py, 0, W - 1.001);
        const x0 = Math.floor(cx);
        const y0 = Math.floor(cy);
        const tx = cx - x0;
        const ty = cy - y0;
        const g00 = scan.elev[y0 * W + x0];
        const g10 = scan.elev[y0 * W + x0 + 1];
        const g01 = scan.elev[(y0 + 1) * W + x0];
        const g11 = scan.elev[(y0 + 1) * W + x0 + 1];
        return (g00 * (1 - tx) + g10 * tx) * (1 - ty) + (g01 * (1 - tx) + g11 * tx) * ty;
      };

      const sstep = (a: number, b: number, x: number) => {
        const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1);
        return t * t * (3 - 2 * t);
      };

      for (let i = 0; i < pos.count; i++) {
        const vx = pos.getX(i);
        const vz = pos.getZ(i);
        const nx = vx / (size * 0.5);
        const nz = vz / (size * 0.5);
        const rad = Math.hypot(nx, nz);
        const feather = 1 - sstep(0.68, 1.0, rad);

        const px = scan.localPxX + nx * halfSpanPx;
        const py = scan.localPxY + nz * halfSpanPx;
        const hSample = sampleElev(px, py);
        const hSmooth =
          (sampleElev(px - 3, py) +
            sampleElev(px + 3, py) +
            sampleElev(px, py - 3) +
            sampleElev(px, py + 3)) *
          0.25;
        const lrm = hSample - hSmooth;
        const rel = THREE.MathUtils.clamp(hSample - scan.centerAlt, minRel, maxRel);

        pos.setY(i, (rel * feather + 2) * vScale * 0.65 + (lrm * 0.035 + 0.16) * feather);

        const hNorm = THREE.MathUtils.clamp((rel + 60) / 220, 0, 1);
        const ridge = THREE.MathUtils.clamp(lrm / 28, 0, 1);
        const rC = (0.04 + 0.14 * hNorm + 0.72 * Math.pow(ridge, 1.5)) * feather + 0.04 * (1 - feather);
        const gC = (0.18 + 0.52 * hNorm + 0.44 * ridge) * feather + 0.18 * (1 - feather);
        const bC = (0.28 + 0.58 * hNorm + 0.35 * ridge) * feather + 0.28 * (1 - feather);

        colors[i * 3] = Math.min(1, rC);
        colors[i * 3 + 1] = Math.min(1, gC);
        colors[i * 3 + 2] = Math.min(1, bC);
      }

      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      geo.computeVertexNormals();

      const mat = new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.62,
        metalness: 0.08,
        side: THREE.DoubleSide,
      });

      this.lidarPatchMesh = new THREE.Mesh(geo, mat);
      this.lidarPatchMesh.userData.lat = site.lat;
      this.lidarPatchMesh.userData.lon = site.lon;
      this.lidarPatchMesh.userData.alt = site.alt;
      this.lidarPatchGroup.add(this.lidarPatchMesh);
      this.lidarPatchSiteId = site.id;
      this.lidarPatchGroup.visible = this.mode === 'lidarXray';
    } catch {
      // Fail quietly if remote Terrarium DEM is unreachable
    }
  }

  public goToPlace(placeId: string) {
    if (this.localGroundState.active) {
      const itemTarget = this.labelItems.find((i) => i.entry.id === placeId);
      if (itemTarget && itemTarget.entry.type !== 'tr') {
        void this.enterLocalGroundExplorer(
          itemTarget.entry.lat,
          itemTarget.entry.lon,
          itemTarget.entry.name
        );
        return;
      }
      this.exitLocalGroundExplorer();
    }
    const item = this.labelItems.find((i) => i.entry.id === placeId);
    if (!item) return;
    const e = item.entry;
    this.stopRide();
    this.goal = null;
    if (this.flightSystem.getStateSnapshot((lon, lat) => this.hAt(lon, lat)).cockpitView) {
      this.flightSystem.setCockpitView(false);
    }
    if (this.yachtSystem.getStateSnapshot().bowView) {
      this.yachtSystem.setBowView(false);
    }
    if (this.issSystem.getSnapshot(this.simT).cockpitView) {
      this.issSystem.setCockpitView(false);
    }

    if (e.name.includes('CERN LHC')) {
      if (!this.cernActive) {
        this.cernMode = 'oneRing';
        this.magSystem.setCernMode('oneRing');
      }
      this.cernActive = true;
      this.magSystem.setCernActive(true);
    }

    if (e.type === 'lidar') {
      void this.loadLidarSitePatchById(e.id);
    }

    if (e.type === 'city' && this.layers.weatherClouds) {
      if (this.weatherSystem.getSnapshot().status === 'idle') {
        void this.weatherSystem.refreshLiveWeather();
      }
      this.weatherSystem.focusCityLiveWeather(e.name, e.category, e.lat, e.lon);
    }

    // Ocean trenches remain on underside seabed inspection (keeping Lighthouse explore if active)
    if (e.type === 'tr') {
      const wasEyeView = this.eyeView;
      this.animateFlipTo(!this.gTarget ? 180 : 0);
      this.setObserver(e.lon, e.lat, e.realAlt, e.name);
      this.activePresetLabel = e.name;
      if (wasEyeView) {
        this.obs.agl = 0;
        this.eyeZoom = Math.max(28, this.eyeZoom);
        this.applyObserver();
        this.emitSnapshot();
        return;
      }
      const L = item.p;
      const targetRad = this.flipTargetDeg * RAD_DEG;
      const P = L.clone().applyEuler(
        new THREE.Euler(
          this.flipAxis === 'x' ? targetRad : 0,
          0,
          this.flipAxis === 'z' ? targetRad : 0
        )
      );
      if (this.gTarget) {
        this.goal = {
          pos: L.clone().add(L.clone().normalize().multiplyScalar(320)),
          tgt: L.clone(),
          n: 0,
        };
      } else {
        this.goal = { pos: P.clone().add(new THREE.Vector3(0, 240, 310)), tgt: P, n: 0 };
      }
      this.emitSnapshot();
      return;
    }

    // Cities, mountain peaks, LiDAR sites, and landscapes (including Antarctica): jump straight into Eye View with Lighthouse NPC ahead
    const wasEyeView = this.eyeView;
    if (!wasEyeView || this.isUnderside(this.flipTargetDeg)) {
      this.animateFlipTo(0);
    }
    this.eyeView = true;
    this.controls.enabled = false;
    this.camera.fov = 64;
    this.camera.near = 0.25;
    this.camera.updateProjectionMatrix();

    if (!wasEyeView) {
      this.obs.agl = e.type === 'lidar' ? 220 : 1000;
      this.eyeZoom = 28;
      this.yaw = 0.25;
      this.pitch = -0.07;
    } else {
      this.eyeZoom = Math.max(22, this.eyeZoom);
    }

    this.setObserver(e.lon, e.lat, e.realAlt, e.name);
    this.activePresetLabel = e.name;
    this.emitSnapshot();
  }

  public applyPreset(name: string) {
    if (name === 'localGroundHd') {
      void this.enterLocalGroundExplorer();
      return;
    }
    if (name === 'seasonsEurasia') {
      this.setMode('seasons');
      return;
    }
    if (this.localGroundState.active) {
      this.exitLocalGroundExplorer();
    }
    this.stopRide();
    if (name !== 'union' && name !== 'unioneye') {
      this.tfeUnionMode = false;
      this.stripDaylightForStars = false;
    }
    const isGlobeAntarcticaPreset =
      name === 'antarcticaGlobe' ||
      name === 'transantarcticGlobe' ||
      name === 'domePlateauGlobe' ||
      name === 'rossMcMurdoGlobe' ||
      name === 'queenMaudGlobe';
    if (!isGlobeAntarcticaPreset && this.gTarget) this.toggleGlobe(false);
    if (this.eyeView) this.toggleEyeView(false);
    if (this.flightSystem.getStateSnapshot((lon, lat) => this.hAt(lon, lat)).cockpitView) {
      this.flightSystem.setCockpitView(false);
      this.camera.up.set(0, 1, 0);
      this.camera.fov = 50;
      this.camera.updateProjectionMatrix();
      this.controls.enabled = true;
    }
    if (this.issSystem.getSnapshot(this.simT).cockpitView) {
      this.issSystem.setCockpitView(false);
      this.camera.up.set(0, 1, 0);
      this.camera.fov = 50;
      this.camera.updateProjectionMatrix();
      this.controls.enabled = true;
    }

    const V = THREE.Vector3;
    const view45 = () => {
      this.goal = { pos: new V(0, 1400, 1400), tgt: new V(0, 0, 0), n: 0 };
    };

    const focusGeo = (lon: number, lat: number, alt: number | null, camOffset: THREE.Vector3, flipped = false) => {
      const targetDeg = flipped ? 180 : 0;
      this.animateFlipTo(targetDeg);
      this.setObserver(lon, lat, alt);
      const s = ((90 - lat) / 180) * DISK_RAD;
      const h = (alt ?? this.hAt(lon, lat)) * this.uniforms.uHS.value;
      const L = morphPos(s, lon, h, this.gK, this.gY);
      const targetRad = targetDeg * RAD_DEG;
      const P = L.clone().applyEuler(
        new THREE.Euler(
          this.flipAxis === 'x' ? targetRad : 0,
          0,
          this.flipAxis === 'z' ? targetRad : 0
        )
      );
      this.goal = { pos: P.clone().add(camOffset), tgt: P, n: 0 };
    };

    const focusGlobeAntarctica = (lon: number, lat: number, alt: number | null, camDist: number, exag = 90) => {
      this.activeEclipseId = null;
      this.setMode('terrain');
      this.animateFlipTo(0);
      this.setSimDate(11, 21, 12);
      if (!this.gTarget) this.toggleGlobe(true);
      this.setExaggeration(exag);
      this.setObserver(lon, lat, alt);
      const dir = sphDir(lat, lon);
      const tangent = new V().crossVectors(dir, new V(0, 0, 1));
      if (tangent.lengthSq() < 0.01) tangent.set(1, 0, 0);
      tangent.normalize();
      const side = new V().crossVectors(dir, tangent).normalize();
      const pos =
        lat < -87
          ? new V(70, -camDist, 230)
          : dir.clone().multiplyScalar(camDist).addScaledVector(tangent, 120).addScaledVector(side, 70);
      const tgt = dir.clone().multiplyScalar(lat < -87 ? 170 : 210);
      this.goal = { pos, tgt, n: -80 };
    };

    switch (name) {
      case 'himalaya':
        this.activeEclipseId = null;
        this.setMode('terrain');
        this.setExaggeration(500);
        focusGeo(86.925, 27.988, 8849, new V(0, 210, 290));
        this.activePresetLabel = 'Himalaya & Tibetan Roof';
        break;
      case 'alps':
        this.activeEclipseId = null;
        this.setMode('terrain');
        this.setExaggeration(460);
        focusGeo(6.865, 45.833, 4808, new V(0, 165, 230));
        this.activePresetLabel = 'European Alps & Mont Blanc';
        break;
      case 'rockies':
        this.activeEclipseId = null;
        this.setMode('terrain');
        this.setExaggeration(460);
        focusGeo(-111.5, 36.2, 2200, new V(0, 190, 260));
        this.activePresetLabel = 'Rockies & Colorado Plateau';
        break;
      case 'andes':
        this.activeEclipseId = null;
        this.setMode('terrain');
        this.setExaggeration(480);
        focusGeo(-70.011, -32.653, 6961, new V(0, 220, 290));
        this.activePresetLabel = 'Patagonian Andes & Fjords';
        break;
      case 'rift':
        this.activeEclipseId = null;
        this.setMode('terrain');
        this.setExaggeration(460);
        focusGeo(37.356, -3.067, 5895, new V(0, 200, 265));
        this.activePresetLabel = 'East African Rift & Kilimanjaro';
        break;
      case 'japan':
        this.activeEclipseId = null;
        this.setMode('terrain');
        this.setExaggeration(480);
        focusGeo(138.73, 35.36, 3776, new V(0, 185, 250));
        this.activePresetLabel = 'Japan Arc & Pacific Rim';
        break;
      case 'abyssOverview':
        this.activeEclipseId = null;
        this.setMode('bathymetry');
        this.animateFlipTo(0);
        this.setExaggeration(500);
        view45();
        this.activePresetLabel = 'Sea Depths Topographic View';
        break;
      case 'mariana':
        this.activeEclipseId = null;
        this.setMode('bathymetry');
        this.setExaggeration(500);
        focusGeo(142.2, 11.37, -10935, new V(0, 240, 320), true);
        this.activePresetLabel = 'Mariana Abyss (Underside)';
        break;
      case 'tongaKermadec':
        this.activeEclipseId = null;
        this.setMode('bathymetry');
        this.setExaggeration(500);
        focusGeo(-174.72, -23.26, -10882, new V(0, 230, 320), false);
        this.activePresetLabel = 'Tonga & Kermadec Trenches';
        break;
      case 'puertoRico':
        this.activeEclipseId = null;
        this.setMode('bathymetry');
        this.setExaggeration(500);
        focusGeo(-66.5, 19.6, -8376, new V(0, 220, 300), false);
        this.activePresetLabel = 'Puerto Rico & Atlantic Abyss';
        break;
      case 'midatlantic':
        this.activeEclipseId = null;
        this.setMode('bathymetry');
        this.setExaggeration(450);
        focusGeo(-24.0, 56.0, -2500, new V(0, 260, 340), true);
        this.activePresetLabel = 'Mid-Atlantic & Iceland Ridge';
        break;
      case 'slopeTectonic':
        this.activeEclipseId = null;
        this.setMode('reliefSlope');
        this.animateFlipTo(0);
        this.setExaggeration(460);
        view45();
        this.activePresetLabel = 'Tectonic Scarps & Slope Relief';
        break;
      case 'disk':
        this.activeEclipseId = null;
        this.setMode('terrain');
        this.animateFlipTo(0);
        this.setExaggeration(500);
        view45();
        this.activePresetLabel = 'Flat Disk 45° Overview';
        break;
      case 'depths':
        this.activeEclipseId = null;
        this.setMode('bathymetry');
        this.animateFlipTo(180);
        this.setExaggeration(500);
        view45();
        this.activePresetLabel = 'Ocean Depths (Flipped 45°)';
        break;
      case 'magonly':
        this.activeEclipseId = null;
        this.setMode('magneticOnly');
        this.animateFlipTo(0);
        this.setExaggeration(160);
        this.goal = { pos: new V(0, 1080, 2450), tgt: new V(0, 0, 0), n: 0 };
        this.activePresetLabel = 'Magnetic Field Only';
        break;
      case 'magBigApple':
        this.activeEclipseId = null;
        this.setCernActive(false);
        this.setMagneticPreset('planeOfInertia');
        this.setMode('magneticOnly');
        this.animateFlipTo(0);
        this.setExaggeration(140);
        // Side-angle ~30,000 km (~1500+ units) perspective revealing the flat disk as the equatorial Plane of Inertia inside The Big Apple torus
        this.goal = { pos: new V(0, 620, 1880), tgt: new V(0, 0, 0), n: 0 };
        this.activePresetLabel = 'The Big Apple · Plane of Inertia';
        break;
      case 'auroraArctic':
        this.activeEclipseId = null;
        this.setMode('terrain');
        this.animateFlipTo(0);
        this.setExaggeration(240);
        this.layers.aurora = true;
        this.layers.dayNight = true;
        this.uniforms.uDN.value = 1;
        this.setSimDate(11, 21, 0);
        this.setObserver(-18.5, 65.0, null);
        this.goal = { pos: new V(0, 390, 520), tgt: new V(0, 20, -140), n: 0 };
        this.activePresetLabel = 'Northern Lights · Arctic Oval';
        break;
      case 'magFourPole':
        this.activeEclipseId = null;
        this.setCernActive(false);
        this.setMagneticPreset('fourPoleDielectric');
        this.setMode('magneticOnly');
        this.animateFlipTo(0);
        this.setExaggeration(140);
        this.goal = { pos: new V(0, 1020, 2240), tgt: new V(0, -40, 0), n: 0 };
        this.activePresetLabel = '4-Magnet 90° Dielectric Funnel';
        break;
      case 'cernLhc':
        this.activeEclipseId = null;
        this.setMode('terrain');
        this.animateFlipTo(0);
        this.setExaggeration(240);
        this.setCernMode('oneRing');
        focusGeo(6.0557, 46.233, 430, new V(22, 165, 225));
        this.activePresetLabel = 'CERN Large Hadron Collider (1-Ring)';
        break;
      case 'lidarXrayMaya':
        this.activeEclipseId = null;
        this.setMode('lidarXray');
        this.setExaggeration(460);
        focusGeo(-89.6237, 17.222, 280, new V(0, 110, 155));
        void this.loadLidarSitePatchById('lidar-tikal-mirador');
        this.activePresetLabel = 'NASA LiDAR X-Ray · Petén/Caracol';
        break;
      case 'lidarXrayAmazon':
        this.activeEclipseId = null;
        this.setMode('lidarXray');
        this.setExaggeration(480);
        focusGeo(-78.121, -2.288, 1180, new V(0, 115, 165));
        void this.loadLidarSitePatchById('lidar-upano');
        this.activePresetLabel = 'NASA LiDAR X-Ray · Upano Amazon';
        break;
      case 'sight':
        this.activeEclipseId = null;
        this.setMode('sight');
        this.animateFlipTo(0);
        this.setExaggeration(500);
        this.setObserver(86.925, 27.988, 8849);
        {
          const m = this.leuchtturm.group.position.clone();
          this.goal = { pos: m.clone().add(new V(0, 480, 820)), tgt: m, n: 0 };
        }
        this.activePresetLabel = 'Eye of Sight (Everest)';
        break;
      case 'infra':
        this.activeEclipseId = null;
        this.setBandStep(1000);
        this.setMode('infrared');
        this.animateFlipTo(0);
        this.setExaggeration(500);
        this.setObserver(16.37, 48.21, 3000);
        view45();
        this.activePresetLabel = 'Infrared Altitude Bands';
        break;
      case 'union':
      case 'unioneye':
        this.activeEclipseId = null;
        this.setMode('terrain');
        this.animateFlipTo(0);
        this.setExaggeration(110);
        this.layers.sunMoon = true;
        this.layers.dayNight = true;
        this.layers.sunTrack = true;
        this.layers.secondSunCusp = true;
        this.layers.kobayashiOuter = true;
        this.layers.antarcticaPins = true;
        this.selectedAntarcticaStationId = 'union-glacier';
        this.uniforms.uDN.value = 1;
        this.simT = TFE_EVENT_UTC_MS;
        this.anaMode = false;
        this.moonAnaMode = false;
        this.setSpeed('3600');
        this.tfeUnionMode = true;
        this.setObserver(UNION_GLACIER_LON, UNION_GLACIER_LAT, null, 'Union Glacier Camp');
        if (name === 'union') {
          const m = this.leuchtturm.group.position.clone();
          const rLen = Math.hypot(m.x, m.z) || 1;
          const u = new V(m.x / rLen, 0, m.z / rLen);
          const east = new V(m.z / rLen, 0, -m.x / rLen);
          this.goal = {
            pos: m.clone().addScaledVector(u, -310).addScaledVector(east, 185).add(new V(0, 290, 0)),
            tgt: m.clone().addScaledVector(u, 160).add(new V(0, 24, 0)),
            n: 0,
          };
          this.activePresetLabel = 'Union Glacier TFE Dec 14 Anniversary';
        } else {
          this.toggleEyeView(true);
          this.obs.agl = 0;
          this.eyeZoom = 20;
          this.applyObserver();
          const g = this.obsGeo();
          const a0 = astro(this.simT);
          const sa = azAlt(g.lat, g.lon, a0.sLat, a0.sLon);
          const dv = this.skyDir(sa.az, sa.alt);
          this.yaw = Math.atan2(-dv.x, -dv.z);
          this.pitch = Math.max(-1.4, Math.min(1.4, sa.alt * RAD_DEG));
          this.activePresetLabel = 'Union Glacier Sky (Eye View)';
        }
        break;
      case 'cupp':
        this.activeEclipseId = null;
        this.setMode('terrain');
        this.animateFlipTo(0);
        this.setExaggeration(200);
        this.setLayer('coffeeCup', true);
        this.setLayer('secondSunCusp', true);
        this.setSimDate(5, 21, 9);
        this.setSpeed('86400');
        this.setObserver(16.37, 48.21, null);
        view45();
        this.activePresetLabel = 'Coffee-Cup & 2nd Sun Cusp';
        break;
      case 'kobayashiOuter':
        this.activeEclipseId = null;
        this.setCernActive(false);
        this.setMode('terrain');
        this.animateFlipTo(0);
        this.setExaggeration(140);
        this.layers.kobayashiOuter = true;
        this.layers.secondSunCusp = true;
        this.layers.sunMoon = true;
        this.layers.dayNight = true;
        this.uniforms.uDN.value = 1;
        this.layers.magDots = true;
        this.layers.magLines = true;
        this.layers.magRings = true;
        this.setMagneticPreset('kobayashiOuterRing');
        this.goal = { pos: new V(0, 2050, 3250), tgt: new V(0, 0, 0), n: 0 };
        this.activePresetLabel = 'Kobayashi Outer 32 Lands · Ice & Cold 2nd Sun';
        break;
      case 'newMoonWindow': {
        this.activeEclipseId = null;
        this.setMode('terrain');
        this.animateFlipTo(0);
        this.setExaggeration(260);
        this.layers.sunMoon = true;
        this.layers.dayNight = true;
        this.uniforms.uDN.value = 1;
        this.anaMode = false;
        // Anchor Lighthouse on Mauna Kea (4,207 m clear Pacific horizon)
        const targetLon = -155.468;
        const targetLat = 19.82;
        this.setObserver(targetLon, targetLat, 4207);
        // Jump to ~1.25 days before nearest New Moon and rotate time of day so Sun is ~20 deg above western horizon
        let t = findLunarPhaseTime(this.simT, 0) - 1.25 * 864e5;
        const aPre = astro(t);
        const targetSubSunLon = targetLon - 62;
        const lonDelta = ((((aPre.sLon - targetSubSunLon) % 360) + 540) % 360) - 180;
        t += (lonDelta / 360) * 864e5;
        this.simT = t;
        this.speedValue = '3600';
        this.speed = 3600;
        const m = this.leuchtturm.group.position.clone();
        this.goal = {
          pos: m.clone().add(new V(-220, 260, 290)),
          tgt: m.clone().add(new V(-120, 140, 0)),
          n: 0,
        };
        this.activePresetLabel = 'New Moon Invisible Window';
        break;
      }
      case 'eclipse-2024':
        this.goToEclipseById('solar-2024-04-08');
        return;
      case 'eclipse-2026-solar':
        this.goToEclipseById('solar-2026-08-12');
        return;
      case 'eclipse-2027-luxor':
        this.goToEclipseById('solar-2027-08-02');
        return;
      case 'eclipse-2026-lunar':
        this.goToEclipseById('lunar-2026-03-03');
        return;
      case 'eclipse-2019-vienna-blood-moon':
        this.focusMoonFromObserver({
          utcIso: '2019-01-21T04:43:00Z',
          lat: 48.21,
          lon: 16.37,
          placeLabel: 'Vienna',
          fovDeg: 44,
          lookAtSky: true,
          target: 'moon',
        });
        return;
      case 'eclipse-2021-vienna-solar-ir':
        this.focusMoonFromObserver({
          utcIso: '2021-06-10T10:34:00Z',
          lat: 48.21,
          lon: 16.37,
          placeLabel: 'Vienna',
          fovDeg: 38,
          lookAtSky: true,
          target: 'sun',
        });
        return;
      case 'eclipse-2018-vienna-blood-moon':
        this.focusMoonFromObserver({
          utcIso: '2018-07-27T20:02:00Z',
          lat: 48.21,
          lon: 16.37,
          placeLabel: 'Vienna',
          fovDeg: 42,
          lookAtSky: true,
          target: 'moon',
        });
        return;
      case 'antarcticaGlobe':
        focusGlobeAntarctica(0.0, -89.8, 2835, 720, 85);
        this.activePresetLabel = 'Antarctica on the Globe';
        break;
      case 'transantarcticGlobe':
        focusGlobeAntarctica(-85.617, -78.525, 4892, 540, 105);
        this.activePresetLabel = 'Transantarctic Ridge (Globe)';
        break;
      case 'domePlateauGlobe':
        focusGlobeAntarctica(77.37, -80.37, 4093, 560, 100);
        this.activePresetLabel = 'Ice Domes A, C & Vostok (Globe)';
        break;
      case 'rossMcMurdoGlobe':
        focusGlobeAntarctica(166.67, -77.85, 3794, 530, 105);
        this.activePresetLabel = 'Ross Ice Shelf & Erebus (Globe)';
        break;
      case 'queenMaudGlobe':
        focusGlobeAntarctica(39.7, -77.32, 3810, 560, 100);
        this.activePresetLabel = 'Queen Maud & Troll (Globe)';
        break;
      case 'antarcticaFunnels':
        this.activeEclipseId = null;
        this.setCernActive(false);
        this.setMagneticPreset('fourPoleDielectric');
        this.setMode('magneticOnly');
        this.animateFlipTo(0);
        this.setExaggeration(150);
        this.setObserver(77.37, -80.37, 4093);
        this.goal = { pos: new V(0, 1020, 2240), tgt: new V(0, -40, 0), n: 0 };
        this.activePresetLabel = '4×90° Antarctic Station Funnels';
        break;
    }
    this.emitSnapshot();
  }

  public jumpToLunarPhase(targetElongDeg: number, offsetDays = 0, lookAtSky = false) {
    this.stopRide();
    this.activeEclipseId = null;
    if (this.mode === 'magneticOnly') this.setMode('terrain');
    this.layers.sunMoon = true;
    this.layers.dayNight = true;
    this.uniforms.uDN.value = 1;
    this.anaMode = false;

    const phaseT = findLunarPhaseTime(this.simT, targetElongDeg) + offsetDays * 864e5;
    // Adjust hour of day cleanly if Moon is currently far below Lighthouse horizon so user sees it above horizon
    const g = this.obsGeo();
    const aTmp = astro(phaseT);
    const mCheck = azAlt(g.lat, g.lon, aTmp.mLat, aTmp.mLon);
    let finalT = phaseT;
    if (mCheck.alt < 12) {
      const targetSubMoon = g.lon - 28;
      const lonShift = ((((aTmp.mLon - targetSubMoon) % 360) + 540) % 360) - 180;
      finalT += (lonShift / 360) * 864e5;
    }

    this.simT = finalT;
    this.speedValue = '1';
    this.speed = 1;
    const snapA = astro(finalT);
    this.activePresetLabel = `Lunar Phase · ${phaseName(snapA.k, snapA.waxing)}`;

    if (lookAtSky) {
      this.focusMoonFromObserver({ fovDeg: 48, lookAtSky: true });
      return;
    } else if (this.eyeView) {
      this.disk.updateMatrixWorld();
      gpos(snapA.mLon, snapA.mLat, HMOON, this._moonPos);
      if (this.gm > 1e-4) {
        const dm = sphDir(snapA.mLat, snapA.mLon, this._dm).applyQuaternion(this.disk.quaternion);
        const sstep = (a0: number, b0: number, x: number) => {
          const t = Math.max(0, Math.min(1, (x - a0) / (b0 - a0)));
          return t * t * (3 - 2 * t);
        };
        const fm = sstep(0.55, 1, this.gm);
        morphPos(((90 - snapA.mLat) / 180) * DISK_RAD, snapA.mLon, HMOON, this.gK, this.gY, this.moon.position);
        this.moon.position.lerp(dm.clone().multiplyScalar(MOON_DIST), fm);
      } else {
        this.moon.position.copy(this._moonPos);
      }
      const targetWorld = this.moon.position.clone().applyMatrix4(this.disk.matrixWorld);
      const npcWorld = this.getNpcWorldPos(this._v3d);
      const dirToBody = targetWorld.sub(npcWorld);
      if (dirToBody.lengthSq() > 1e-4) {
        this.syncEyeYawPitchFromWorldDir(dirToBody.normalize());
      }
    }
    this.emitSnapshot();
  }

  public focusMoonFromObserver(opts?: {
    utcIso?: string;
    lat?: number;
    lon?: number;
    placeLabel?: string;
    fovDeg?: number;
    lookAtSky?: boolean;
    target?: 'moon' | 'sun';
  }) {
    if (this.localGroundState.active) this.exitLocalGroundExplorer(true);
    this.stopRide();
    if (this.flightSystem.getStateSnapshot((lon, lat) => this.hAt(lon, lat)).cockpitView) {
      this.toggleFlightCockpitView(false);
    }
    if (this.yachtSystem.getStateSnapshot().bowView) {
      this.toggleYachtBowView(false);
    }
    if (this.issSystem.getSnapshot(this.simT).cockpitView) {
      this.toggleIssCockpitView(false);
    }
    if (this.mode === 'magneticOnly') this.setMode('terrain');
    this.animateFlipTo(0);
    this.layers.sunMoon = true;
    this.layers.dayNight = true;
    this.uniforms.uDN.value = 1;
    this.anaMode = false;
    this.moonAnaMode = false;

    if (opts?.utcIso) {
      const parsed = Date.parse(opts.utcIso);
      if (Number.isFinite(parsed)) {
        this.simT = parsed;
      }
    }
    this.speedValue = '1';
    this.speed = 1;

    if (opts?.lat !== undefined && opts?.lon !== undefined) {
      this.setObserver(opts.lon, opts.lat, null, opts.placeLabel);
    }

    const a = astro(this.simT);
    const ecl = computeLunarEclipseState(this.simT, a);
    const gObsCur = this.obsGeo();
    const sol = computeSolarEclipseState(this.simT, gObsCur.lat, gObsCur.lon, a);
    const targetKind = opts?.target ?? (sol.active ? 'sun' : 'moon');

    if (targetKind === 'sun' && sol.active) {
      this.activeEclipseId = opts?.utcIso?.startsWith('2021-06-10') ? 'solar-2021-06-10' : this.activeEclipseId;
      this.activePresetLabel = `Solar Eclipse (${Math.round(sol.obscurationPct)}%) · ${this.obsWeather.placeName}`;
    } else if (ecl.active && ecl.kind !== 'none') {
      this.activeEclipseId = Math.abs(this.simT - Date.parse('2019-01-21T05:12:16Z')) < 12 * 36e5
        ? 'lunar-2019-01-21'
        : Math.abs(this.simT - Date.parse('2018-07-27T20:21:44Z')) < 12 * 36e5
          ? 'lunar-2018-07-27'
          : this.activeEclipseId;
      this.activePresetLabel = `${ecl.label} · ${this.obsWeather.placeName}`;
    } else {
      this.activeEclipseId = null;
      this.activePresetLabel =
        targetKind === 'sun'
          ? `Sun Observation · ${this.obsWeather.placeName}`
          : `Moon Observation · ${phaseName(a.k, a.waxing)}`;
    }

    if (opts?.lookAtSky !== false) {
      const prevAgl = this.obs.agl;
      if (!this.eyeView) {
        this.toggleEyeView(true, true);
        if (
          prevAgl <= 0 ||
          opts?.utcIso?.startsWith('2019-01-21') ||
          opts?.utcIso?.startsWith('2018-07-27') ||
          opts?.utcIso?.startsWith('2021-06-10')
        ) {
          this.obs.agl = 0;
          this.eyeZoom = 22;
          this.applyObserver();
        }
      }
      const targetFov = THREE.MathUtils.clamp(opts?.fovDeg ?? 44, 18, 64);
      this.camera.fov = targetFov;
      this.camera.updateProjectionMatrix();

      this.disk.updateMatrixWorld();
      const sstep = (a0: number, b0: number, x: number) => {
        const t = Math.max(0, Math.min(1, (x - a0) / (b0 - a0)));
        return t * t * (3 - 2 * t);
      };
      gpos(a.sLon, a.sLat, HSUN, this._sunPos);
      gpos(a.mLon, a.mLat, HMOON, this._moonPos);
      if (this.gm > 1e-4) {
        const ds = sphDir(a.sLat, a.sLon, this._ds).applyQuaternion(this.disk.quaternion);
        const dm = sphDir(a.mLat, a.mLon, this._dm).applyQuaternion(this.disk.quaternion);
        const fs = sstep(0.75, 1, this.gm);
        const fm = sstep(0.55, 1, this.gm);
        morphPos(((90 - a.sLat) / 180) * DISK_RAD, a.sLon, HSUN, this.gK, this.gY, this.sun.position);
        this.sun.position.lerp(ds.clone().multiplyScalar(SUN_DIST), fs);
        morphPos(((90 - a.mLat) / 180) * DISK_RAD, a.mLon, HMOON, this.gK, this.gY, this.moon.position);
        this.moon.position.lerp(dm.clone().multiplyScalar(MOON_DIST), fm);
      } else {
        this.sun.position.copy(this._sunPos);
        this.moon.position.copy(this._moonPos);
      }
      const bodyLocal = targetKind === 'sun' ? this.sun.position : this.moon.position;
      const targetWorld = bodyLocal.clone().applyMatrix4(this.disk.matrixWorld);
      const npcWorld = this.getNpcWorldPos(this._v3d);
      const dirToBody = targetWorld.sub(npcWorld);
      if (dirToBody.lengthSq() > 1e-4) {
        this.syncEyeYawPitchFromWorldDir(dirToBody.normalize());
      }
    }
    this.emitSnapshot();
  }

  public goToEclipseById(id: string) {
    const entry = ECLIPSES.find((e) => e.id === id);
    if (entry) this.goToEclipse(entry);
  }

  public goToEclipse(eclipse: EclipseEntry) {
    if (this.localGroundState.active) this.exitLocalGroundExplorer();
    this.stopRide();
    if (this.flightSystem.getStateSnapshot((lon, lat) => this.hAt(lon, lat)).cockpitView) {
      this.flightSystem.setCockpitView(false);
      this.camera.up.set(0, 1, 0);
      this.camera.fov = 50;
      this.camera.updateProjectionMatrix();
      this.controls.enabled = true;
    }
    if (this.issSystem.getSnapshot(this.simT).cockpitView) {
      this.issSystem.setCockpitView(false);
      this.camera.up.set(0, 1, 0);
      this.camera.fov = 50;
      this.camera.updateProjectionMatrix();
      this.controls.enabled = true;
    }
    if (this.eyeView) this.toggleEyeView(false);
    if (this.mode === 'magneticOnly') this.setMode('terrain');
    this.animateFlipTo(0);
    this.layers.sunMoon = true;
    this.layers.dayNight = true;
    this.uniforms.uDN.value = 1;
    this.anaMode = false;
    this.simT = Date.parse(eclipse.utcIso);
    this.speedValue = '1';
    this.speed = 1;
    this.activeEclipseId = eclipse.id;
    this.activePresetLabel = eclipse.title;
    this.setObserver(eclipse.lon, eclipse.lat, null);

    if (this.gTarget) {
      const targetDir = sphDir(eclipse.lat, eclipse.lon);
      this.goal = {
        pos: targetDir.clone().multiplyScalar(580),
        tgt: targetDir.clone().multiplyScalar(280),
        n: 0,
      };
    } else {
      const m = this.leuchtturm.group.position.clone();
      const out = new THREE.Vector3(m.x, 0, m.z);
      if (out.lengthSq() < 1) out.set(0, 0, 1);
      out.normalize();
      this.goal = {
        pos: m.clone().addScaledVector(out, 360).add(new THREE.Vector3(0, 420, 0)),
        tgt: m.clone().add(new THREE.Vector3(0, 120, 0)),
        n: 0,
      };
    }
    this.emitSnapshot();
  }

  private skyDir(az: number, alt: number): THREE.Vector3 {
    const x = (this.obs.u - 0.5) * PLANE_W;
    const z = (0.5 - this.obs.v) * PLANE_W;
    const r = Math.hypot(x, z);
    const n = r < 1 ? new THREE.Vector3(0, 0, -1) : new THREE.Vector3(-x / r, 0, -z / r);
    const e = new THREE.Vector3(-n.z, 0, n.x);
    const ca = Math.cos(alt * RAD_DEG);
    const A = az * RAD_DEG;
    return n
      .multiplyScalar(Math.cos(A) * ca)
      .addScaledVector(e, Math.sin(A) * ca)
      .add(new THREE.Vector3(0, Math.sin(alt * RAD_DEG), 0));
  }

  private updateMorph(dt: number) {
    if (this.gp !== this.gTarget) {
      this.gp += (Math.sign(this.gTarget - this.gp) * dt) / 2.6;
      if (Math.abs(this.gp - this.gTarget) < dt / 2.6) this.gp = this.gTarget;
      this.gDirty = true;
    }
    if (this.gDirty) {
      this.gDirty = false;
      this.gm = this.gp * this.gp * (3 - 2 * this.gp);
      this.gK = this.gm < 1e-6 ? 0 : (this.gm * Math.PI) / DISK_RAD;
      this.gY = (this.gm * DISK_RAD) / Math.PI;
      this.uniforms.uK.value = this.gK;
      this.uniforms.uYoff.value = this.gY;
      this.applyExaggeration(this.exBlend());
    }
  }

  private updateAnalemma() {
    const dtUtc = new Date(this.simT);
    const tod = ((this.simT % 864e5) + 864e5) % 864e5;
    const year = dtUtc.getUTCFullYear();
    const gkKey = Math.round(this.gK * 1e5);
    const anaKey = `${year}:${Math.floor(tod / 60000)}:${gkKey}`;
    if (anaKey === this.lastAnaKey) return;
    this.lastAnaKey = anaKey;

    const skyH = THREE.MathUtils.lerp(HSUN, 108, this.gm);
    const surfLiftAdd = this.gm > 0.05 ? 4.2 : 2.2;
    const tropicLats = [23.44, 0, -23.44];
    for (let rIdx = 0; rIdx < this.anaTropicRings.length; rIdx++) {
      const ring = this.anaTropicRings[rIdx];
      const lat = tropicLats[rIdx];
      const sRing = ((90 - lat) / 180) * DISK_RAD;
      const rAttr = ring.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i <= 128; i++) {
        const lon = -180 + (i / 128) * 360;
        morphPos(sRing, lon, skyH, this.gK, this.gY, this._v3);
        rAttr.setXYZ(i, this._v3.x, this._v3.y, this._v3.z);
      }
      rAttr.needsUpdate = true;
    }

    const t0 = utcYearStartMs(year) + tod;
    const a = this.anaL.geometry.attributes.position as THREE.BufferAttribute;
    const g = this.anaG.geometry.attributes.position as THREE.BufferAttribute;
    const dPos = this.anaGDots.geometry.attributes.position as THREE.BufferAttribute;
    const kPos = this.anaKeyNodes.geometry.attributes.position as THREE.BufferAttribute;
    const uHS = this.uniforms.uHS.value;
    const p = this._v3;
    let dotIdx = 0;
    for (let i = 0; i < 366; i++) {
      const q = astro(t0 + i * 864e5);
      const sSun = ((90 - q.sLat) / 180) * DISK_RAD;
      morphPos(sSun, q.sLon, skyH, this.gK, this.gY, p);
      a.setXYZ(i, p.x, p.y, p.z);
      const groundLift = Math.max(3.0, this.effectiveH(this.hAt(q.sLon, q.sLat)) * uHS + surfLiftAdd);
      morphPos(sSun, q.sLon, groundLift, this.gK, this.gY, p);
      g.setXYZ(i, p.x, p.y, p.z);
      if (i % 7 === 0 && dotIdx < 53) {
        morphPos(sSun, q.sLon, groundLift + 0.6, this.gK, this.gY, p);
        dPos.setXYZ(dotIdx, p.x, p.y, p.z);
        dotIdx++;
      }
    }
    a.needsUpdate = true;
    g.needsUpdate = true;
    dPos.needsUpdate = true;

    // Place Cancer (+23.4°), Mar Equinox (0°), Capricorn (-23.4°), Sep Equinox (0°) ground turning nodes
    const ev = computeAnalemmaTropicEvents(year);
    const alignDayTod = (eventMs: number) => {
      const d = new Date(eventMs);
      return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 0, 0, 0, 0) + tod;
    };
    const keyEntries: Array<{ ms: number; dateStr: string; label: string; kind: 'cancer' | 'equinox' | 'capricorn' }> = [
      { ms: alignDayTod(ev.cancerMs), dateStr: ev.cancerLabel, label: `Cancer Turn · ${ev.cancerLabel}`, kind: 'cancer' },
      { ms: alignDayTod(ev.vernalMs), dateStr: ev.vernalLabel, label: `Equinox · ${ev.vernalLabel}`, kind: 'equinox' },
      { ms: alignDayTod(ev.capricornMs), dateStr: ev.capricornLabel, label: `Capricorn Turn · ${ev.capricornLabel}`, kind: 'capricorn' },
      { ms: alignDayTod(ev.autumnMs), dateStr: ev.autumnLabel, label: `Equinox · ${ev.autumnLabel}`, kind: 'equinox' },
    ];
    keyEntries.forEach((ke, idx) => {
      const q = astro(ke.ms);
      const sNode = ((90 - q.sLat) / 180) * DISK_RAD;
      const gy = Math.max(3.2, this.effectiveH(this.hAt(q.sLon, q.sLat)) * uHS + surfLiftAdd + 1.0);
      morphPos(sNode, q.sLon, gy, this.gK, this.gY, p);
      kPos.setXYZ(idx, p.x, p.y, p.z);
      if (this.anaKeyMeta[idx]) {
        morphPos(sNode, q.sLon, gy + 2.5, this.gK, this.gY, this.anaKeyMeta[idx].pos);
        this.anaKeyMeta[idx].label = ke.label;
        this.anaKeyMeta[idx].dateStr = ke.dateStr;
      }
    });
    kPos.needsUpdate = true;
  }

  private updateMoonAnalemma() {
    const phaseMod = ((this.simT % LUNAR_DAY_MS) + LUNAR_DAY_MS) % LUNAR_DAY_MS;
    const rawDiff = Math.abs(phaseMod - this.lastMoonAnaPhaseMs);
    const phaseDiff = Math.min(rawDiff, LUNAR_DAY_MS - rawDiff);
    if (
      this.lastMoonAnaPhaseMs >= 0 &&
      phaseDiff < 45000 &&
      Math.abs(this.simT - this.lastMoonAnaAnchorMs) < 26 * LUNAR_DAY_MS
    ) {
      return;
    }
    this.lastMoonAnaPhaseMs = phaseMod;
    this.lastMoonAnaAnchorMs = this.simT;

    const aPos = this.moonAnaL.geometry.attributes.position as THREE.BufferAttribute;
    const gPos = this.moonAnaG.geometry.attributes.position as THREE.BufferAttribute;
    const dPos = this.moonAnaDots.geometry.attributes.position as THREE.BufferAttribute;
    const p = this._v3;
    const TROPICAL_MONTH_DAYS = 27.321582;

    for (let i = 0; i <= 180; i++) {
      const dFrac = (i / 180) * TROPICAL_MONTH_DAYS;
      const q = astro(this.simT + dFrac * 864e5);
      const anaLon = normLon(q.mLon + OMEGA_MOON_REL_DEG_PER_DAY * dFrac);
      gpos(anaLon, q.mLat, HMOON, p);
      aPos.setXYZ(i, p.x, p.y, p.z);
      gPos.setXYZ(i, p.x, 3.5, p.z);
    }
    aPos.needsUpdate = true;
    gPos.needsUpdate = true;

    for (let k = 0; k < 28; k++) {
      const q = astro(this.simT + k * LUNAR_DAY_MS);
      gpos(q.mLon, q.mLat, HMOON, p);
      dPos.setXYZ(k, p.x, p.y, p.z);
    }
    dPos.needsUpdate = true;
  }

  private startLoop() {
    const tick = () => {
      if (this.disposed) return;

      const now = performance.now();
      const dt = Math.min(0.1, (now - this.lastTime) / 1000);
      this.lastTime = now;

      const raceCelestialSync = this.raceSystem.isActive()
        ? this.raceSystem.getCelestialSyncTimeMs()
        : null;
      if (raceCelestialSync) {
        this.simT = raceCelestialSync.simTimeMs;
      } else if (this.anaMode) {
        const anaStepSec = this.mode === 'seasons' ? 0.055 : 0.12;
        this.anaAcc += dt;
        while (this.anaAcc > anaStepSec) {
          this.simT += 864e5 * this.timeDir;
          this.anaAcc -= anaStepSec;
        }
      } else if (this.moonAnaMode) {
        this.anaAcc += dt;
        while (this.anaAcc > 0.14) {
          this.simT += LUNAR_DAY_MS * this.timeDir;
          this.anaAcc -= 0.14;
        }
      } else {
        this.simT += dt * 1000 * this.speed;
      }
      this.simT = THREE.MathUtils.clamp(this.simT, -7.2e15, 7.2e15);

      const timeSec = now / 1000;

      // Dedicated ~28 m Metric Local Ground Explorer Loop (Terrain Walk, Rivers, Mountains & Offline Stage)
      if (this.localGroundState.active) {
        this.disk.visible = false;
        this.farG.visible = false;
        this.localStage.group.visible = true;
        this.npcHintEl.style.display = 'none';
        this.cernLabelEl.style.display = 'none';
        this.cuspLabelEl.style.display = 'none';
        this.kobaN1LabelEl.style.display = 'none';
        this.kobaLandsLabelEl.style.display = 'none';
        this.kobaHotspotLabelEl.style.display = 'none';
        this.kobaOuterRingLabelEl.style.display = 'none';
        for (const kEntry of this.kobayashiPinEntries) kEntry.el.style.display = 'none';
        for (const antEntry of this.antarcticaPinEntries) antEntry.el.style.display = 'none';
        for (const it of this.labelItems) it.el.style.display = 'none';
        for (const el of this.wxLabelEls.values()) el.style.display = 'none';
        for (const el of this.airportLabelEls.values()) el.style.display = 'none';
        for (const el of this.portLabelEls.values()) el.style.display = 'none';

        if (this.activeTouches.size === 0 && (Math.abs(this.lookYawVel) > 0.001 || Math.abs(this.lookPitchVel) > 0.001)) {
          this.yaw += this.lookYawVel * dt;
          this.pitch = THREE.MathUtils.clamp(this.pitch + this.lookPitchVel * dt, -1.42, 1.54);
          const damp = Math.exp(-8.5 * dt);
          this.lookYawVel *= damp;
          this.lookPitchVel *= damp;
        }

        const f =
          (this.keys.KeyW || this.keys.ArrowUp ? 1 : 0) -
          (this.keys.KeyS || this.keys.ArrowDown ? 1 : 0) +
          this.touchMoveStep.f;
        const sd =
          (this.keys.KeyD || this.keys.ArrowRight ? 1 : 0) -
          (this.keys.KeyA || this.keys.ArrowLeft ? 1 : 0) +
          this.touchMoveStep.sd;
        this.touchMoveStep.f = 0;
        this.touchMoveStep.sd = 0;
        const rot = (this.keys.KeyE ? 1 : 0) - (this.keys.KeyQ ? 1 : 0);
        const elev = (this.keys.KeyR ? 1 : 0) - (this.keys.KeyF ? 1 : 0);
        const boost = this.keys.ShiftLeft || this.keys.ShiftRight ? 2.8 : 1.0;

        if (rot) this.yaw -= rot * 1.45 * dt;
        if (elev) {
          this.localEyeAglM = THREE.MathUtils.clamp(
            this.localEyeAglM + elev * Math.max(40, this.localEyeAglM * 0.95) * dt,
            15,
            22000
          );
          this.localGroundState = { ...this.localGroundState, eyeAglM: this.localEyeAglM };
        }

        let bob = 0;
        if (Math.abs(f) > 1e-4 || Math.abs(sd) > 1e-4) {
          const baseU = THREE.MathUtils.clamp(this.localEyeAglM * 0.042, 2.2, 85);
          const sp = baseU * boost * dt;
          const fwdX = -Math.sin(this.yaw);
          const fwdZ = -Math.cos(this.yaw);
          const rtX = Math.cos(this.yaw);
          const rtZ = -Math.sin(this.yaw);
          const mvX = fwdX * f + rtX * sd;
          const mvZ = fwdZ * f + rtZ * sd;
          const mvMag = Math.hypot(mvX, mvZ);
          const moveDist = mvMag > 1.2 ? sp * Math.min(2.4, mvMag) : sp;
          const mvLen = mvMag || 1;
          this.localPosX = THREE.MathUtils.clamp(
            this.localPosX + (mvX / mvLen) * moveDist,
            -95,
            95
          );
          this.localPosZ = THREE.MathUtils.clamp(
            this.localPosZ + (mvZ / mvLen) * moveDist,
            -95,
            95
          );
          if (this.localEyeAglM <= 24) {
            this.walkBobPhase += dt * 11;
            bob = Math.abs(Math.sin(this.walkBobPhase)) * 0.025;
          }
          const geoPos = this.localStage.localXZToLatLon(this.localPosX, this.localPosZ);
          const [px, py] = lonLatToPlaneXY(geoPos.lon, geoPos.lat);
          this.obs.u = THREE.MathUtils.clamp((px / DISK_RAD + 1) / 2, 0, 1);
          this.obs.v = THREE.MathUtils.clamp((py / DISK_RAD + 1) / 2, 0, 1);
        }

        const groundY =
          this.localEyeAglM < 250
            ? this.localStage.sampleClearanceWorldYAtXZ(this.localPosX, this.localPosZ, 0.9)
            : this.localStage.sampleWorldYAtXZ(this.localPosX, this.localPosZ);
        const eyeUnits =
          (this.localEyeAglM / 100) *
          Math.max(0.95, Math.min(1.85, this.localGroundState.reliefScale * 0.78));
        this.camera.position.set(this.localPosX, groundY + eyeUnits + bob, this.localPosZ);
        this.camera.up.set(0, 1, 0);

        const clampedPitch = THREE.MathUtils.clamp(this.pitch, -1.46, 1.54);
        const cosP = Math.cos(clampedPitch);
        const lookX = -Math.sin(this.yaw) * cosP;
        const lookY = Math.sin(clampedPitch);
        const lookZ = -Math.cos(this.yaw) * cosP;
        this.camera.lookAt(
          this.camera.position.x + lookX * 90,
          this.camera.position.y + lookY * 90,
          this.camera.position.z + lookZ * 90
        );
        if (Math.abs(this.camRollDeg) > 0.05) {
          this.camera.rotateZ(-this.camRollDeg * RAD_DEG);
          this.camera.updateMatrixWorld();
        }

        const aLocal = astro(this.simT);
        const gLocal = this.obsGeo();
        const sunLocal = azAlt(gLocal.lat, gLocal.lon, aLocal.sLat, aLocal.sLon);
        const isTwilight = this.mode === 'twilight';
        this.localStage.setSunDirection(sunLocal.az, sunLocal.alt, isTwilight);

        const dayFactorLocal = isTwilight
          ? THREE.MathUtils.clamp((sunLocal.alt + 14) / 30, 0, 1)
          : THREE.MathUtils.clamp((sunLocal.alt + 10) / 38, 0, 1);
        this.skyDome.visible = true;
        this.skyDome.scale.setScalar(0.09);
        this.skyDome.position.copy(this.camera.position);
        this.skyUniforms.uOpacity.value = 0.94;
        this.skyUniforms.uUp.value.set(0, 1, 0);
        this.skyUniforms.uDayFactor.value = dayFactorLocal;
        this.skyUniforms.uTwilight.value = isTwilight ? 1 : 0;
        const sAzRad = sunLocal.az * RAD_DEG;
        const sAltRad = sunLocal.alt * RAD_DEG;
        this.skyUniforms.uSunDir.value
          .set(
            Math.sin(sAzRad) * Math.cos(sAltRad),
            Math.sin(sAltRad),
            -Math.cos(sAzRad) * Math.cos(sAltRad)
          )
          .normalize();
        const fogCurveLocal = THREE.MathUtils.smoothstep(dayFactorLocal, 0.25, 0.85);
        const fR = THREE.MathUtils.lerp(isTwilight ? 0.025 : 0.11, 0.56, fogCurveLocal);
        const fG = THREE.MathUtils.lerp(isTwilight ? 0.038 : 0.18, 0.78, fogCurveLocal);
        const fB = THREE.MathUtils.lerp(isTwilight ? 0.085 : 0.34, 0.96, fogCurveLocal);
        this.sceneFog.color.setRGB(fR, fG, fB);
        this.sceneFog.density = THREE.MathUtils.lerp(
          isTwilight ? 0.0014 : 0.0017,
          0.00018,
          THREE.MathUtils.smoothstep(this.localEyeAglM, 250, 12000)
        );

        // Project local peaks, hills, rivers, towns & landmarks
        const filterMode = this.localGroundState.filter;
        for (const pf of this.localStage.getProjectedFeatures()) {
          const el = this.localLabelEls.get(pf.feature.id);
          if (!el) continue;
          const kind = pf.feature.kind;
          const matchesFilter =
            filterMode === 'all' ||
            (filterMode === 'peaks' && (kind === 'peak' || kind === 'hill')) ||
            (filterMode === 'water' && (kind === 'river' || kind === 'lake')) ||
            (filterMode === 'landmarks' && (kind === 'town' || kind === 'landmark'));
          const categoryToggleAllowed =
            kind === 'town' || kind === 'landmark'
              ? this.layers.cityLabels
              : kind === 'peak' || kind === 'hill'
                ? this.layers.peakLabels
                : true;
          if (!this.localGroundState.showLabels || !matchesFilter || !categoryToggleAllowed) {
            el.style.display = 'none';
            continue;
          }
          this._v3.copy(pf.worldPos);
          const dd = this.camera.position.distanceTo(this._v3);
          this._v3.project(this.camera);
          const vis =
            this._v3.z < 1 &&
            Math.abs(this._v3.x) < 1.03 &&
            Math.abs(this._v3.y) < 1.03 &&
            dd > 0.6 &&
            dd < 380;
          el.style.display = vis ? 'block' : 'none';
          if (vis) {
            const sc = Math.max(0.72, Math.min(1.06, Math.pow(48 / Math.max(dd, 16), 0.36)));
            el.style.opacity = String(Math.max(0.45, 1 - dd / 420));
            el.style.zIndex = String(Math.round(1.15e5 - dd * 100));
            el.style.transform = `translate(${(this._v3.x * 0.5 + 0.5) * window.innerWidth}px,${
              (-this._v3.y * 0.5 + 0.5) * window.innerHeight
            }px) translate(-50%,-100%) scale(${sc})`;
          }
        }

        this.geoOverlay3D?.setVisible(false);

        this.renderer.clear();
        this.renderer.render(this.scene, this.camera);

        if ((this.hudTimer += dt) > 0.25) {
          this.hudTimer = 0;
          this.emitSnapshot(aLocal);
        }
        if (this.isSoftwareGl) this.afterDraw(tick);
        else this.frameId = requestAnimationFrame(tick);
        return;
      }

      this.disk.visible = true;
      this.localStage.group.visible = false;
      this.skyDome.scale.setScalar(1);
      for (const el of this.localLabelEls.values()) {
        if (el.style.display !== 'none') el.style.display = 'none';
      }

      const raceActive = this.raceSystem.isActive();
      const racePaused = raceActive && this.raceSystem.isPaused();
      const raceZoomDist = raceActive ? this.raceSystem.getZoomDist() : 0;
      const curCamDist = raceActive && !racePaused
        ? Math.max(120, raceZoomDist * 2.2)
        : this.eyeView
          ? this.eyeZoom
          : this.camera.position.distanceTo(this.controls.target);
      this.maybeUpdateAutoMeshLod(curCamDist);
      this.uniforms.uCamDist.value = curCamDist;
      this.magSystem.uniforms.uTime.value = timeSec;
      this.magSystem.uniforms.uCamDist.value = curCamDist;
      this.auroraSystem.uniforms.uCamDist.value = curCamDist;
      this.bathymetryFlow.uniforms.uCamDist.value = curCamDist;
      this.bathymetryFlow.uniforms.uTime.value = timeSec;
      this.updateMorph(dt);

      const isMagOnly = this.mode === 'magneticOnly';
      const isBathy = this.mode === 'bathymetry';
      const showMagDots = (isMagOnly || this.layers.magDots) && this.gm < 0.001;
      const showMagLines = this.layers.magLines && this.gm < 0.001;
      this.magSystem.setDotsVisible(showMagDots);
      this.magSystem.setLinesVisible(showMagLines);
      this.magSystem.ringGroup.visible =
        (isMagOnly || this.layers.magRings) && this.gm < 0.001;

      this.rim.visible = this.gm < 0.001;
      const undersidePre = this.isUnderside(this.flipDeg);
      this.controls.maxPolarAngle =
        this.gm > 0.5
          ? Math.PI * 0.96
          : !undersidePre &&
              (this.analemmaTiltUnlocked ||
                (this.layers.kobayashiOuter &&
                  this.firmamentShape === 'waterSphere' &&
                  !this.eyeView &&
                  curCamDist > 900))
            ? Math.PI * 0.95
            : Math.PI * 0.488;
      this.controls.minDistance = 8;
      this.controls.maxDistance = 90000;

      if (this.flipAnimT < 1) {
        this.flipAnimT = Math.min(1, this.flipAnimT + dt / 1.4);
        const s = this.flipAnimT * this.flipAnimT * (3 - 2 * this.flipAnimT);
        this.flipDeg = this.flipFromDeg + (this.flipTargetDeg - this.flipFromDeg) * s;
      }
      const flipRad = this.flipDeg * RAD_DEG;
      this.disk.rotation.x = this.flipAxis === 'x' ? flipRad : 0;
      this.disk.rotation.z = this.flipAxis === 'z' ? flipRad : 0;
      if (this.analemmaEarthSpinAuto && !raceActive) {
        this.analemmaEarthSpinDeg = (this.analemmaEarthSpinDeg + (this.gm > 0.3 ? 18 : 14) * dt) % 360;
      }
      const useSpin = Math.abs(this.flipDeg) < 1 && !raceActive;
      this.disk.rotation.y = useSpin ? this.analemmaEarthSpinDeg * RAD_DEG : 0;
      let pivotRelDeg = 0;
      if (useSpin && this.analemmaForegroundLock) {
        const qNow = astro(this.simT);
        const useMoonAnchor = !this.layers.sunTrack && this.layers.moonTrack;
        const anchorLon = useMoonAnchor ? qNow.mLon : qNow.sLon;
        const camR = Math.hypot(this.camera.position.x, this.camera.position.z);
        if (camR >= 22) {
          this.lastLockCamAzDeg = Math.atan2(this.camera.position.x, this.camera.position.z) / RAD_DEG;
        }
        pivotRelDeg = this.lastLockCamAzDeg - this.analemmaEarthSpinDeg - anchorLon;
      } else if (useSpin && Math.abs(this.analemmaEarthSpinDeg) > 0.01) {
        pivotRelDeg = -this.analemmaEarthSpinDeg;
      }
      this.celestialPivot.rotation.y = pivotRelDeg * RAD_DEG;
      const underside = this.isUnderside(this.flipDeg);
      this.uniforms.uUnderside.value = underside ? 1 : 0;
      if (underside !== this.lastUndersideState) {
        this.lastUndersideState = underside;
        this.applyObserver();
      }
      if (
        this.rulerPoints.length > 0 &&
        (underside !== this.lastRulerUnderside || Math.abs(this.gK - this.lastRulerGK) > 1e-4)
      ) {
        this.rebuildRulerGeometry();
      }

      // Sync Arctic Northern Lights curtains (flat disk & glober, synced with magnetic dots)
      this.auroraSystem.setVisible(this.layers.aurora && !isBathy && !underside);
      this.auroraSystem.uniforms.uTime.value = timeSec;
      this.auroraSystem.uniforms.uK.value = this.gK;
      this.auroraSystem.uniforms.uYoff.value = this.gY;
      this.auroraSystem.uniforms.uHS.value = this.uniforms.uHS.value;
      this.auroraSystem.uniforms.uDir.value = this.magSystem.uniforms.uDir.value;
      this.auroraSystem.uniforms.uFlowMode.value = this.magSystem.uniforms.uFlowMode.value;
      this.auroraSystem.uniforms.uMagEnabled.value = showMagDots ? 1 : 0;
      this.auroraSystem.uniforms.uGlobe.value = this.gm;

      const waterFade = raceActive && this.raceSystem.needsSeabedWaterFade();
      const waterMat = this.water.material as THREE.ShaderMaterial;
      if (waterMat.uniforms?.uAlpha) {
        waterMat.uniforms.uAlpha.value = waterFade ? 0.045 : 0.22;
      }
      this.water.visible =
        !isMagOnly &&
        !isBathy &&
        this.mode !== 'lidarXray' &&
        this.layers.water &&
        !underside;

      // Update Sea Depths moving counter-flowing Red/Blue dots & optional lines (with White collision flash)
      this.bathymetryFlow.uniforms.uK.value = this.gK;
      this.bathymetryFlow.uniforms.uYoff.value = this.gY;
      this.bathymetryFlow.uniforms.uHS.value = this.uniforms.uHS.value;
      this.bathymetryFlow.uniforms.uNormalOffset.value = underside && this.gm < 0.5 ? -4.2 : 4.2;
      const wantBathyDots = (isBathy || underside) && this.layers.seaDots;
      const wantBathyLines = (isBathy || underside) && this.layers.seaLines;
      if ((wantBathyDots || wantBathyLines) && !this.bathymetryFlowBuilt && this.H.length >= this.N * this.N) {
        this.bathymetryFlow.rebuildDepths((lon, lat) => this.hAt(lon, lat));
        this.bathymetryFlowBuilt = true;
      }
      this.bathymetryFlow.dots.visible = wantBathyDots;
      this.bathymetryFlow.lines.visible = wantBathyLines;

      // Step commercial flight corridors + animated airliners
      this.flightSystem.setVisible(this.layers.flightRoutes && !isMagOnly);
      this.flightSystem.step(
        dt,
        (lon, lat) => this.hAt(lon, lat),
        this.uniforms.uHS.value,
        this.gK,
        this.gY,
        this.gm
      );
      const flightSnapNow = this.flightSystem.getStateSnapshot((lon, lat) => this.hAt(lon, lat));

      // Step Flight Radar yellow planes (Live ADS-B & 24h Day Sim)
      if (this.layers.flightRadar && !isMagOnly && !underside) {
        this.flightRadarLayer.setEnabled(true);
        const camD = this.camera.position.distanceTo(this.controls.target);
        this.flightRadarLayer.step(
          dt,
          this.simT,
          (lon, lat) => this.hAt(lon, lat),
          this.uniforms.uHS.value,
          this.gK,
          this.gY,
          this.gm,
          camD
        );
      } else {
        this.flightRadarLayer.group.visible = false;
      }

      // Step world-record ocean yacht voyages + animated trimaran/bowsprit ride
      const showYachts = this.layers.yachtRoutes && !isMagOnly && !underside;
      this.yachtSystem.setVisible(showYachts);
      this.yachtSystem.step(
        dt,
        timeSec,
        (lon, lat) => this.hAt(lon, lat),
        this.uniforms.uHS.value,
        this.gK,
        this.gY,
        this.layers.flatOceans
      );
      const yachtSnapNow = this.yachtSystem.getStateSnapshot();

      // Step Underwater Submarine Telecom Fiber Cables
      const showCables = this.layers.subseaCables && !isMagOnly;
      this.cableSystem.group.visible = showCables;
      if (showCables) {
        this.cableSystem.step(
          dt,
          (lon, lat) => this.hAt(lon, lat),
          this.uniforms.uHS.value,
          this.gK,
          this.gY,
          this.gm,
          underside
        );
      }

      // Step ISS 408 km Orbit, Circular Cupola & Earth-wide ground-track trail
      const showIss = this.layers.issOrbit && !isMagOnly && !underside;
      this.issSystem.group.visible = showIss;
      if (showIss) {
        this.issSystem.step(dt, this.simT, this.gK, this.gY);
      }
      const issSnapNow = this.issSystem.getSnapshot(this.simT);

      // Keep Emergency Diversion route diff overlay synced with Globe/Flat morph & relief
      this.diversionGroup.visible = Boolean(this.activeDiversionId) && !isMagOnly && !underside;
      if (this.diversionGroup.visible) {
        this.syncDiversionOverlayMorph();
      }

      // Keep Multi-Stop Custom Route, Lighthouses & Custom Jet Explorer synced with Globe/Flat morph
      const showCityPair =
        this.cityPairStops.length >= 1 &&
        !isMagOnly &&
        !underside &&
        !this.localGroundState.active &&
        !raceActive;
      this.cityPairGroup.visible = showCityPair;
      if (showCityPair) {
        this.syncCityPairOverlayMorph();
        for (let idx = 0; idx < this.cityPairStopTowers.length; idx++) {
          const tower = this.cityPairStopTowers[idx];
          const ring = this.cityPairStopRings[idx];
          const dStop = this.camera.position.distanceTo(tower.group.position);
          tower.update(timeSec, Math.max(180, dStop));
          if (ring) {
            ring.scale.setScalar(THREE.MathUtils.clamp(dStop / 950, 0.35, 2.4));
          }
        }

        // Advance and orient custom route jet along the drawn path
        if (this.cityPairFlightActive && this.cityPairStops.length >= 2 && this.cityPairPlane) {
          if (!this.cityPairFlightPaused) {
            const totalKm = Math.max(1, this.cityPairGcKm ?? 1);
            const jetKmh = 910 * this.cityPairFlightSpeedMult;
            const dProg = (jetKmh * (dt / 3600)) / totalKm;
            this.cityPairFlightProgress = (this.cityPairFlightProgress + dProg) % 1;
          }
          const curSample = this.sampleCityPairFlightAt(
            this.cityPairFlightProgress,
            this._cpMidPos,
            this._cpNorm
          );
          if (curSample) {
            this.cityPairFlightCurLat = curSample.lat;
            this.cityPairFlightCurLon = curSample.lon;
            this.cityPairFlightLegIndex = curSample.legIndex;

            const tNext = Math.min(1, this.cityPairFlightProgress + 0.004);
            const tPrev = Math.max(0, this.cityPairFlightProgress - 0.004);
            this.sampleCityPairFlightAt(tPrev, this._cpPosPrev, this._cpUp);
            this.sampleCityPairFlightAt(tNext, this._cpPosNext, this._cpUp);
            this._cpFwd.copy(this._cpPosNext).sub(this._cpPosPrev);
            // Project forward tangent onto plane perpendicular to surface normal
            this._cpFwd.addScaledVector(this._cpNorm, -this._cpFwd.dot(this._cpNorm));
            if (this._cpFwd.lengthSq() < 1e-6) this._cpFwd.set(0, 0, 1);
            else this._cpFwd.normalize();

            // Approximate compass heading from lat/lon delta
            const epsT = Math.min(1, this.cityPairFlightProgress + 0.003);
            const nextGeo = this.sampleCityPairFlightAt(epsT, this._cpPosNext, this._cpUp);
            if (nextGeo) {
              const dLon = (nextGeo.lon - curSample.lon) * RAD_DEG;
              const lat1 = curSample.lat * RAD_DEG;
              const lat2 = nextGeo.lat * RAD_DEG;
              const yH = Math.sin(dLon) * Math.cos(lat2);
              const xH =
                Math.cos(lat1) * Math.sin(lat2) -
                Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon);
              this.cityPairFlightHeadingDeg =
                ((Math.atan2(yH, xH) * 180) / Math.PI + 360) % 360;
            }

            // Re-sample current pos cleanly into _cpMidPos since _cpPosNext overwrote? Wait: sampleCityPairFlightAt wrote to _cpPosNext, not _cpMidPos!
            this._cpRight.crossVectors(this._cpNorm, this._cpFwd).normalize();
            this._cpFwd.crossVectors(this._cpRight, this._cpNorm).normalize();
            this._m4.makeBasis(this._cpRight, this._cpNorm, this._cpFwd);
            this.cityPairPlane.position.copy(this._cpMidPos);
            this.cityPairPlane.quaternion.setFromRotationMatrix(this._m4);
            const planeDist = this.camera.position.distanceTo(this.cityPairPlane.position);
            const pScale =
              this.cityPairFlightCamMode === 'cockpit'
                ? 0.01
                : THREE.MathUtils.clamp(planeDist * 0.012, 0.85, 3.2);
            this.cityPairPlane.scale.setScalar(pScale);
            this.cityPairPlane.visible = this.cityPairFlightCamMode !== 'cockpit';
          }
        } else if (this.cityPairPlane) {
          this.cityPairPlane.visible = false;
        }

        // Project stop badges & midpoint Fly CTA badge
        const showStopBadges =
          !this.cityPairFlightActive || this.cityPairFlightCamMode === 'explore';
        this.disk.updateMatrixWorld();
        const totalStops = this.cityPairStops.length;
        for (let idx = 0; idx < totalStops; idx++) {
          const el = this.cityPairStopEls[idx];
          const localPos = this.cityPairStopPositions[idx];
          if (!el || !localPos) continue;
          if (!showStopBadges) {
            this.syncLabelDom(el, false, 0, 0, 'translate(-50%,-50%)', 0.9, '');
            continue;
          }
          this._v3.copy(localPos).applyMatrix4(this.disk.matrixWorld);
          this._v3.project(this.camera);
          const vis =
            this._v3.z < 1 && Math.abs(this._v3.x) < 1.05 && Math.abs(this._v3.y) < 1.05;
          const stop = this.cityPairStops[idx];
          const role =
            idx === 0 ? 'From' : idx === totalStops - 1 && totalStops >= 2 ? 'To' : 'Via';
          el.textContent = `🏮 ${idx + 1} · ${role}: ${stop.name}`;
          const off = this.cityPairStopOffsets[idx] ?? { dx: 0, dy: 0 };
          this.syncLabelDom(
            el,
            vis,
            (this._v3.x * 0.5 + 0.5) * window.innerWidth + off.dx,
            (-this._v3.y * 0.5 + 0.5) * window.innerHeight + off.dy,
            'translate(-50%,-135%)',
            0.94,
            '22'
          );
        }

        if (
          !this.cityPairFlightActive &&
          totalStops >= 2 &&
          this.cityPairGcLine
        ) {
          const gcAttr = this.cityPairGcLine.geometry.attributes.position as THREE.BufferAttribute;
          const midIdx = Math.floor(gcAttr.count * 0.5);
          this._cpMidPos.set(gcAttr.getX(midIdx), gcAttr.getY(midIdx), gcAttr.getZ(midIdx));
          this._v3.copy(this._cpMidPos).applyMatrix4(this.disk.matrixWorld);
          this._v3.project(this.camera);
          const vis =
            this._v3.z < 1 && Math.abs(this._v3.x) < 1.05 && Math.abs(this._v3.y) < 1.05;
          const gcStr = (this.cityPairGcKm ?? 0).toLocaleString('en-US');
          const flStr = (this.cityPairFlatKm ?? 0).toLocaleString('en-US');
          const stopsTag = totalStops > 2 ? ` (${totalStops} stops)` : '';
          this.cityPairDistTextEl.textContent = `✈ ${gcStr} km GC · ${flStr} km Flat${stopsTag}`;
          this.cityPairDistFlyBtnEl.style.display = 'block';
          this.syncLabelDom(
            this.cityPairDistEl,
            vis,
            (this._v3.x * 0.5 + 0.5) * window.innerWidth + this.cityPairDistOffset.dx,
            (-this._v3.y * 0.5 + 0.5) * window.innerHeight + this.cityPairDistOffset.dy,
            'translate(-50%,-135%)',
            0.96,
            '23'
          );
        } else {
          this.syncLabelDom(this.cityPairDistEl, false, 0, 0, 'translate(-50%,-50%)', 0.9, '');
        }
      } else {
        for (const el of this.cityPairStopEls) {
          this.syncLabelDom(el, false, 0, 0, 'translate(-50%,-50%)', 0.9, '');
        }
        this.syncLabelDom(this.cityPairDistEl, false, 0, 0, 'translate(-50%,-50%)', 0.9, '');
      }

      // Step real-time 3D Weather Clouds, wind advection & rain/snow shafts
      const showWx = this.layers.weatherClouds && !isMagOnly && !underside;
      this.weatherSystem.setVisible(showWx);
      this.weatherSystem.step(
        dt,
        (lon, lat) => this.hAt(lon, lat),
        this.uniforms.uHS.value,
        this.gK,
        this.gY,
        this.gm
      );

      // Step World Disasters (Pacific Ring of Fire, Earthquakes, Volcanoes)
      const showDisasters = this.layers.disasters && !isMagOnly && !underside;
      this.disasterSystem.group.visible = showDisasters;
      if (showDisasters) {
        this.disasterSystem.step(
          timeSec,
          (lon, lat) => this.hAt(lon, lat),
          this.uniforms.uHS.value,
          this.gK,
          this.gY
        );
      }

      // Step Gamified Geography Race Mode
      let raceStep = {
        countdownChanged: false,
        checkpointJustPassed: false,
        justFinished: false,
      };
      if (this.raceSystem.isActive()) {
        const steer =
          (this.keys.KeyD || this.keys.ArrowRight ? 1 : 0) -
            (this.keys.KeyA || this.keys.ArrowLeft ? 1 : 0) ||
          this.virtualRaceSteer;
        const throttle =
          (this.keys.KeyW || this.keys.ArrowUp ? 1 : 0) -
            (this.keys.KeyS || this.keys.ArrowDown ? 1 : 0) ||
          this.virtualRaceThrottle;
        const boost = Boolean(
          this.keys.Space ||
            this.keys.ShiftLeft ||
            this.keys.ShiftRight ||
            this.virtualRaceBoost
        );
        this.raceSystem.setControlsInput(steer, throttle, boost);
        raceStep = this.raceSystem.step(
          dt,
          (lon, lat) => this.hAt(lon, lat),
          this.uniforms.uHS.value,
          this.gK,
          this.gY,
          this.layers.flatOceans,
          this.gm > 0.5
        );
        const postCelSync = this.raceSystem.getCelestialSyncTimeMs();
        if (postCelSync) {
          this.simT = postCelSync.simTimeMs;
        }
      }
      const raceBoosting = raceActive ? this.raceSystem.isBoosting() : false;

      if (this.freeFlightSystem.isActive()) {
        const isPaused = this.freeFlightSystem.isPaused();
        if (isPaused) {
          this.freeFlightSystem.step(
            dt,
            (lon, lat) => this.hAt(lon, lat),
            this.uniforms.uHS.value
          );
          this.controls.enabled = true;
          this.disk.updateMatrixWorld();
          this.geoOverlay3D?.updateFlow(timeSec, this.renderer.getPixelRatio(), curCamDist);
          this.geoOverlay3D?.updateLabels(
            this.camera,
            this.disk.matrixWorld,
            this.camera.position,
            this.container.clientWidth || window.innerWidth,
            this.container.clientHeight || window.innerHeight,
            true
          );
        } else {
          const steer =
            (this.keys.KeyD || this.keys.ArrowRight ? 1 : 0) -
              (this.keys.KeyA || this.keys.ArrowLeft ? 1 : 0) ||
            this.virtualFlightSteer;
          const pitch =
            (this.keys.KeyE || this.keys.PageUp ? 1 : 0) -
              (this.keys.KeyQ || this.keys.PageDown ? 1 : 0) ||
            this.virtualFlightPitch;
          const throttleDelta =
            (this.keys.KeyW || this.keys.ArrowUp ? 1 : 0) -
              (this.keys.KeyS || this.keys.ArrowDown ? 1 : 0) ||
            this.virtualFlightThrottleDelta;
          const boost = Boolean(
            this.keys.Space ||
              this.keys.ShiftLeft ||
              this.keys.ShiftRight ||
              this.virtualFlightBoost
          );
          this.freeFlightSystem.setInput({ steer, pitch, throttleDelta, boost });
          this.freeFlightSystem.step(
            dt,
            (lon, lat) => this.hAt(lon, lat),
            this.uniforms.uHS.value
          );
          this.controls.enabled = false;
          this.disk.updateMatrixWorld();
          const { fov } = this.freeFlightSystem.getCameraTransform(
            this._v3,
            this._v3b,
            this._v3c
          );
          this._v3.applyMatrix4(this.disk.matrixWorld);
          this._v3b.applyMatrix4(this.disk.matrixWorld);
          this._v3c.transformDirection(this.disk.matrixWorld).normalize();
          this.camera.position.copy(this._v3);
          this.camera.up.copy(this._v3c);
          this.camera.lookAt(this._v3b);
          if (Math.abs(this.camera.fov - fov) > 0.2) {
            this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, fov, 1 - Math.exp(-8 * dt));
            this.camera.updateProjectionMatrix();
          }
          this.geoOverlay3D?.updateFlow(timeSec, this.renderer.getPixelRatio(), curCamDist);
          this.geoOverlay3D?.updateLabels(
            this.camera,
            this.disk.matrixWorld,
            this._v3,
            this.container.clientWidth || window.innerWidth,
            this.container.clientHeight || window.innerHeight,
            false
          );
        }
      } else if (flightSnapNow.cockpitView) {
        this.controls.enabled = false;
        this.disk.updateMatrixWorld();
        this.flightSystem.getActiveCockpitTransform(
          (lon, lat) => this.hAt(lon, lat),
          this.uniforms.uHS.value,
          this.gK,
          this.gY,
          this._v3,
          this._v3b,
          this._v3c
        );
        const posWorld = this._v3.applyMatrix4(this.disk.matrixWorld);
        const fwdWorld = this._v3b.transformDirection(this.disk.matrixWorld).normalize();
        const upWorld = this._v3c.transformDirection(this.disk.matrixWorld).normalize();
        const rightWorld = this._v3d.crossVectors(fwdWorld, upWorld).normalize();

        const cosP = Math.cos(this.cockpitPitch);
        const lookDir = this._v3e
          .set(0, 0, 0)
          .addScaledVector(fwdWorld, Math.cos(this.cockpitYaw) * cosP)
          .addScaledVector(rightWorld, Math.sin(this.cockpitYaw) * cosP)
          .addScaledVector(upWorld, Math.sin(this.cockpitPitch))
          .normalize();

        const camPos = this._v3f
          .copy(posWorld)
          .addScaledVector(upWorld, 3.6)
          .addScaledVector(fwdWorld, 5.2);
        this.camera.position.copy(camPos);
        this.camera.up.copy(upWorld);
        this.camera.lookAt(this._v3g.copy(camPos).addScaledVector(lookDir, 220));
      } else if (yachtSnapNow.bowView) {
        this.controls.enabled = false;
        this.disk.updateMatrixWorld();
        this.yachtSystem.getActiveBowTransform(
          timeSec,
          (lon, lat) => this.hAt(lon, lat),
          this.uniforms.uHS.value,
          this.gK,
          this.gY,
          this.layers.flatOceans,
          this._v3,
          this._v3b,
          this._v3c
        );
        const posWorld = this._v3.applyMatrix4(this.disk.matrixWorld);
        const fwdWorld = this._v3b.transformDirection(this.disk.matrixWorld).normalize();
        const upWorld = this._v3c.transformDirection(this.disk.matrixWorld).normalize();
        const rightWorld = this._v3d.crossVectors(fwdWorld, upWorld).normalize();

        const cosP = Math.cos(this.bowPitch);
        const lookDir = this._v3e
          .set(0, 0, 0)
          .addScaledVector(fwdWorld, Math.cos(this.bowYaw) * cosP)
          .addScaledVector(rightWorld, Math.sin(this.bowYaw) * cosP)
          .addScaledVector(upWorld, Math.sin(this.bowPitch))
          .normalize();

        // Mounted on front bow/pulpit of the yacht looking over the bowsprit
        const camPos = this._v3f
          .copy(posWorld)
          .addScaledVector(upWorld, 2.4)
          .addScaledVector(fwdWorld, 6.6);
        this.camera.position.copy(camPos);
        this.camera.up.copy(upWorld);
        this.camera.lookAt(this._v3g.copy(camPos).addScaledVector(lookDir, 220));
      } else if (issSnapNow.cockpitView) {
        this.controls.enabled = false;
        this.disk.updateMatrixWorld();
        this.issSystem.getCupolaTransform(this.gK, this.gY, this._v3, this._v3b, this._v3c);
        const posWorld = this._v3.applyMatrix4(this.disk.matrixWorld);
        const fwdWorld = this._v3b.transformDirection(this.disk.matrixWorld).normalize();
        const upWorld = this._v3c.transformDirection(this.disk.matrixWorld).normalize();
        const rightWorld = this._v3d.crossVectors(fwdWorld, upWorld).normalize();

        const cosP = Math.cos(this.issPitch);
        const lookDir = this._v3e
          .set(0, 0, 0)
          .addScaledVector(fwdWorld, Math.cos(this.issYaw) * cosP)
          .addScaledVector(rightWorld, Math.sin(this.issYaw) * cosP)
          .addScaledVector(upWorld, Math.sin(this.issPitch))
          .normalize();

        const camPos = this._v3f.copy(posWorld).addScaledVector(upWorld, 0.4);
        this.camera.position.copy(camPos);
        this.camera.up.copy(upWorld);
        this.camera.lookAt(this._v3g.copy(camPos).addScaledVector(lookDir, 240));
      } else if (raceActive && !racePaused) {
        this.controls.enabled = false;
        this.disk.updateMatrixWorld();
        const gotCam = this.raceSystem.getCameraTransform(
          (lon, lat) => this.hAt(lon, lat),
          this.uniforms.uHS.value,
          this.gK,
          this.gY,
          this.layers.flatOceans,
          this._v3,
          this._v3b,
          this._v3c,
          dt,
          this.moon.position
        );
        if (gotCam) {
          this._v3.applyMatrix4(this.disk.matrixWorld);
          this._v3b.applyMatrix4(this.disk.matrixWorld);
          this._v3c.transformDirection(this.disk.matrixWorld).normalize();
          this.camera.position.copy(this._v3);
          this.camera.up.copy(this._v3c);
          this.camera.lookAt(this._v3b);
          const targetFov = raceBoosting ? 67 : 60;
          if (Math.abs(this.camera.fov - targetFov) > 0.15) {
            this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, targetFov, 1 - Math.exp(-8 * dt));
            this.camera.updateProjectionMatrix();
          }
        }
      } else if (
        this.cityPairFlightActive &&
        this.cityPairFlightCamMode !== 'explore' &&
        this.cityPairPlane &&
        this.cityPairStops.length >= 2
      ) {
        this.controls.enabled = false;
        this.disk.updateMatrixWorld();
        const posWorld = this._v3.copy(this.cityPairPlane.position).applyMatrix4(this.disk.matrixWorld);
        const upWorld = this._v3c.copy(this._cpNorm).transformDirection(this.disk.matrixWorld).normalize();
        const fwdWorld = this._v3b.copy(this._cpFwd).transformDirection(this.disk.matrixWorld).normalize();
        const rightWorld = this._v3d.crossVectors(fwdWorld, upWorld).normalize();

        const cosP = Math.cos(this.cityPairFlightLookPitch);
        const sinP = Math.sin(this.cityPairFlightLookPitch);
        const lookDir = this._v3e
          .set(0, 0, 0)
          .addScaledVector(fwdWorld, Math.cos(this.cityPairFlightLookYaw) * cosP)
          .addScaledVector(rightWorld, Math.sin(this.cityPairFlightLookYaw) * cosP)
          .addScaledVector(upWorld, sinP)
          .normalize();

        if (this.cityPairFlightCamMode === 'cockpit') {
          const camPos = this._v3f
            .copy(posWorld)
            .addScaledVector(upWorld, 2.2)
            .addScaledVector(fwdWorld, 3.6);
          this.camera.position.copy(camPos);
          this.camera.up.copy(upWorld);
          this.camera.lookAt(this._v3g.copy(camPos).addScaledVector(lookDir, 240));
        } else {
          // 3rd-person Chase Camera: drag to orbit Earth & sky 360° around the aircraft
          const chaseDist = 52 * this.cityPairFlightCamZoom;
          const chaseLift = (17 + sinP * 26) * this.cityPairFlightCamZoom;
          const behindDir = this._v3e
            .set(0, 0, 0)
            .addScaledVector(fwdWorld, Math.cos(this.cityPairFlightLookYaw))
            .addScaledVector(rightWorld, Math.sin(this.cityPairFlightLookYaw))
            .normalize();
          const camPos = this._v3f
            .copy(posWorld)
            .addScaledVector(behindDir, -chaseDist)
            .addScaledVector(upWorld, chaseLift);
          const lookTarget = this._v3g
            .copy(posWorld)
            .addScaledVector(behindDir, 38)
            .addScaledVector(upWorld, Math.max(-18, sinP * 95));
          this.camera.position.copy(camPos);
          this.camera.up.copy(upWorld);
          this.camera.lookAt(lookTarget);
        }
      } else if (!this.eyeView) {
        this.camera.up.set(0, 1, 0);
        const onGlobe = this.gm > 0.5;
        this.controls.screenSpacePanning = onGlobe;
        const desiredTouchOne = onGlobe ? THREE.TOUCH.ROTATE : THREE.TOUCH.PAN;
        if (this.controls.touches.ONE !== desiredTouchOne) {
          this.controls.touches.ONE = desiredTouchOne;
        }
        if (this.goal) {
          const lerpAlpha = 1 - Math.exp(-4.2 * dt);
          this.camera.position.lerp(this.goal.pos, lerpAlpha);
          this.controls.target.lerp(this.goal.tgt, lerpAlpha);
          if (++this.goal.n > 110) this.goal = null;
        }
        this.controls.update();
        // Fixed ground floor in flat disk mode (never go below plane of inertia when right-side up)
        if (!onGlobe && !this.isUnderside(this.flipDeg)) {
          if (this.controls.target.y < -4) this.controls.target.y = -4;
          const minCamY = this.analemmaTiltUnlocked
            ? 1.8
            : Math.max(1.6, this.controls.target.y + 1.0);
          if (this.camera.position.y < minCamY) {
            this.camera.position.y = minCamY;
          }
        }
      }

      // Smooth touch release inertia for first-person look views
      if (this.activeTouches.size === 0 && (Math.abs(this.lookYawVel) > 0.001 || Math.abs(this.lookPitchVel) > 0.001)) {
        if (this.eyeView) {
          this.yaw += this.lookYawVel * dt;
          this.pitch = THREE.MathUtils.clamp(this.pitch + this.lookPitchVel * dt, -1.54, 1.54);
        } else if (flightSnapNow.cockpitView) {
          this.cockpitYaw = THREE.MathUtils.clamp(this.cockpitYaw + this.lookYawVel * dt, -1.65, 1.65);
          this.cockpitPitch = THREE.MathUtils.clamp(this.cockpitPitch + this.lookPitchVel * dt, -1.25, 0.72);
        } else if (yachtSnapNow.bowView) {
          this.bowYaw = THREE.MathUtils.clamp(this.bowYaw + this.lookYawVel * dt, -1.85, 1.85);
          this.bowPitch = THREE.MathUtils.clamp(this.bowPitch + this.lookPitchVel * dt, -0.75, 0.75);
        } else if (issSnapNow.cockpitView) {
          this.issYaw += this.lookYawVel * dt;
          this.issPitch = THREE.MathUtils.clamp(this.issPitch + this.lookPitchVel * dt, -1.48, 0.25);
        } else if (this.cityPairFlightActive && this.cityPairFlightCamMode !== 'explore') {
          this.cityPairFlightLookYaw = THREE.MathUtils.clamp(
            this.cityPairFlightLookYaw + this.lookYawVel * dt,
            -Math.PI,
            Math.PI
          );
          this.cityPairFlightLookPitch = THREE.MathUtils.clamp(
            this.cityPairFlightLookPitch + this.lookPitchVel * dt,
            -1.2,
            1.35
          );
        }
        const damp = Math.exp(-8.5 * dt);
        this.lookYawVel *= damp;
        this.lookPitchVel *= damp;
      }

      // Universal Space / PageUp (Climb) & C / PageDown (Descend) vertical NPC thruster across all modes
      const vertCmd =
        (this.keys.Space || this.keys.PageUp ? 1 : 0) -
        (((!raceActive && this.keys.KeyC) || this.keys.PageDown) ? 1 : 0);
      if (vertCmd !== 0 && (!raceActive || racePaused)) {
        const boost = this.keys.ShiftLeft || this.keys.ShiftRight ? 2.4 : 1.0;
        if (this.localGroundState.active) {
          const factor = Math.exp(vertCmd * 1.35 * boost * dt);
          this.localEyeAglM = THREE.MathUtils.clamp(
            this.localEyeAglM * factor + vertCmd * 45 * boost * dt,
            15,
            22000
          );
          this.localGroundState = { ...this.localGroundState, eyeAglM: this.localEyeAglM };
        } else {
          const prevNpc = !this.eyeView ? this.getNpcWorldPos(new THREE.Vector3()) : null;
          if (vertCmd > 0) {
            const base = Math.max(28, this.obs.agl);
            const nextAgl = base * Math.exp(1.55 * boost * dt) + 55 * boost * dt;
            this.obs.agl = THREE.MathUtils.clamp(Math.round(nextAgl), 0, NPC_MAX_AGL_M);
          } else {
            const nextAgl = this.obs.agl * Math.exp(-1.55 * boost * dt) - 45 * boost * dt;
            this.obs.agl = nextAgl < 10 ? 0 : Math.max(0, Math.round(nextAgl));
          }
          this.obs.bonus = 0;
          this.applyObserver();
          if (prevNpc) this.syncOrbitDeltaWithNpc(prevNpc);
        }
      }

      // Always-active WASD / Arrows / Q-E / R-F navigation across all zoom levels (paused while Race owns WASD/Arrows)
      if (raceActive && !racePaused) {
        // RaceSystem owns WASD/Arrow controls while race is actively running
      } else if (this.eyeView) {
        this.disk.updateMatrixWorld();
        const gObs = this.obsGeo();
        const sObs = ((90 - gObs.lat) / 180) * DISK_RAD;
        const surfUp = morphNormal(sObs, gObs.lon, this.gK, this._v3b)
          .multiplyScalar(this.getSideSign())
          .transformDirection(this.disk.matrixWorld)
          .normalize();
        const refAxis = Math.abs(surfUp.y) > 0.92 ? new THREE.Vector3(0, 0, -1) : new THREE.Vector3(0, 1, 0);
        const surfRight = new THREE.Vector3().crossVectors(refAxis, surfUp).normalize();
        const surfNorth = new THREE.Vector3().crossVectors(surfUp, surfRight).normalize();

        const baseSpeed =
          (this.obs.agl <= 50
            ? 14
            : this.obs.agl <= 2500
              ? 28
              : this.obs.agl <= 20000
                ? 58
                : this.obs.agl <= 450000
                  ? 145
                  : 340) *
          (1 + Math.min(10, this.eyeZoom / 180));
        const sp = (this.keys.ShiftLeft || this.keys.ShiftRight ? baseSpeed * 3.0 : baseSpeed) * dt;
        const f =
          (this.keys.KeyW || this.keys.ArrowUp ? 1 : 0) -
          (this.keys.KeyS || this.keys.ArrowDown ? 1 : 0) +
          this.touchMoveStep.f;
        const sd =
          (this.keys.KeyD || this.keys.ArrowRight ? 1 : 0) -
          (this.keys.KeyA || this.keys.ArrowLeft ? 1 : 0) +
          this.touchMoveStep.sd;
        this.touchMoveStep.f = 0;
        this.touchMoveStep.sd = 0;
        const rot = (this.keys.KeyE ? 1 : 0) - (this.keys.KeyQ ? 1 : 0);
        const zm = (this.keys.KeyF ? 1 : 0) - (this.keys.KeyR ? 1 : 0);
        if (rot) {
          this.eyeMorphBearingRad = null;
          this.yaw -= rot * 1.35 * dt;
        }
        if (zm) {
          const zRate = Math.max(45, this.eyeZoom * 0.95) * dt;
          this.eyeZoom = THREE.MathUtils.clamp(
            this.eyeZoom + zm * zRate,
            0,
            EarthEngine.MAX_EYE_ZOOM
          );
        }

        if (this.eyeMorphBearingRad !== null) {
          if (Math.abs(this.gm - this.gTarget) > 0.002) {
            const { geoNorth, geoEast } = this.getGeoCompassBasis(gObs.lat, gObs.lon, this.gK);
            const horizTarget = this._v3c
              .copy(geoNorth)
              .multiplyScalar(Math.cos(this.eyeMorphBearingRad))
              .addScaledVector(geoEast, Math.sin(this.eyeMorphBearingRad));
            const dN = horizTarget.dot(surfNorth);
            const dR = horizTarget.dot(surfRight);
            if (dN * dN + dR * dR > 1e-6) {
              this.yaw = Math.atan2(-dR, -dN);
            }
          } else {
            this.eyeMorphBearingRad = null;
          }
        }

        const cosP = Math.cos(this.pitch);
        const lookFwd = new THREE.Vector3()
          .addScaledVector(surfNorth, -Math.cos(this.yaw) * cosP)
          .addScaledVector(surfRight, -Math.sin(this.yaw) * cosP)
          .addScaledVector(surfUp, Math.sin(this.pitch))
          .normalize();

        if (this.eyeView && (Math.abs(f) > 1e-4 || Math.abs(sd) > 1e-4)) {
          const fwdTang = this._v3c.copy(lookFwd).addScaledVector(surfUp, -lookFwd.dot(surfUp));
          if (fwdTang.lengthSq() < 1e-4) fwdTang.copy(surfNorth).multiplyScalar(-1);
          fwdTang.normalize();
          const rightTang = this._v3d.crossVectors(fwdTang, surfUp).normalize();
          const mvWorld = this._v3e.copy(fwdTang).multiplyScalar(f).addScaledVector(rightTang, sd);
          if (mvWorld.lengthSq() > 1e-6) {
            const mvMag = mvWorld.length();
            const stepLen = mvMag > 1.2 ? sp * Math.min(2.6, mvMag) : sp;
            mvWorld.normalize();
            const invDiskQ = this._q1.setFromRotationMatrix(this.disk.matrixWorld).invert();
            const mvLocal = mvWorld.applyQuaternion(invDiskQ);
            if (this.gm > 0.5) {
              const pSph = sphDir(gObs.lat, gObs.lon, this._v3);
              pSph.addScaledVector(mvLocal, stepLen / (DISK_RAD / Math.PI)).normalize();
              const newLat = THREE.MathUtils.clamp(
                Math.asin(THREE.MathUtils.clamp(pSph.y, -1, 1)) / RAD_DEG,
                -89.4,
                89.4
              );
              const newLon = Math.atan2(pSph.x, pSph.z) / RAD_DEG;
              const [px, py] = lonLatToPlaneXY(newLon, newLat);
              this.obs.u = THREE.MathUtils.clamp((px / DISK_RAD + 1) / 2, 0, 1);
              this.obs.v = THREE.MathUtils.clamp((py / DISK_RAD + 1) / 2, 0, 1);
            } else {
              const nu = this.obs.u + (mvLocal.x * stepLen) / PLANE_W;
              const nv = this.obs.v - (mvLocal.z * stepLen) / PLANE_W;
              if (this.inOuterExtent(nu, nv)) {
                this.obs.u = nu;
                this.obs.v = nv;
              }
            }
            this.obs.bonus = 0;
            let bob = 0;
            if (this.obs.agl <= 50) {
              this.walkBobPhase += dt * 11;
              bob = Math.abs(Math.sin(this.walkBobPhase)) * 0.22;
            }
            this.applyObserver(bob);
            this.scheduleObserverWeather(false);
          }
        }
        if (this.eyeView) {
          this.disk.updateMatrixWorld();
          const baseWorld = this._v3.copy(this.leuchtturm.group.position).applyMatrix4(this.disk.matrixWorld);
          const anchorWorld = this._v3d.copy(baseWorld).addScaledVector(surfUp, 1.5);

          // Keep eyeView camera strictly above the terrain & flat plane of inertia (y = 0)
          // when tilting upward in Walk 0m / 1 km / 10 km / 35 km / ISS 400k views.
          const isSeabedDive =
            this.mode === 'bathymetry' &&
            this.obs.ground < -100 &&
            this.obs.agl > 0 &&
            this.obs.agl <= 120;
          const lockAboveSurface = !underside && !isSeabedDive;

          const horizFwd = this._v3g
            .copy(surfNorth)
            .multiplyScalar(-Math.cos(this.yaw))
            .addScaledVector(surfRight, -Math.sin(this.yaw));
          if (horizFwd.lengthSq() < 1e-6) horizFwd.copy(surfNorth).multiplyScalar(-1);
          else horizFwd.normalize();

          const backoffPitch = lockAboveSurface && this.pitch > 0 ? 0 : this.pitch;
          const cosBP = Math.cos(backoffPitch);
          const backoffFwd = new THREE.Vector3()
            .addScaledVector(horizFwd, cosBP)
            .addScaledVector(surfUp, Math.sin(backoffPitch))
            .normalize();
          const overheadPull =
            lockAboveSurface && this.pitch > 0.25
              ? Math.max(0.22, Math.cos((this.pitch - 0.25) * 0.85))
              : 1;
          const effEyeZoom = this.eyeZoom * overheadPull;

          const camWorld = this._v3e
            .copy(anchorWorld)
            .addScaledVector(backoffFwd, -effEyeZoom)
            .addScaledVector(surfUp, Math.min(16, effEyeZoom * 0.12));

          if (lockAboveSurface) {
            this.invMatrix.copy(this.disk.matrixWorld).invert();
            const camLocal = camWorld.clone().applyMatrix4(this.invMatrix);
            if (this.gm < 0.5) {
              const [cLon, cLat] = planeXYToLonLat(camLocal.x, -camLocal.z);
              const camTerrainH =
                Math.max(0, this.effectiveH(this.hAt(cLon, cLat))) * this.uniforms.uHS.value;
              const minCamY = Math.max(1.6, camTerrainH + 1.35);
              if (camLocal.y < minCamY) {
                camLocal.y = minCamY;
                camWorld.copy(camLocal).applyMatrix4(this.disk.matrixWorld);
              }
            } else {
              const rGlobe = DISK_RAD / Math.PI;
              const dyC = camLocal.y - this.gY;
              const radNow = Math.hypot(camLocal.x, dyC, camLocal.z);
              const minR = rGlobe + 1.35;
              if (radNow < minR && radNow > 1e-4) {
                const sFix = minR / radNow;
                camLocal.x *= sFix;
                camLocal.y = this.gY + dyC * sFix;
                camLocal.z *= sFix;
                camWorld.copy(camLocal).applyMatrix4(this.disk.matrixWorld);
              }
            }
          }

          this.camera.position.copy(camWorld);
          this.camera.up.copy(surfUp);
          this.camera.lookAt(
            camWorld.x + lookFwd.x * 180,
            camWorld.y + lookFwd.y * 180,
            camWorld.z + lookFwd.z * 180
          );
          this.leuchtturm.group.visible = this.eyeZoom > 6;
          this.npcAltHandle.visible = false;
          if (this.eyeZoom > 6) {
            this.leuchtturm.update(timeSec, Math.max(22, this.eyeZoom));
          }

          // Project crisp NPC movement indicator badge cleanly above Lighthouse finial
          if (this.eyeZoom > 6) {
            const topWorld = this._v3.copy(baseWorld).addScaledVector(surfUp, 4.6);
            topWorld.project(this.camera);
            const inView = topWorld.z < 1 && Math.abs(topWorld.x) < 1.02 && Math.abs(topWorld.y) < 1.02;
            this.npcHintEl.style.display = inView ? 'block' : 'none';
            if (inView) {
              const modeText =
                underside
                  ? 'Exploring Seabed'
                  : this.mode === 'bathymetry' && this.obs.ground < -100 && this.obs.agl <= 120
                    ? `Diving Seabed (${Math.round(this.obs.ground).toLocaleString('en-US')} m)`
                    : this.obs.agl <= 50
                      ? 'Walking Terrain'
                      : this.obs.agl >= 1000
                        ? `Flying ${this.obs.agl >= 10000 ? Math.round(this.obs.agl / 1000) : (this.obs.agl / 1000).toFixed(1)} km`
                        : `Hovering ${Math.round(this.obs.agl)} m`;
              this.npcHintEl.textContent = `🏮 ${modeText} · WASD to move`;
              this.npcHintEl.style.zIndex = '110000';
              this.npcHintEl.style.transform = `translate(${(topWorld.x * 0.5 + 0.5) * window.innerWidth}px,${
                (-topWorld.y * 0.5 + 0.5) * window.innerHeight
              }px) translate(-50%,-115%) scale(0.92)`;
            }
          } else {
            this.npcHintEl.style.display = 'none';
          }
        }
      } else {
        this.npcHintEl.style.display = 'none';
      }

      if (
        !this.eyeView &&
        !flightSnapNow.cockpitView &&
        !yachtSnapNow.bowView &&
        !issSnapNow.cockpitView &&
        !(this.cityPairFlightActive && this.cityPairFlightCamMode === 'cockpit')
      ) {
        let overlappingPairOrigin = false;
        if (showCityPair && this.cityPairStops.length > 0) {
          const og = this.obsGeo();
          for (const st of this.cityPairStops) {
            if (haversineKm(og.lat, og.lon, st.lat, st.lon) < 25) {
              overlappingPairOrigin = true;
              break;
            }
          }
        }
        this.leuchtturm.group.visible = !overlappingPairOrigin;
        this.npcAltHandle.visible = !overlappingPairOrigin;
        const camDist = this.camera.position.distanceTo(this.leuchtturm.group.position);
        this.leuchtturm.update(timeSec, camDist);

        // Show clean floating altitude badge while user drags/lifts the NPC directly in Map Orbit
        if (this.npcDragMode !== 'none' || this.obs.agl >= 500000) {
          this.disk.updateMatrixWorld();
          const topWorld = this._v3
            .set(0, 23.5, 0)
            .applyMatrix4(this.leuchtturm.group.matrixWorld);
          topWorld.project(this.camera);
          const inView = topWorld.z < 1 && Math.abs(topWorld.x) < 1.02 && Math.abs(topWorld.y) < 1.02;
          this.npcHintEl.style.display = inView ? 'block' : 'none';
          if (inView) {
            const altStr =
              this.obs.agl >= 1000
                ? `${Math.round(this.obs.agl / 1000).toLocaleString('en-US')} km`
                : `${Math.round(this.obs.agl)} m`;
            const tag =
              Math.abs(this.obs.agl - NPC_SUN_AGL_M) < 180000
                ? ' · Sun Level'
                : Math.abs(this.obs.agl - NPC_MOON_AGL_M) < 180000
                  ? ' · Moon Level'
                  : '';
            this.npcHintEl.textContent =
              this.npcDragMode === 'lift'
                ? `↕ ${altStr}${tag}`
                : `🏮 ${altStr}${tag} · Drag to slide · Orb to lift`;
            this.npcHintEl.style.zIndex = '110000';
            this.npcHintEl.style.transform = `translate(${(topWorld.x * 0.5 + 0.5) * window.innerWidth}px,${
              (-topWorld.y * 0.5 + 0.5) * window.innerHeight
            }px) translate(-50%,-120%) scale(0.92)`;
          }
        } else {
          this.npcHintEl.style.display = 'none';
        }

        const f =
          (this.keys.KeyW || this.keys.ArrowUp ? 1 : 0) -
          (this.keys.KeyS || this.keys.ArrowDown ? 1 : 0);
        const sd =
          (this.keys.KeyD || this.keys.ArrowRight ? 1 : 0) -
          (this.keys.KeyA || this.keys.ArrowLeft ? 1 : 0);
        const rot = (this.keys.KeyE ? 1 : 0) - (this.keys.KeyQ ? 1 : 0);
        const zm = (this.keys.KeyF ? 1 : 0) - (this.keys.KeyR ? 1 : 0);

        if (f || sd || rot || zm) {
          this.goal = null;
          if (this.ride) this.stopRide();
          const dist = this.camera.position.distanceTo(this.controls.target);
          const boost = this.keys.ShiftLeft || this.keys.ShiftRight ? 3.0 : 1.0;

          if ((f || sd) && this.wasdTarget === 'lighthouse') {
            // Walk/fly the Lighthouse NPC smoothly across the surface and glide the orbit camera with it
            const prevNpc = this.getNpcWorldPos(new THREE.Vector3());
            const stepScale = THREE.MathUtils.clamp(dist / 2200, 0.015, 0.14) * boost * dt;
            this.moveLighthouseAlongCamera(f, sd, stepScale);
            this.syncOrbitDeltaWithNpc(prevNpc);
          }

          if (this.gm > 0.5) {
            const off = this._v3.copy(this.camera.position).sub(this.controls.target);
            this._sph.setFromVector3(off);
            if (this.wasdTarget === 'map') {
              this._sph.theta -= sd * 0.65 * boost * dt;
              this._sph.phi = THREE.MathUtils.clamp(
                this._sph.phi - f * 0.6 * boost * dt,
                0.05,
                Math.PI - 0.05
              );
            }
            if (rot) this._sph.theta -= rot * 1.2 * dt;
            if (zm) {
              this._sph.radius = THREE.MathUtils.clamp(
                this._sph.radius * Math.exp(zm * 1.3 * boost * dt),
                8,
                90000
              );
            }
            off.setFromSpherical(this._sph);
            this.camera.position.copy(this.controls.target).add(off);
          } else {
            if (this.wasdTarget === 'map' && (f || sd)) {
              // Gentle part-for-part minimal map pan by default (Shift = 3x fast sweep)
              this.camera.getWorldDirection(this._v3);
              this._v3.y = 0;
              if (this._v3.lengthSq() < 1e-4) {
                this._v3.copy(this.camera.up).applyQuaternion(this.camera.quaternion);
                this._v3.y = 0;
              }
              if (this._v3.lengthSq() < 1e-6) this._v3.set(0, 0, -1);
              this._v3.normalize();
              const rt = this._v3b.set(-this._v3.z, 0, this._v3.x);
              const panSpeed = Math.max(dist, 30) * 0.52 * boost * dt;
              const mv = this._v3c
                .copy(this._v3)
                .multiplyScalar(f)
                .addScaledVector(rt, sd)
                .multiplyScalar(panSpeed);
              this.camera.position.add(mv);
              this.controls.target.add(mv);
            }

            if (rot || zm) {
              const off = this._v3.copy(this.camera.position).sub(this.controls.target);
              if (rot) off.applyAxisAngle(this._up, -rot * 1.25 * dt);
              if (zm) {
                const nextLen = THREE.MathUtils.clamp(
                  off.length() * Math.exp(zm * 1.35 * boost * dt),
                  8,
                  90000
                );
                off.setLength(nextLen);
              }
              this.camera.position.copy(this.controls.target).add(off);
            }
          }
        }
      }

      const a = astro(this.simT);
      this.uniforms.uDecLag.value = astro(this.simT - 30 * 864e5).sLat * RAD_DEG;
      this.uniforms.uSnow.value = this.layers.seasonalSnow && !isMagOnly ? 1 : 0;
      this.trackG.visible = this.layers.sunTrack && !isMagOnly && !underside;
      if (this.trackG.visible) this.updateAnalemma();
      this.moonTrackG.visible = this.layers.moonTrack && !isMagOnly && this.gm < 0.001;
      if (this.moonTrackG.visible) this.updateMoonAnalemma();

      const shaderLonOff = useSpin ? pivotRelDeg : 0;
      this.uniforms.uSun.value.set(a.sLat * RAD_DEG, (a.sLon + shaderLonOff) * RAD_DEG);
      this.uniforms.uMoon.value.set(a.mLat * RAD_DEG, (a.mLon + shaderLonOff) * RAD_DEG);
      this.uniforms.uMoonK.value = a.k;

      const showSM =
        (this.layers.sunMoon && !isMagOnly) ||
        (isMagOnly && this.layers.polarEclipseBeam);
      for (let i = 0; i < this.smGroup.length; i++) {
        this.smGroup[i].visible = showSM;
      }
      if (raceActive && this.raceSystem.getSnapshot().cameraMode === 'moon') {
        this.moon.visible = true;
      }

      gpos(a.sLon, a.sLat, HSUN, this._sunPos);
      gpos(a.mLon, a.mLat, HMOON, this._moonPos);
      this.sun.position.copy(this._sunPos);
      this.moon.position.copy(this._moonPos);
      this.updateGlobeBodies(a, showSM);

      this.setRing(this.sunRing, ((90 - a.sLat) / 180) * DISK_RAD, HSUN);
      this.setRing(this.moonRing, ((90 - a.mLat) / 180) * DISK_RAD, HMOON);
      this.setPin(this.sunPin, this._sunPos);
      this.setPin(this.moonPin, this._moonPos);

      // Update 3D Sun -> North Pole -> Moon Vortex Beam & Globe Umbral Cone
      const pvNow = computePolarVortexAlignment(this.simT, a);
      const showPolarBeam =
        (this.layers.polarEclipseBeam || this.eclipseCauseMode === 'polarVortex') &&
        this.gm < 0.08 &&
        !underside;
      this.polarVortexGroup.visible = showPolarBeam;
      if (showPolarBeam) {
        const chordAttr = this.sunMoonChordLine.geometry.attributes.position as THREE.BufferAttribute;
        chordAttr.setXYZ(0, this._sunPos.x, this._sunPos.y, this._sunPos.z);
        chordAttr.setXYZ(1, this._moonPos.x, this._moonPos.y, this._moonPos.z);
        chordAttr.needsUpdate = true;

        const groundAttr = this.sunMoonGroundLine.geometry.attributes.position as THREE.BufferAttribute;
        groundAttr.setXYZ(0, this._sunPos.x, 4, this._sunPos.z);
        groundAttr.setXYZ(1, this._moonPos.x, 4, this._moonPos.z);
        groundAttr.needsUpdate = true;

        const cx = THREE.MathUtils.lerp(this._sunPos.x, this._moonPos.x, pvNow.crossU);
        const cy = THREE.MathUtils.lerp(this._sunPos.y, this._moonPos.y, pvNow.crossU);
        const cz = THREE.MathUtils.lerp(this._sunPos.z, this._moonPos.z, pvNow.crossU);
        this.polarCrossMarker.position.set(cx, cy, cz);

        const isPinch = pvNow.status === 'polar-pinch';
        const isClearPass = pvNow.status === 'clear-pass';
        const isDirect = pvNow.status === 'direct-occultation';

        const chordMat = this.sunMoonChordLine.material as THREE.LineBasicMaterial;
        const groundMat = this.sunMoonGroundLine.material as THREE.LineBasicMaterial;
        const colMat = this.polarPinchColumn.material as THREE.MeshBasicMaterial;
        const ringMat = this.polarPinchRing.material as THREE.MeshBasicMaterial;
        const haloMat = this.polarPinchHalo.material as THREE.SpriteMaterial;
        const markerMat = this.polarCrossMarker.material as THREE.MeshBasicMaterial;

        const pulse = 0.85 + 0.15 * Math.sin(timeSec * 4.5);
        if (isPinch) {
          chordMat.color.setHex(0xf97316);
          groundMat.color.setHex(0xef4444);
          colMat.color.setHex(0xef4444);
          colMat.opacity = (0.34 + 0.24 * pvNow.pinchIntensity) * pulse;
          ringMat.color.setHex(0xfb7185);
          ringMat.opacity = 0.92;
          haloMat.opacity = (0.48 + 0.35 * pvNow.pinchIntensity) * pulse;
          markerMat.color.setHex(0xf87171);
          this.polarPinchRing.position.y = cy;
          this.polarPinchHalo.position.y = cy;
        } else if (isClearPass) {
          chordMat.color.setHex(0xfacc15);
          groundMat.color.setHex(0xf59e0b);
          colMat.color.setHex(0x38bdf8);
          colMat.opacity = 0.22;
          ringMat.color.setHex(0xfde047);
          ringMat.opacity = 0.72;
          haloMat.opacity = 0.18;
          markerMat.color.setHex(0xfde047);
          this.polarPinchRing.position.y = cy;
          this.polarPinchHalo.position.y = cy;
        } else if (isDirect) {
          chordMat.color.setHex(0xf43f5e);
          groundMat.color.setHex(0xfb7185);
          colMat.color.setHex(0x38bdf8);
          colMat.opacity = 0.16;
          ringMat.color.setHex(0x38bdf8);
          ringMat.opacity = 0.45;
          haloMat.opacity = 0.12;
          markerMat.color.setHex(0xf43f5e);
          this.polarPinchRing.position.y = (HSUN + HMOON) * 0.5;
          this.polarPinchHalo.position.y = (HSUN + HMOON) * 0.5;
        } else {
          chordMat.color.setHex(0x38bdf8);
          groundMat.color.setHex(0x0ea5e9);
          colMat.color.setHex(0x38bdf8);
          colMat.opacity = 0.18;
          ringMat.color.setHex(0x38bdf8);
          ringMat.opacity = 0.55;
          haloMat.opacity = 0.14;
          markerMat.color.setHex(0x38bdf8);
          this.polarPinchRing.position.y = (HSUN + HMOON) * 0.5;
          this.polarPinchHalo.position.y = (HSUN + HMOON) * 0.5;
        }
      }

      const showGlobeCone =
        this.eclipseCauseMode === 'globeUmbra' &&
        this.gm > 0.75 &&
        a.e / RAD_DEG > 158;
      this.globeUmbraGroup.visible = showGlobeCone;
      if (showGlobeCone) {
        const antiSun = sphDir(-a.sLat, normLon(a.sLon + 180), this._v3b).normalize();
        this.globeUmbraGroup.quaternion.setFromUnitVectors(this._up, antiSun);
        const coneMat = this.globeUmbraCone.material as THREE.MeshBasicMaterial;
        coneMat.opacity = pvNow.status === 'polar-pinch' ? 0.24 : 0.12;
      }

      // Pulse live Sun ground hotspot along the Analemma & project Cancer / Equinox / Capricorn date labels
      if (this.trackG.visible) {
        const hsSurfAdd = this.gm > 0.05 ? 4.8 : 3.2;
        const hsGroundLift = Math.max(3.2, this.effectiveH(this.hAt(a.sLon, a.sLat)) * this.uniforms.uHS.value + hsSurfAdd);
        const sSunNow = ((90 - a.sLat) / 180) * DISK_RAD;
        morphPos(sSunNow, a.sLon, hsGroundLift + 1.5, this.gK, this.gY, this._v3);
        this.anaSunHotspot.position.copy(this._v3);
        const hsPulse = 1 + 0.26 * Math.sin(timeSec * 5.2);
        this.anaSunHotspot.scale.set(28 * hsPulse, 28 * hsPulse, 1);
        morphPos(sSunNow, a.sLon, hsGroundLift, this.gK, this.gY, this._v3);
        this.anaSunHotspotRing.position.copy(this._v3);
        morphNormal(sSunNow, a.sLon, this.gK, this._v3b);
        this.anaSunHotspotRing.quaternion.setFromUnitVectors(this._up, this._v3b);
        this.anaSunHotspotRing.scale.setScalar(1 + 0.22 * Math.sin(timeSec * 5.2));

        const skyHNow = THREE.MathUtils.lerp(HSUN, 108, this.gm);
        morphPos(sSunNow, a.sLon, skyHNow, this.gK, this.gY, this._v3c);
        const showGlobeSunBeacon = this.gm > 0.12 && this.layers.sunMoon;
        this.anaGlobeSun.visible = showGlobeSunBeacon;
        this.anaGlobeRay.visible = this.gm > 0.04 && this.layers.sunMoon;
        if (this.anaGlobeSun.visible) {
          this.anaGlobeSun.position.copy(this._v3c);
        }
        if (this.anaGlobeRay.visible) {
          const rayAttr = this.anaGlobeRay.geometry.attributes.position as THREE.BufferAttribute;
          rayAttr.setXYZ(0, this._v3c.x, this._v3c.y, this._v3c.z);
          rayAttr.setXYZ(1, this._v3.x, this._v3.y, this._v3.z);
          rayAttr.needsUpdate = true;
        }

        const tropicNow = computeAnalemmaTropicState(this.simT, a.sLat);
        this.celestialPivot.updateMatrixWorld();
        const showAnaMetaByZoom = (curCamDist <= 2200 || this.anaMode || this.gm > 0.3) && this.layers.tropicLabels;
        const anaHudMinY = 98;
        const anaHudMaxY = window.innerHeight - 58;
        const isGlobe = this.gm > 0.25;
        if (isGlobe) {
          this._v3b.set(0, this.gY, 0).applyMatrix4(this.disk.matrixWorld);
        }
        for (let ki = 0; ki < this.anaKeyMeta.length; ki++) {
          const km = this.anaKeyMeta[ki];
          const isFlashing =
            this.layers.tropicLabels &&
            tropicNow.flashKind === km.kind &&
            (km.kind !== 'equinox' || tropicNow.phaseLabel.includes(km.dateStr));
          if (!this.layers.tropicLabels || (!showAnaMetaByZoom && !isFlashing)) {
            this._anaProjVis[ki] = false;
            continue;
          }
          this._v3.copy(km.pos).applyMatrix4(this.celestialPivot.matrixWorld);
          let frontOk = true;
          if (isGlobe) {
            this._v3c.copy(this._v3).sub(this._v3b).normalize();
            this._v3d.copy(this.camera.position).sub(this._v3).normalize();
            frontOk = this._v3c.dot(this._v3d) > -0.1;
          }
          this._v3.project(this.camera);
          const px = (this._v3.x * 0.5 + 0.5) * window.innerWidth;
          const py = (-this._v3.y * 0.5 + 0.5) * window.innerHeight;
          const inV =
            frontOk &&
            this._v3.z < 1 &&
            Math.abs(this._v3.x) < 1.02 &&
            Math.abs(this._v3.y) < 1.02 &&
            py >= anaHudMinY &&
            py <= anaHudMaxY;
          this._anaProjVis[ki] = inV;
          this._anaProjX[ki] = px;
          this._anaProjY[ki] = py;
        }
        const eqOverlap =
          this._anaProjVis[1] &&
          this._anaProjVis[3] &&
          Math.hypot(this._anaProjX[1] - this._anaProjX[3], this._anaProjY[1] - this._anaProjY[3]) < 120;
        for (let ki = 0; ki < this.anaKeyMeta.length; ki++) {
          const km = this.anaKeyMeta[ki];
          const inV = this._anaProjVis[ki];
          km.el.style.display = inV ? 'block' : 'none';
          if (!inV) continue;
          const isFlashing =
            tropicNow.flashKind === km.kind &&
            (km.kind !== 'equinox' || tropicNow.phaseLabel.includes(km.dateStr));
          km.el.textContent = isFlashing ? `✦ ${km.label} ✦` : km.label;
          km.el.style.backgroundColor = isFlashing ? 'rgba(245,158,11,0.9)' : 'rgba(6,11,22,0.78)';
          km.el.style.color = isFlashing ? '#020617' : km.kind === 'cancer' ? '#fdba74' : km.kind === 'capricorn' ? '#93c5fd' : '#67e8f9';
          km.el.style.padding = isFlashing ? '2px 7px' : '1px 5px';
          km.el.style.borderRadius = '6px';
          km.el.style.border = isFlashing ? '1px solid #fef08a' : '1px solid rgba(148,163,184,0.35)';
          const sc = isFlashing ? 1.02 + 0.06 * Math.sin(timeSec * 7.5) : 0.85;
          let xAnc = '-50%';
          if (eqOverlap && (ki === 1 || ki === 3)) {
            const leftIsVernal = this._anaProjX[1] <= this._anaProjX[3];
            xAnc = (ki === 1 ? leftIsVernal : !leftIsVernal) ? '-106%' : '6%';
          }
          km.el.style.transform = `translate(${this._anaProjX[ki].toFixed(1)}px,${this._anaProjY[ki].toFixed(1)}px) translate(${xAnc},-100%) scale(${sc})`;
        }
      } else {
        for (const km of this.anaKeyMeta) {
          if (km.el.style.display !== 'none') km.el.style.display = 'none';
        }
      }

      // Real-time 3D Lighthouse NPC Survey Gnomon Pole + Daylight Sun Shadow + 24h Shadow Curve + 1x Vit-D Ring
      const showShadowRig =
        this.leuchtturm.group.visible &&
        !isMagOnly &&
        !underside &&
        !raceActive &&
        this.obs.agl <= 1200;
      if (showShadowRig) {
        const gObsS = this.obsGeo();
        const sAzAlt = azAlt(gObsS.lat, gObsS.lon, a.sLat, a.sLon);
        const vitInfo = computeVitaminDInfo(sAzAlt.alt);
        const lScale = this.leuchtturm.group.scale.x;
        const shadowAnchor =
          this.obs.agl > 25 ? this.npcGroundRing.position : this.leuchtturm.group.position;

        const sObs = ((90 - gObsS.lat) / 180) * DISK_RAD;
        const surfN = morphNormal(sObs, gObsS.lon, this.gK, this._v3b).normalize();
        const lonRad = gObsS.lon * RAD_DEG;
        const th = this.gK * sObs;
        const nLoc = this._v3c
          .set(-Math.cos(th) * Math.sin(lonRad), Math.sin(th), -Math.cos(th) * Math.cos(lonRad));
        nLoc.addScaledVector(surfN, -nLoc.dot(surfN));
        if (nLoc.lengthSq() < 1e-6) nLoc.set(0, 0, -1);
        else nLoc.normalize();
        const eLoc = this._v3d.set(Math.cos(lonRad), 0, -Math.sin(lonRad));
        eLoc.addScaledVector(surfN, -eLoc.dot(surfN));
        eLoc.addScaledVector(nLoc, -eLoc.dot(nLoc));
        if (eLoc.lengthSq() < 1e-6) eLoc.crossVectors(nLoc, surfN);
        eLoc.normalize();
        const sLoc = this._v3g.copy(nLoc).negate();

        this.npcVitDRing.visible = true;
        this.npcVitDRing.position.copy(shadowAnchor);
        this.npcVitDRing.quaternion.copy(this.leuchtturm.group.quaternion);
        this.npcVitDRing.scale.setScalar(lScale);
        this.npcVitDRingMat.color.setHex(
          sAzAlt.alt <= 0.1 ? 0x64748b : vitInfo.vitDActive ? 0x34d399 : 0xf59e0b
        );
        this.npcVitDRingMat.opacity = sAzAlt.alt <= 0.1 ? 0.35 : 0.78;

        this.npcPoleGroup.visible = true;
        this.npcPoleGroup.position.copy(shadowAnchor);
        this.npcPoleGroup.quaternion.copy(this.leuchtturm.group.quaternion);
        this.npcPoleGroup.scale.setScalar(lScale);

        this._npcM4.makeBasis(eLoc, surfN, sLoc);
        this.npc24hShadowPivot.visible = true;
        this.npc24hShadowPivot.position.copy(shadowAnchor);
        this.npc24hShadowPivot.quaternion.setFromRotationMatrix(this._npcM4);
        this.npc24hShadowPivot.scale.setScalar(lScale);

        const key24 = `${gObsS.lat.toFixed(1)}_${gObsS.lon.toFixed(1)}_${a.sLat.toFixed(1)}`;
        if (key24 !== this.npc24hShadowKey) {
          this.npc24hShadowKey = key24;
          const attr24 = this.npc24hShadowLines.geometry.attributes.position as THREE.BufferAttribute;
          let segPtr = 0;
          let prevOk = false;
          let prevX = 0;
          let prevZ = 0;
          for (let i = 0; i <= 72; i++) {
            const sampleA = astro(this.simT + (i / 72 - 0.5) * 864e5);
            const sa24 = azAlt(gObsS.lat, gObsS.lon, sampleA.sLat, sampleA.sLon);
            const ok = sa24.alt > 1.2;
            if (ok) {
              const len24 = THREE.MathUtils.clamp(
                17.8 / Math.max(0.08, Math.tan(sa24.alt * RAD_DEG)),
                0.8,
                130
              );
              const az24 = sa24.az * RAD_DEG;
              const curX = -len24 * Math.sin(az24);
              const curZ = len24 * Math.cos(az24);
              if (prevOk && segPtr < 72) {
                attr24.setXYZ(segPtr * 2, prevX, 0.14, prevZ);
                attr24.setXYZ(segPtr * 2 + 1, curX, 0.14, curZ);
                segPtr++;
              }
              prevX = curX;
              prevZ = curZ;
            }
            prevOk = ok;
          }
          this.npc24hShadowLines.geometry.setDrawRange(0, segPtr * 2);
          attr24.needsUpdate = true;
        }

        if (sAzAlt.alt > 0.2) {
          this.npcShadowGroup.visible = true;
          this.npcShadowRod.visible = true;
          const azRad = sAzAlt.az * RAD_DEG;
          const shadowDir = this._v3e
            .copy(nLoc)
            .multiplyScalar(-Math.cos(azRad))
            .addScaledVector(eLoc, -Math.sin(azRad))
            .normalize();
          const shadowRight = this._v3f.crossVectors(surfN, shadowDir).normalize();
          this._npcM4.makeBasis(shadowRight, surfN, shadowDir);
          this.npcShadowGroup.position.copy(shadowAnchor);
          this.npcShadowGroup.quaternion.setFromRotationMatrix(this._npcM4);
          const lenScale = THREE.MathUtils.clamp(vitInfo.obsShadowRatio, 0.05, 7.5);
          this.npcShadowGroup.scale.set(lScale, lScale, lScale * lenScale);
          this.npcShadowMat.color.setHex(vitInfo.vitDActive ? 0x062c22 : 0x1e1b2e);
          this.npcShadowMat.opacity = vitInfo.vitDActive ? 0.72 : 0.56;

          const rodAttr = this.npcShadowRod.geometry.attributes.position as THREE.BufferAttribute;
          const rodLen = 17.8 * lScale * lenScale;
          rodAttr.setXYZ(
            0,
            shadowAnchor.x + surfN.x * 0.16 * lScale,
            shadowAnchor.y + surfN.y * 0.16 * lScale,
            shadowAnchor.z + surfN.z * 0.16 * lScale
          );
          rodAttr.setXYZ(
            1,
            shadowAnchor.x + shadowDir.x * rodLen + surfN.x * 0.16 * lScale,
            shadowAnchor.y + shadowDir.y * rodLen + surfN.y * 0.16 * lScale,
            shadowAnchor.z + shadowDir.z * rodLen + surfN.z * 0.16 * lScale
          );
          rodAttr.needsUpdate = true;
        } else {
          this.npcShadowGroup.visible = false;
          this.npcShadowRod.visible = false;
        }
      } else {
        this.npcShadowGroup.visible = false;
        this.npcPoleGroup.visible = false;
        this.npcShadowRod.visible = false;
        this.npc24hShadowPivot.visible = false;
        this.npcVitDRing.visible = false;
      }

      // Update Atmospheric Dome of Vision + Union Glacier / Punta Arenas 3D Camp Sundial, 24h Solar Arc & Sunrise/Sunset Rim Markers
      const showTfe = this.tfeUnionMode && !isMagOnly && !underside && !raceActive;
      const showVisionDome =
        (this.tfeUnionMode || this.layers.visionDome) && !isMagOnly && !underside && !raceActive;
      this.tfeGroup.visible = showVisionDome;
      if (showVisionDome) {
        const gObsDome = this.obsGeo();
        const stCoords = showTfe
          ? this.getStationCoords(this.tfeStationId)
          : { lat: gObsDome.lat, lon: gObsDome.lon, label: '' };
        const anchorLat = stCoords.lat;
        const anchorLon = stCoords.lon;
        const sAnchor = ((90 - anchorLat) / 180) * DISK_RAD;
        const hAnchor =
          Math.max(0, this.effectiveH(this.hAt(anchorLon, anchorLat))) * this.uniforms.uHS.value;
        const campAnchor = morphPos(sAnchor, anchorLon, hAnchor + 1.5, this.gK, this.gY, this._v3);
        const surfN = morphNormal(sAnchor, anchorLon, this.gK, this._v3b).normalize();
        const lonR = anchorLon * RAD_DEG;
        const thU = this.gK * sAnchor;
        const nLoc = this._v3c.set(
          -Math.cos(thU) * Math.sin(lonR),
          Math.sin(thU),
          -Math.cos(thU) * Math.cos(lonR)
        );
        nLoc.addScaledVector(surfN, -nLoc.dot(surfN));
        if (nLoc.lengthSq() < 1e-6) nLoc.set(0, 0, -1);
        else nLoc.normalize();
        const eLoc = this._v3d.set(Math.cos(lonR), 0, -Math.sin(lonR));
        eLoc.addScaledVector(surfN, -eLoc.dot(surfN));
        eLoc.addScaledVector(nLoc, -eLoc.dot(nLoc));
        if (eLoc.lengthSq() < 1e-6) eLoc.crossVectors(nLoc, surfN);
        eLoc.normalize();
        const sLoc = this._v3e.copy(nLoc).negate();

        this._tfeM4.makeBasis(eLoc, surfN, sLoc);
        this.tfeCampPivot.position.copy(campAnchor);
        this.tfeCampPivot.quaternion.setFromRotationMatrix(this._tfeM4);

        const telem = computeTfeUnionTelemetry(
          this.simT,
          a,
          this.domeHeight,
          this.domeConvexity,
          this.firmamentShape,
          this.firmamentWaterIor,
          this.firmamentShellThickness,
          anchorLat,
          anchorLon
        );
        const obsAzRad = telem.obsSunAz * RAD_DEG;
        const obsAltRad = Math.max(-5, telem.obsSunAlt) * RAD_DEG;
        const domeR = 112;
        const domeYScale = this.eyeView ? 1.0 : 0.44;
        this.tfeVisionDomeGroup.scale.set(1, domeYScale, 1);
        this.tfeVisionDomeGroup.visible = this.layers.visionDome || showTfe;

        const clampedAltRad = Math.max(0, telem.obsSunAlt) * RAD_DEG;
        const tipX = domeR * Math.cos(clampedAltRad) * Math.sin(obsAzRad);
        const tipY = domeR * domeYScale * Math.sin(clampedAltRad);
        const tipZ = -domeR * Math.cos(clampedAltRad) * Math.cos(obsAzRad);

        const obsAttr = this.tfeObservedBeam.geometry.attributes.position as THREE.BufferAttribute;
        obsAttr.setXYZ(0, 0, 0.4, 0);
        obsAttr.setXYZ(1, tipX, tipY, tipZ);
        obsAttr.needsUpdate = true;

        this.tfeObsOrb.position.set(tipX, tipY, tipZ);
        this.tfeObsOrb.visible = this.gm < 0.12 || !this.eyeView;
        this.tfeObsOrb.children[1].rotation.y = timeSec * 1.1;

        const ringKey = `${anchorLat.toFixed(2)}_${anchorLon.toFixed(2)}_${a.sLat.toFixed(2)}_${this.eyeView ? 1 : 0}`;
        if (ringKey !== this.tfeLastRingKey) {
          this.tfeLastRingKey = ringKey;
          const ringAttr = this.tfeObsOrbitRing.geometry.attributes.position as THREE.BufferAttribute;
          const baseMs = this.simT;
          for (let i = 0; i <= 64; i++) {
            const sampleA = astro(baseMs + (i / 64) * 864e5);
            const sa = azAlt(anchorLat, anchorLon, sampleA.sLat, sampleA.sLon);
            const rAz = sa.az * RAD_DEG;
            const rAlt = THREE.MathUtils.clamp(sa.alt, -12, 89) * RAD_DEG;
            const yScaleNow = sa.alt >= 0 ? domeYScale : domeYScale * 0.45;
            ringAttr.setXYZ(
              i,
              domeR * Math.cos(rAlt) * Math.sin(rAz),
              domeR * yScaleNow * Math.sin(rAlt),
              -domeR * Math.cos(rAlt) * Math.cos(rAz)
            );
          }
          ringAttr.needsUpdate = true;

          const ev = findStationSolarEvents(anchorLat, anchorLon, this.simT);
          this.tfeRingSunriseAz = ev.sunriseAzDeg;
          this.tfeRingSunsetAz = ev.sunsetAzDeg;
          this.tfeRingSunriseUtcMs = ev.sunriseUtcMs;
          this.tfeRingSunsetUtcMs = ev.sunsetUtcMs;
          if (ev.sunriseAzDeg !== null) {
            const srRad = ev.sunriseAzDeg * RAD_DEG;
            this.tfeSunriseMarker.position.set(
              domeR * Math.sin(srRad),
              0.9,
              -domeR * Math.cos(srRad)
            );
            this.tfeSunriseMarker.visible = true;
          } else {
            this.tfeSunriseMarker.visible = false;
          }
          if (ev.sunsetAzDeg !== null) {
            const ssRad = ev.sunsetAzDeg * RAD_DEG;
            this.tfeSunsetMarker.position.set(
              domeR * Math.sin(ssRad),
              0.9,
              -domeR * Math.cos(ssRad)
            );
            this.tfeSunsetMarker.visible = true;
          } else {
            this.tfeSunsetMarker.visible = false;
          }
        }

        const TFE_POLE_H = 18;
        const calcDialShadowLen = (altDeg: number) =>
          THREE.MathUtils.clamp(
            TFE_POLE_H / Math.max(0.18, Math.tan(Math.max(4, altDeg) * RAD_DEG)),
            7,
            45
          );

        const shLen = calcDialShadowLen(telem.obsSunAlt);
        const shAttr = this.tfeShadowBeam.geometry.attributes.position as THREE.BufferAttribute;
        shAttr.setXYZ(0, 0, 0.44, 0);
        shAttr.setXYZ(1, -shLen * Math.sin(obsAzRad), 0.44, shLen * Math.cos(obsAzRad));
        shAttr.needsUpdate = true;

        const flatAzRad = telem.flatSunAz * RAD_DEG;
        const flatShLen = calcDialShadowLen(telem.flatSunAlt);
        const flatShAttr = this.tfeFlatShadowBeam.geometry.attributes.position as THREE.BufferAttribute;
        flatShAttr.setXYZ(0, 0, 0.46, 0);
        flatShAttr.setXYZ(1, -flatShLen * Math.sin(flatAzRad), 0.46, flatShLen * Math.cos(flatAzRad));
        flatShAttr.needsUpdate = true;

        const secAzRad = telem.outerHotspotAz * RAD_DEG;
        const secShLen = calcDialShadowLen(telem.outerHotspotAlt);
        const secShAttr = this.tfeSecondSunShadowBeam.geometry.attributes.position as THREE.BufferAttribute;
        secShAttr.setXYZ(0, 0, 0.48, 0);
        secShAttr.setXYZ(1, -secShLen * Math.sin(secAzRad), 0.48, secShLen * Math.cos(secAzRad));
        secShAttr.needsUpdate = true;

        const shKey = `${showTfe ? 1 : 0}_${anchorLat.toFixed(2)}_${anchorLon.toFixed(2)}_${this.firmamentShape}_${a.sLat.toFixed(2)}_${Math.round(this.domeHeight)}_${this.domeConvexity.toFixed(2)}_${this.firmamentWaterIor.toFixed(3)}_${Math.round(this.firmamentShellThickness)}`;
        if (showTfe && shKey !== this.tfeShadowCacheKey) {
          this.tfeShadowCacheKey = shKey;
          const obsLoopAttr = this.tfeObsShadowLoop.geometry.attributes.position as THREE.BufferAttribute;
          const flatArcAttr = this.tfeFlatShadowArc.geometry.attributes.position as THREE.BufferAttribute;
          const secArcAttr = this.tfeSecondSunShadowArc.geometry.attributes.position as THREE.BufferAttribute;

          let prevFlatX = 0;
          let prevFlatZ = 0;
          let prevSecX = 0;
          let prevSecZ = 0;
          let flatSegs = 0;
          let secSegs = 0;

          for (let i = 0; i <= 72; i++) {
            const sA = astro(this.simT + (i / 72) * 864e5);
            const sObs24 = azAlt(anchorLat, anchorLon, sA.sLat, sA.sLon);
            const oLen = calcDialShadowLen(sObs24.alt);
            const oAz = sObs24.az * RAD_DEG;
            if (i < 72) {
              obsLoopAttr.setXYZ(i, -oLen * Math.sin(oAz), 0.42, oLen * Math.cos(oAz));
            }

            const sunP = gpos(sA.sLon, sA.sLat, HSUN, this._v3f);
            const fSight = computeFlatDiskSightline(anchorLat, anchorLon, sunP.x, sunP.y, sunP.z);
            const fLen = calcDialShadowLen(fSight.elevDeg);
            const fAz = fSight.azDeg * RAD_DEG;
            const fx = -fLen * Math.sin(fAz);
            const fz = fLen * Math.cos(fAz);
            if (i > 0 && flatSegs < 72) {
              flatArcAttr.setXYZ(flatSegs * 2, prevFlatX, 0.45, prevFlatZ);
              flatArcAttr.setXYZ(flatSegs * 2 + 1, fx, 0.45, fz);
              flatSegs++;
            }
            prevFlatX = fx;
            prevFlatZ = fz;

            const dFocus = solveDomeCausticFocus(
              sunP.x,
              sunP.y,
              sunP.z,
              this.domeHeight,
              this.domeConvexity,
              undefined,
              this.firmamentShape,
              this.firmamentWaterIor,
              this.firmamentShellThickness
            );
            const hSight = computeFlatDiskSightline(
              anchorLat,
              anchorLon,
              dFocus.hotX,
              Math.min(260, Math.max(26, dFocus.hotY)),
              dFocus.hotZ
            );
            const hLen = calcDialShadowLen(hSight.elevDeg);
            const hAz = hSight.azDeg * RAD_DEG;
            const hx = -hLen * Math.sin(hAz);
            const hz = hLen * Math.cos(hAz);
            if (i > 0 && secSegs < 72) {
              secArcAttr.setXYZ(secSegs * 2, prevSecX, 0.47, prevSecZ);
              secArcAttr.setXYZ(secSegs * 2 + 1, hx, 0.47, hz);
              secSegs++;
            }
            prevSecX = hx;
            prevSecZ = hz;
          }

          obsLoopAttr.needsUpdate = true;
          this.tfeFlatShadowArc.geometry.setDrawRange(0, flatSegs * 2);
          flatArcAttr.needsUpdate = true;
          this.tfeSecondSunShadowArc.geometry.setDrawRange(0, secSegs * 2);
          secArcAttr.needsUpdate = true;
        }

        const isFlatView = this.gm < 0.08;
        this.tfeFlatBeam.visible = showTfe && isFlatView;
        this.tfeCuspBeam.visible = showTfe && isFlatView && this.tfeStationId === 'unionGlacier';
        this.tfeSunToDomeRay.visible = isFlatView && !this.eyeView;
        this.tfeBendArc.visible = showTfe && isFlatView && !this.eyeView;
        this.tfeRimStarRing.visible = showTfe && isFlatView && this.stripDaylightForStars && !this.eyeView;
        this.tfeDialRing.visible = showTfe && !this.eyeView;
        this.tfeDialCross.visible = showTfe && !this.eyeView;
        this.tfeObservedBeam.visible = showTfe || obsAltRad >= -0.05;
        this.tfeShadowBeam.visible = showTfe && !this.eyeView;
        this.tfeFlatShadowBeam.visible = showTfe && isFlatView && !this.eyeView;
        this.tfeSecondSunShadowBeam.visible = showTfe && isFlatView && !this.eyeView && this.tfeStationId === 'unionGlacier';
        this.tfeObsShadowLoop.visible = showTfe && !this.eyeView;
        this.tfeFlatShadowArc.visible = showTfe && isFlatView && !this.eyeView;
        this.tfeSecondSunShadowArc.visible = showTfe && isFlatView && !this.eyeView && this.tfeStationId === 'unionGlacier';
        this.tfePoleGroup.visible = showTfe && !this.eyeView;

        if (isFlatView) {
          this.tfeCampPivot.updateMatrixWorld();
          this._v3g.copy(this.tfeObsOrb.position).applyMatrix4(this.tfeCampPivot.matrixWorld);
          const domeRayAttr = this.tfeSunToDomeRay.geometry.attributes.position as THREE.BufferAttribute;
          domeRayAttr.setXYZ(0, this._sunPos.x, this._sunPos.y, this._sunPos.z);
          domeRayAttr.setXYZ(1, this._v3g.x, this._v3g.y, this._v3g.z);
          domeRayAttr.needsUpdate = true;
        }

        if (showTfe && isFlatView) {
          const flatAttr = this.tfeFlatBeam.geometry.attributes.position as THREE.BufferAttribute;
          flatAttr.setXYZ(0, campAnchor.x, campAnchor.y, campAnchor.z);
          flatAttr.setXYZ(1, this._sunPos.x, this._sunPos.y, this._sunPos.z);
          flatAttr.needsUpdate = true;

          const cuspAttr = this.tfeCuspBeam.geometry.attributes.position as THREE.BufferAttribute;
          cuspAttr.setXYZ(0, campAnchor.x, campAnchor.y, campAnchor.z);
          cuspAttr.setXYZ(1, telem.cuspLocalX, telem.cuspLocalY, telem.cuspLocalZ);
          cuspAttr.needsUpdate = true;

          const arcAttr = this.tfeBendArc.geometry.attributes.position as THREE.BufferAttribute;
          const startAz = telem.flatSunAz * RAD_DEG;
          const deltaRad = telem.bendDeltaAzDeg * RAD_DEG;
          for (let i = 0; i <= 48; i++) {
            const azNow = startAz + (i / 48) * deltaRad;
            arcAttr.setXYZ(i, Math.sin(azNow) * 56, 1.4, -Math.cos(azNow) * 56);
          }
          arcAttr.needsUpdate = true;
        }

        // Update 3D TFE & Vision Dome DOM badges cleanly
        this.disk.updateMatrixWorld();
        const projBadge = (localPos: THREE.Vector3, pivotSpace: boolean, el: HTMLDivElement, showCond: boolean) => {
          if (!showCond) {
            this.syncLabelDom(el, false, 0, 0, 'translate(-50%,-50%)', 0.9, '');
            return;
          }
          this._v3f.copy(localPos).applyMatrix4(pivotSpace ? this.tfeCampPivot.matrixWorld : this.disk.matrixWorld);
          this._v3f.project(this.camera);
          const vis = this._v3f.z < 1 && Math.abs(this._v3f.x) < 1.02 && Math.abs(this._v3f.y) < 1.02;
          this.syncLabelDom(
            el,
            vis,
            (this._v3f.x * 0.5 + 0.5) * window.innerWidth,
            (-this._v3f.y * 0.5 + 0.5) * window.innerHeight,
            'translate(-50%,-120%)',
            0.9,
            '18'
          );
        };
        const altPrefix = telem.obsSunAlt >= 0 ? '+' : '';
        this.tfeObsLabelEl.textContent = `◎ Sun (${Math.round(telem.obsSunAz)}° · ${altPrefix}${telem.obsSunAlt.toFixed(1)}°)`;
        this.tfeFlatLabelEl.textContent = `⟶ Flat Ray (${Math.round(telem.flatSunAz)}° · Δ${Math.round(Math.abs(telem.bendDeltaAzDeg))}°)`;
        const fmtUtcHm = (ms: number | null) => {
          if (ms === null) return '';
          const d = new Date(ms);
          return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')} UTC`;
        };
        if (this.tfeRingSunriseAz !== null) {
          this.tfeEastEl.textContent = `🌅 Sunrise ${Math.round(this.tfeRingSunriseAz)}° · ${fmtUtcHm(this.tfeRingSunriseUtcMs)}`;
        }
        if (this.tfeRingSunsetAz !== null) {
          this.tfeWestEl.textContent = `🌇 Sunset ${Math.round(this.tfeRingSunsetAz)}° · ${fmtUtcHm(this.tfeRingSunsetUtcMs)}`;
        }
        projBadge(this._v3g.set(0, 1.2, -domeR - 4), true, this.tfeNorthEl, !this.eyeView);
        projBadge(this._v3g.set(0, 1.2, domeR + 4), true, this.tfeSouthEl, !this.eyeView);
        projBadge(
          this.tfeSunriseMarker.position,
          true,
          this.tfeEastEl,
          this.tfeSunriseMarker.visible && this.tfeRingSunriseAz !== null
        );
        projBadge(
          this.tfeSunsetMarker.position,
          true,
          this.tfeWestEl,
          this.tfeSunsetMarker.visible && this.tfeRingSunsetAz !== null
        );
        projBadge(this.tfeObsOrb.position, true, this.tfeObsLabelEl, !this.eyeView || isFlatView);
        projBadge(
          this._v3g.lerpVectors(campAnchor, this._sunPos, 0.36),
          false,
          this.tfeFlatLabelEl,
          showTfe && isFlatView && !this.eyeView
        );
      } else {
        this.syncLabelDom(this.tfeNorthEl, false, 0, 0, 'translate(-50%,-50%)', 0.9, '');
        this.syncLabelDom(this.tfeSouthEl, false, 0, 0, 'translate(-50%,-50%)', 0.9, '');
        this.syncLabelDom(this.tfeEastEl, false, 0, 0, 'translate(-50%,-50%)', 0.9, '');
        this.syncLabelDom(this.tfeWestEl, false, 0, 0, 'translate(-50%,-50%)', 0.9, '');
        this.syncLabelDom(this.tfeObsLabelEl, false, 0, 0, 'translate(-50%,-50%)', 0.9, '');
        this.syncLabelDom(this.tfeFlatLabelEl, false, 0, 0, 'translate(-50%,-50%)', 0.9, '');
      }

      const moonMat = this.moon.material as THREE.ShaderMaterial;
      moonMat.uniforms.uE.value = a.e;
      moonMat.uniforms.uS.value = a.waxing ? 1 : -1;
      const eclNow = computeLunarEclipseState(this.simT, a);
      moonMat.uniforms.uEclipseActive.value = eclNow.active ? 1 : 0;
      moonMat.uniforms.uEclipseInt.value = eclNow.intensity;
      moonMat.uniforms.uUmbraOff.value.set(eclNow.umbraOffsetX, eclNow.umbraOffsetY);

      const moonGlowMat = this.moonGlow.material as THREE.SpriteMaterial;
      if (eclNow.active && eclNow.intensity > 0.3) {
        const bMix = THREE.MathUtils.clamp((eclNow.intensity - 0.3) / 0.7, 0, 1);
        moonGlowMat.color.setRGB(
          THREE.MathUtils.lerp(1.0, 0.94, bMix),
          THREE.MathUtils.lerp(0.89, 0.36, bMix),
          THREE.MathUtils.lerp(0.51, 0.08, bMix)
        );
      } else {
        moonGlowMat.color.setRGB(1.0, 0.89, 0.51);
      }

      // Orient the 3D Moon toward camera rotated dynamically by the NPC observer's parallactic angle
      this.celestialPivot.updateMatrixWorld();
      const gObsM = this.obsGeo();
      const sObsM = ((90 - gObsM.lat) / 180) * DISK_RAD;
      const obsZenithWorld = morphNormal(sObsM, gObsM.lon, this.gK, this._v3b)
        .multiplyScalar(this.getSideSign())
        .transformDirection(this.disk.matrixWorld)
        .normalize();
      const moonWorldPos = this.moon.getWorldPosition(this._v3);
      const toCam = this._v3c.copy(this.camera.position).sub(moonWorldPos);
      if (toCam.lengthSq() < 1e-6) toCam.set(0, 0, 1);
      else toCam.normalize();

      const parRad = computeLunarParallacticAngleDeg(gObsM.lat, gObsM.lon, a.mLat, a.mLon) * RAD_DEG;
      const screenRight = this._v3d.crossVectors(obsZenithWorld, toCam);
      if (screenRight.lengthSq() < 1e-5) {
        screenRight.crossVectors(this.camera.up, toCam);
      }
      if (screenRight.lengthSq() < 1e-5) screenRight.set(1, 0, 0);
      else screenRight.normalize();
      const zenOrtho = this._v3e.crossVectors(toCam, screenRight).normalize();

      const moonUp = this._v3f
        .copy(zenOrtho)
        .multiplyScalar(Math.cos(parRad))
        .addScaledVector(screenRight, Math.sin(parRad))
        .normalize();
      const moonRight = this._v3g.crossVectors(moonUp, toCam).normalize();
      const moonUpOrtho = zenOrtho.crossVectors(toCam, moonRight).normalize();
      this._m4.makeBasis(moonRight, moonUpOrtho, toCam);
      this._q1.setFromRotationMatrix(this._m4);
      this._q2.setFromRotationMatrix(this.celestialPivot.matrixWorld).invert();
      this.moon.quaternion.copy(this._q2).multiply(this._q1);

      if (this.ride && !this.eyeView) {
        this.disk.updateMatrixWorld();
        const sw = this.sun.getWorldPosition(this._v3);
        const gw = new THREE.Vector3(sw.x, 0, sw.z);
        const cw = this._v3c.set(0, 0, 0).applyMatrix4(this.disk.matrixWorld);
        const out = gw.clone().sub(cw);
        out.y = 0;
        if (out.lengthSq() < 1) out.set(0, 0, 1);
        out.normalize();
        const desiredPos = sw.clone().addScaledVector(out, 430).add(new THREE.Vector3(0, 230, 0));
        this.camera.position.lerp(desiredPos, 1 - Math.exp(-4.0 * dt));
        this.controls.target.lerp(gw.clone().lerp(cw, 0.2), 1 - Math.exp(-5.0 * dt));
        this.camera.lookAt(this.controls.target);
      }

      // Update NASA LiDAR high-res 3D bare-earth terrain patch & CERN LHC local ring engine
      if (this.mode === 'lidarXray' && this.lidarPatchMesh && this.gm < 0.001 && !underside) {
        const sLat = Number(this.lidarPatchMesh.userData.lat ?? 0);
        const sLon = Number(this.lidarPatchMesh.userData.lon ?? 0);
        const sAlt = Number(this.lidarPatchMesh.userData.alt ?? 0);
        const ss = ((90 - sLat) / 180) * DISK_RAD;
        morphPos(ss, sLon, sAlt * this.uniforms.uHS.value, this.gK, this.gY, this.lidarPatchGroup.position);
        const pn = morphNormal(ss, sLon, this.gK, this._v3b);
        this.lidarPatchGroup.quaternion.setFromUnitVectors(this._up, pn);
        this.lidarPatchGroup.visible = true;
      } else {
        this.lidarPatchGroup.visible = false;
      }

      const showCern = this.cernActive && this.gm < 0.001 && !underside;
      this.magSystem.cernGroup.visible = showCern;
      if (showCern) {
        const cLat = 46.233;
        const cLon = 6.0557;
        const cs = ((90 - cLat) / 180) * DISK_RAD;
        const ch = this.effectiveH(this.hAt(cLon, cLat)) * this.uniforms.uHS.value + 1.5;
        morphPos(cs, cLon, ch, this.gK, this.gY, this.magSystem.cernGroup.position);
        const cn = morphNormal(cs, cLon, this.gK, this._v3b);
        this.magSystem.cernGroup.quaternion.setFromUnitVectors(this._up, cn);

        this.magSystem.cernGroup.updateMatrixWorld();
        this._v3.set(0, 36, 0).applyMatrix4(this.magSystem.cernGroup.matrixWorld);
        this._v3.project(this.camera);
        const cInView =
          this._v3.z < 1 && Math.abs(this._v3.x) < 1.04 && Math.abs(this._v3.y) < 1.04;
        this.cernLabelEl.style.display = cInView ? 'block' : 'none';
        if (cInView) {
          this.cernLabelEl.style.transform = `translate(${(this._v3.x * 0.5 + 0.5) * window.innerWidth}px,${
            (-this._v3.y * 0.5 + 0.5) * window.innerHeight
          }px) translate(-50%,-100%) scale(0.86)`;
        }
      } else {
        this.cernLabelEl.style.display = 'none';
      }

      // Compute focus lat/lon for real 1000 km geodesic radius label culling
      let focusLat = 0;
      let focusLon = 0;
      let orbitCamDist = 9999;
      if (raceActive && !racePaused) {
        const pGeo = this.raceSystem.getPlayerLatLon();
        focusLat = pGeo.lat;
        focusLon = pGeo.lon;
        orbitCamDist = Math.max(280, raceZoomDist * 2.4);
      } else if (this.eyeView) {
        const g = this.obsGeo();
        focusLat = g.lat;
        focusLon = g.lon;
        orbitCamDist = this.eyeZoom;
      } else {
        orbitCamDist = this.camera.position.distanceTo(this.controls.target);
        this.disk.updateMatrixWorld();
        const lc = this.disk.worldToLocal(this._v3c.copy(this.controls.target));
        const lr = Math.hypot(lc.x, lc.z);
        if (lr < 5 && this.gm > 0.5) {
          const camLocal = this.disk.worldToLocal(this._v3.copy(this.camera.position)).normalize();
          focusLat = Math.asin(THREE.MathUtils.clamp(camLocal.y, -1, 1)) / RAD_DEG;
          focusLon = Math.atan2(camLocal.x, camLocal.z) / RAD_DEG;
        } else {
          const rr = Math.min(1, lr / DISK_RAD);
          focusLat = 90 - 180 * rr;
          focusLon = Math.atan2(lc.x, lc.z) / RAD_DEG;
        }
      }

      // Apply manual camera roll bank angle before label projection & rendering
      if (Math.abs(this.camRollDeg) > 0.05 && !(raceActive && !racePaused)) {
        this.camera.rotateZ(-this.camRollDeg * RAD_DEG);
        this.camera.updateMatrixWorld();
      }

      // Project 3D map labels with cached DOM updates so hidden/static labels trigger zero layout recalcs
      this.disk.updateMatrixWorld();
      const winW = this.container.clientWidth || window.innerWidth;
      const winH = this.container.clientHeight || window.innerHeight;

      // Keep standard 3D geography overlay active, draped, animated & clickable on top flat Plane of Inertia
      if (!this.freeFlightSystem.isActive() && this.geoOverlay3D) {
        const showStandardGeo =
          !isMagOnly &&
          !underside &&
          this.gm < 0.05 &&
          !this.localGroundState.active &&
          !raceActive;
        this.geoOverlay3D.setVisible(showStandardGeo);
        if (showStandardGeo) {
          const showAnyLabels =
            (this.layers.geoLabels || this.layers.cityLabels || this.layers.peakLabels) &&
            !this.eyeView;
          this.geoOverlay3D.setOptions({
            showBorders: true,
            showRivers: true,
            showCityBars: this.layers.cityLabels,
            showCityLabels: this.layers.cityLabels && !this.eyeView,
            showPeakLabels: this.layers.peakLabels && !this.eyeView,
            showGeoLabels: this.layers.geoLabels && !this.eyeView,
          });
          this.geoOverlay3D.setDetailTier(
            orbitCamDist < 620 || this.eyeView ? 'micro' : 'regional'
          );
          this.geoOverlay3D.updateFlow(timeSec, this.renderer.getPixelRatio(), orbitCamDist);
          if (showAnyLabels) {
            this.geoOverlay3D.updateLabels(
              this.camera,
              this.disk.matrixWorld,
              this.camera.position,
              winW,
              winH,
              true
            );
          }
        }
      }

      const showTimeZones =
        !isMagOnly &&
        !underside &&
        !this.localGroundState.active &&
        !this.freeFlightSystem.isActive() &&
        !raceActive &&
        (this.layers.radialTimeZones || this.layers.actualTimeZones);
      this.timeZonesOverlay.setVisible(
        showTimeZones && this.layers.radialTimeZones,
        showTimeZones && this.layers.actualTimeZones
      );
      this.timeZonesOverlay.update(
        this.gK,
        this.gY,
        normLon(a.sLon + shaderLonOff),
        this.camera,
        this.disk.matrixWorld,
        winW,
        winH,
        underside || !showTimeZones,
        a.sLat
      );

      const showHistNames =
        this.layers.historyNames &&
        !isMagOnly &&
        !underside &&
        !this.localGroundState.active &&
        !this.freeFlightSystem.isActive() &&
        !raceActive;
      this.historyNamesOverlay.setVisible(showHistNames);
      if (showHistNames) {
        this.historyNamesOverlay.update(
          this.gK,
          this.gY,
          this.camera,
          this.disk.matrixWorld,
          winW,
          winH,
          underside
        );
      }

      const geoOpts = this.geoOverlay3D?.getOptions();
      const geoOverlayVisible = Boolean(this.geoOverlay3D?.group.visible);
      const geoCityLabelsActive = Boolean(
        geoOverlayVisible && geoOpts?.showCityBars && (geoOpts?.showCityLabels ?? geoOpts?.showGeoLabels)
      );
      const geoPeakLabelsActive = Boolean(
        geoOverlayVisible && (geoOpts?.showPeakLabels ?? geoOpts?.showGeoLabels)
      );
      const starterCitiesOnly = geoOpts?.starterCitiesOnly ?? true;
      for (const it of this.labelItems) {
        const tp = it.entry.type;
        if (isMagOnly && tp !== 'mag') {
          if (it.lastVis) {
            it.el.style.display = 'none';
            it.lastVis = false;
          }
          continue;
        }
        this._v3.copy(it.p).applyMatrix4(this.disk.matrixWorld);
        const worldPos = this._v3b.copy(this._v3);
        this._v3.project(this.camera);

        let vis =
          this._v3.z < 1 && Math.abs(this._v3.x) < 1.05 && Math.abs(this._v3.y) < 1.05;
        if (tp === 'pk') vis = vis && this.layers.peakLabels && !underside && !geoPeakLabelsActive;
        else if (tp === 'city')
          vis =
            vis &&
            this.layers.cityLabels &&
            !underside &&
            !this.eyeView &&
            !geoCityLabelsActive &&
            (!starterCitiesOnly || STARTER_CITY_NAMES.has(it.entry.name));
        else if (tp === 'tr')
          vis = vis && this.layers.trenchLabels && (underside || this.gm > 0.5);
        else if (tp === 'lidar')
          vis =
            vis &&
            (this.mode === 'lidarXray' || this.layers.lidarLabels) &&
            !underside;
        else if (tp === 'mag')
          vis = vis && isMagOnly && this.gm < 0.001;
        else vis = vis && (this.layers.geoLabels || raceActive) && !this.eyeView;

        if (
          vis &&
          this.layers.antarcticaPins &&
          !underside &&
          (it.entry.id.startsWith('city:Antarctica:') || it.entry.name === 'Union Glacier Camp')
        ) {
          vis = false;
        }

        if (this.gm > 0.5 && vis) {
          const nr = this._v3d.copy(worldPos).normalize();
          const toCam = this._v3c.copy(this.camera.position).sub(worldPos);
          if (nr.dot(toCam) <= 0) vis = false;
        }

        const dd = this.camera.position.distanceTo(worldPos);
        const isPointType = tp === 'city' || tp === 'pk' || tp === 'tr' || tp === 'lidar';
        let geoKm = 0;

        if (vis && (isPointType || tp === 'geo')) {
          if (this.layers.autoCullZoomLabels) {
            if ((tp === 'city' || tp === 'pk') && orbitCamDist > 360) {
              vis = false;
            } else if (tp === 'lidar' && orbitCamDist > (this.mode === 'lidarXray' ? 1600 : 850)) {
              vis = false;
            } else if (tp === 'geo' && orbitCamDist > 1650 && !raceActive) {
              vis = false;
            }
          }
          if (vis && isPointType) {
            geoKm = haversineKm(focusLat, focusLon, it.entry.lat, it.entry.lon);
            if (this.eyeView) {
              if (geoKm > 1000 || dd < 8) vis = false;
            } else if (orbitCamDist < 950) {
              const maxRadiusKm = Math.max(850, orbitCamDist * 3.4);
              if (geoKm > maxRadiusKm) vis = false;
            }
          }
        }

        if (!vis) {
          if (it.lastVis) {
            it.el.style.display = 'none';
            it.lastVis = false;
          }
          continue;
        }

        if (!it.lastVis) {
          it.el.style.display = 'block';
          it.lastVis = true;
        }
        const refDist = this.eyeView ? 280 : raceActive ? 540 : 275;
        const rawSc = Math.pow(refDist / Math.max(dd, 130), 0.72);
        const sc =
          raceActive && tp === 'geo'
            ? Math.max(0.88, Math.min(1.16, rawSc))
            : Math.max(0.62, Math.min(1.04, rawSc));
        const distFade =
          isPointType && this.eyeView
            ? Math.max(0.38, 1 - (geoKm / 1000) * 0.58)
            : raceActive && tp === 'geo'
              ? 0.98
              : Math.max(0.45, Math.min(0.98, sc * 1.1));
        const opStr = distFade.toFixed(2);
        if (it.lastOpacity !== opStr) {
          it.el.style.opacity = opStr;
          it.lastOpacity = opStr;
        }
        const zStr = String(Math.round(1e5 - dd));
        if (it.lastZ !== zStr) {
          it.el.style.zIndex = zStr;
          it.lastZ = zStr;
        }
        const tx = (this._v3.x * 0.5 + 0.5) * winW;
        const ty = (-this._v3.y * 0.5 + 0.5) * winH;
        const trStr = `translate(${tx.toFixed(1)}px,${ty.toFixed(1)}px) translate(-50%,-100%) scale(${sc.toFixed(3)})`;
        if (it.lastTransform !== trStr) {
          it.el.style.transform = trStr;
          it.lastTransform = trStr;
        }
      }

      // Project crisp airport & yacht port badges on active routes
      if (this.layers.flightRoutes && !isMagOnly) {
        const anchors = this.flightSystem.getActiveStopAnchors();
        const activeKeys = new Set(anchors.map((a) => a.key));
        for (const [k, el] of this.airportLabelEls.entries()) {
          if (!activeKeys.has(k)) this.syncLabelDom(el, false, 0, 0, 'translate(-50%,-135%)', 1, '');
        }
        for (const aStop of anchors) {
          let el = this.airportLabelEls.get(aStop.key);
          if (!el) {
            el = document.createElement('div');
            el.className = 'map-label airport';
            el.textContent = `✈ ${aStop.iata} · ${aStop.city}`;
            el.onclick = (ev) => {
              ev.stopPropagation();
              this.setObserver(aStop.lon, aStop.lat, null, aStop.city);
              this.setEyeAltitudePreset('lighthouse');
            };
            this.labelLayer.appendChild(el);
            this.airportLabelEls.set(aStop.key, el);
          }
          this._v3.copy(aStop.pos).applyMatrix4(this.disk.matrixWorld);
          const worldPos = this._v3b.copy(this._v3);
          this._v3.project(this.camera);
          let vis = this._v3.z < 1 && Math.abs(this._v3.x) < 1.04 && Math.abs(this._v3.y) < 1.04;
          if (this.gm > 0.5 && vis) {
            const nr = this._v3d.copy(worldPos).normalize();
            const toCam = this._v3c.copy(this.camera.position).sub(worldPos);
            if (nr.dot(toCam) <= 0) vis = false;
          }
          const dd = vis ? this.camera.position.distanceTo(worldPos) : 0;
          const sc = vis ? Math.max(0.68, Math.min(1.0, Math.pow(360 / Math.max(dd, 140), 0.55))) : 1;
          this.syncLabelDom(
            el,
            vis,
            (this._v3.x * 0.5 + 0.5) * winW,
            (-this._v3.y * 0.5 + 0.5) * winH,
            'translate(-50%,-135%)',
            sc,
            String(Math.round(1.05e5 - dd))
          );
        }
      } else {
        for (const el of this.airportLabelEls.values()) {
          this.syncLabelDom(el, false, 0, 0, 'translate(-50%,-135%)', 1, '');
        }
      }

      if (showYachts) {
        const ports = this.yachtSystem.getActivePortAnchors();
        const activePortKeys = new Set(ports.map((p) => p.key));
        for (const [k, el] of this.portLabelEls.entries()) {
          if (!activePortKeys.has(k)) this.syncLabelDom(el, false, 0, 0, 'translate(-50%,-135%)', 1, '');
        }
        for (const pt of ports) {
          let el = this.portLabelEls.get(pt.key);
          if (!el) {
            el = document.createElement('div');
            el.className = 'map-label airport';
            el.style.borderColor = 'rgba(45, 212, 191, 0.55)';
            el.style.color = '#ccfbf1';
            el.textContent = `⛵ ${pt.code} · ${pt.name}`;
            el.onclick = (ev) => {
              ev.stopPropagation();
              this.setObserver(pt.lon, pt.lat, null, pt.name);
              this.setEyeAltitudePreset('lighthouse');
            };
            this.labelLayer.appendChild(el);
            this.portLabelEls.set(pt.key, el);
          }
          this._v3.copy(pt.pos).applyMatrix4(this.disk.matrixWorld);
          const worldPos = this._v3b.copy(this._v3);
          this._v3.project(this.camera);
          let vis = this._v3.z < 1 && Math.abs(this._v3.x) < 1.04 && Math.abs(this._v3.y) < 1.04;
          if (this.gm > 0.5 && vis) {
            const nr = this._v3d.copy(worldPos).normalize();
            const toCam = this._v3c.copy(this.camera.position).sub(worldPos);
            if (nr.dot(toCam) <= 0) vis = false;
          }
          const dd = vis ? this.camera.position.distanceTo(worldPos) : 0;
          const sc = vis ? Math.max(0.65, Math.min(0.95, Math.pow(360 / Math.max(dd, 140), 0.55))) : 1;
          this.syncLabelDom(
            el,
            vis,
            (this._v3.x * 0.5 + 0.5) * winW,
            (-this._v3.y * 0.5 + 0.5) * winH,
            'translate(-50%,-135%)',
            sc,
            String(Math.round(1.04e5 - dd))
          );
        }
      } else {
        for (const el of this.portLabelEls.values()) {
          this.syncLabelDom(el, false, 0, 0, 'translate(-50%,-135%)', 1, '');
        }
      }

      // Project live 3D Weather & Cloud Genus Callouts
      const wxSnapNow = showWx ? this.weatherSystem.getSnapshot() : null;
      const showWxLabels = Boolean(wxSnapNow && (this.mode === 'weather' || orbitCamDist < 1200) && wxSnapNow.stations.length > 0);
      if (showWxLabels && wxSnapNow) {
        const effScale = wxSnapNow.realAltMode
          ? Math.max(this.uniforms.uHS.value, 0.0022)
          : Math.max(this.uniforms.uHS.value * 1.35, 0.014);
        for (const st of wxSnapNow.stations) {
          let el = this.wxLabelEls.get(st.id);
          if (!el) {
            el = document.createElement('div');
            el.className = 'map-label wx';
            el.onclick = () => this.selectWeatherStation(st.id);
            this.labelLayer.appendChild(el);
            this.wxLabelEls.set(st.id, el);
          }

          const gM = Math.max(0, this.hAt(st.lon, st.lat));
          const topM = st.cloudTopM > 0 ? st.cloudTopM : 900;
          const altU = gM * this.uniforms.uHS.value + topM * effScale + 8;
          const ss = ((90 - st.lat) / 180) * DISK_RAD;
          morphPos(ss, st.lon, altU, this.gK, this.gY, this._v3);
          this._v3.applyMatrix4(this.disk.matrixWorld);
          const worldPos = this._v3b.copy(this._v3);
          this._v3.project(this.camera);

          let vis =
            this._v3.z < 1 && Math.abs(this._v3.x) < 1.04 && Math.abs(this._v3.y) < 1.04;
          if (this.gm > 0.5 && vis) {
            const nr = this._v3d.copy(worldPos).normalize();
            const toCam = this._v3c.copy(this.camera.position).sub(worldPos);
            if (nr.dot(toCam) <= 0) vis = false;
          }

          const geoKm = vis ? haversineKm(focusLat, focusLon, st.lat, st.lon) : 0;
          const isSel = st.id === wxSnapNow.selectedStationId;
          if (vis && !isSel && !this.eyeView && orbitCamDist < 950) {
            const maxR = Math.max(1300, orbitCamDist * 4.2);
            if (geoKm > maxR) vis = false;
          }
          if (vis && !isSel && orbitCamDist >= 1300) {
            // At full disk view show key selected/precipitating/storm stations cleanly without crowd
            const important = st.precipKind !== 'none' || st.cloudForm === 'cumulonimbus';
            if (!important && st.cloudTotalPct < 60) vis = false;
          }

          if (vis) {
            const precipBadge =
              st.precipKind === 'thunderstorm'
                ? ' ⛈'
                : st.precipKind === 'lightRain' || st.precipKind === 'drizzle'
                  ? ' 🌧 Light Rain'
                  : st.precipKind === 'heavyRain'
                    ? ' 🌧 Rain'
                    : st.precipKind === 'lightSnow' || st.precipKind === 'heavySnow'
                      ? ' 🌨 Snow'
                      : '';
            const altStr =
              st.cloudTopM > 0
                ? `${(st.cloudBaseM / 1000).toFixed(1)}–${(st.cloudTopM / 1000).toFixed(1)}km`
                : 'Clear';
            const nextTxt = `${st.name} · ${st.cloudName} (${altStr})${precipBadge}`;
            if (el.textContent !== nextTxt) el.textContent = nextTxt;
            const borderCol = isSel
              ? 'rgba(251, 191, 36, 0.9)'
              : st.precipKind !== 'none'
                ? 'rgba(56, 189, 248, 0.7)'
                : 'rgba(148, 163, 184, 0.35)';
            const dd = this.camera.position.distanceTo(worldPos);
            const sc = Math.max(0.55, Math.min(0.95, Math.pow(360 / Math.max(dd, 140), 0.55)));
            this.syncLabelDom(
              el,
              true,
              (this._v3.x * 0.5 + 0.5) * winW,
              (-this._v3.y * 0.5 + 0.5) * winH,
              'translate(-50%,-100%)',
              sc,
              String(Math.round(1.1e5 - dd)),
              borderCol
            );
          } else {
            this.syncLabelDom(el, false, 0, 0, 'translate(-50%,-100%)', 1, '');
          }
        }
      } else {
        for (const el of this.wxLabelEls.values()) {
          this.syncLabelDom(el, false, 0, 0, 'translate(-50%,-100%)', 1, '');
        }
      }

      // Update 3D "2nd Sun" Caustic Cusp & Nephroid across the main Earth Disk
      const showCusp = this.layers.secondSunCusp && !isMagOnly && this.gm < 0.001 && !underside;
      this.cuspGroup.visible = showCusp;
      if (showCusp) {
        const sunHorizLen = Math.hypot(this._sunPos.x, this._sunPos.z) || 1;
        // Direction away from the sun across the concave disk wall
        const dx = -this._sunPos.x / sunHorizLen;
        const dz = -this._sunPos.z / sunHorizLen;
        const ex = -dz;
        const ez = dx;

        const cuspR = DISK_RAD * 0.5;
        const cuspY = HSUN * 0.88;
        const cuspX = dx * cuspR;
        const cuspZ = dz * cuspR;

        this.cuspOrb.position.set(cuspX, cuspY, cuspZ);
        this.setPin(this.cuspPin, this.cuspOrb.position);

        // Parametric Nephroid caustic envelope inside disk rim
        const nephAttr = this.cuspNephroid.geometry.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i <= 128; i++) {
          const al = -Math.PI / 2 + (i / 128) * Math.PI;
          const uC = (DISK_RAD / 4) * (3 * Math.cos(al) - Math.cos(3 * al));
          const vC = (DISK_RAD / 4) * (3 * Math.sin(al) - Math.sin(3 * al));
          nephAttr.setXYZ(i, uC * dx + vC * ex, cuspY, uC * dz + vC * ez);
        }
        nephAttr.needsUpdate = true;

        // Reflected chord rays bounding off concave rim into the caustic focus
        const rayAttr = this.cuspRays.geometry.attributes.position as THREE.BufferAttribute;
        const rayCount = 26;
        for (let i = 0; i < rayCount; i++) {
          const al = -Math.PI / 2 + 0.06 + (i / (rayCount - 1)) * (Math.PI - 0.12);
          const ox = Math.cos(al) * dx + Math.sin(al) * ex;
          const oz = Math.cos(al) * dz + Math.sin(al) * ez;
          const px = DISK_RAD * ox;
          const pz = DISK_RAD * oz;
          const dn = -(dx * ox + dz * oz);
          const rx = dx - 2 * dn * -ox;
          const rz = dz - 2 * dn * -oz;
          const chordT = -2 * (px * rx + pz * rz);
          rayAttr.setXYZ(i * 2, px, cuspY, pz);
          rayAttr.setXYZ(i * 2 + 1, px + rx * chordT, cuspY, pz + rz * chordT);
        }
        rayAttr.needsUpdate = true;

        // Project 2nd Sun label in main window
        this.disk.updateMatrixWorld();
        this._v3.copy(this.cuspOrb.position).applyMatrix4(this.disk.matrixWorld);
        this._v3.project(this.camera);
        const cuspInView =
          this._v3.z < 1 && Math.abs(this._v3.x) < 1.05 && Math.abs(this._v3.y) < 1.05;
        this.cuspLabelEl.style.display = cuspInView ? 'block' : 'none';
        if (cuspInView) {
          this.cuspLabelEl.style.transform = `translate(${(this._v3.x * 0.5 + 0.5) * window.innerWidth}px,${
            (-this._v3.y * 0.5 + 0.5) * window.innerHeight
          }px) translate(-50%,-150%) scale(0.88)`;
        }
      } else {
        this.cuspLabelEl.style.display = 'none';
      }

      // Update Kobayashi Outer 32 Lands, glacial ice sheet, cold 2nd-Sun hotspot & caustic chord fan
      const showKobayashi =
        this.layers.kobayashiOuter && !isMagOnly && this.gm < 0.001 && !underside && !raceActive;
      const activeDomeCoords = showTfe
        ? this.getStationCoords(this.tfeStationId)
        : { lat: UNION_GLACIER_LAT, lon: UNION_GLACIER_LON };
      const sUnionK = ((90 - activeDomeCoords.lat) / 180) * DISK_RAD;
      const unionLocal =
        showKobayashi && showTfe
          ? morphPos(sUnionK, activeDomeCoords.lon, 4, this.gK, this.gY, this._v3b)
          : this._v3b.set(0, 0, 0);
      this.kobayashiSystem.update({
        visible: showKobayashi,
        sunLocalPos: this._sunPos,
        dayNight: this.layers.dayNight,
        timeSec,
        tfeUnionMode: showTfe,
        unionCampLocalPos: unionLocal,
        showCausticRays: this.layers.secondSunCusp,
        domeHeight: this.domeHeight,
        domeConvexity: this.domeConvexity,
        firmamentShape: this.firmamentShape,
        waterIor: this.firmamentWaterIor,
        shellThickness: this.firmamentShellThickness,
        selectedLandId: this.selectedKobayashiLandId,
      });

      // Update Keplerian Wandering Stars (Mercury, Venus, Mars, Jupiter, Saturn) inside Aqueous Firmament
      const gObsW = this.obsGeo();
      const showWanderers =
        this.layers.wanderingStars &&
        showKobayashi &&
        !this.localGroundState.active;
      this.wanderingStarsSystem.update({
        visible: showWanderers,
        simTimeMs: this.simT,
        timeSec,
        domeHeight: this.domeHeight,
        domeConvexity: this.domeConvexity,
        shellThickness: this.firmamentShellThickness,
        firmamentShape: this.firmamentShape,
        obsLat: gObsW.lat,
        obsLon: gObsW.lon,
      });
      const showWandererBadges =
        showWanderers &&
        (orbitCamDist >= 2450 ||
          this.layers.constellations ||
          this.layers.secondSunCusp ||
          showTfe ||
          this.stripDaylightForStars ||
          this.eyeView);
      if (showWandererBadges) {
        this.disk.updateMatrixWorld();
        for (const wEntry of this.wanderingStarsSystem.entries) {
          const el = this.wandererLabelEls.get(wEntry.id);
          if (!el) continue;
          const wt = wEntry.telemetry;
          const nextText = wt.isRetrograde ? `${wt.symbol} ${wt.name} ℞` : `${wt.symbol} ${wt.name}`;
          if (el.textContent !== nextText) el.textContent = nextText;
          this._v3.copy(wEntry.worldPos).applyMatrix4(this.disk.matrixWorld);
          const worldP = this._v3b.copy(this._v3);
          this._v3.project(this.camera);
          const vis =
            this._v3.z < 1 &&
            Math.abs(this._v3.x) < 1.03 &&
            Math.abs(this._v3.y) < 1.03;
          const dd = vis ? this.camera.position.distanceTo(worldP) : 0;
          const sc = vis ? Math.max(0.7, Math.min(0.95, Math.pow(1800 / Math.max(dd, 500), 0.25))) : 0.85;
          this.syncLabelDom(
            el,
            vis,
            (this._v3.x * 0.5 + 0.5) * winW,
            (-this._v3.y * 0.5 + 0.5) * winH,
            'translate(-50%,-155%)',
            sc,
            '18'
          );
        }
      } else {
        for (const el of this.wandererLabelEls.values()) {
          this.syncLabelDom(el, false, 0, 0, 'translate(-50%,-155%)', 0.85, '');
        }
      }

      // Update 3D Antarctica Research Station Pins & Clickable Badges
      const showAntPins =
        this.layers.antarcticaPins &&
        !isMagOnly &&
        !underside &&
        !raceActive &&
        !this.localGroundState.active;
      this.antarcticaPinsGroup.visible = showAntPins;
      if (showAntPins) {
        this.disk.updateMatrixWorld();
        const showBadges = !this.eyeView;
        const detailZoomT = THREE.MathUtils.clamp((1150 - orbitCamDist) / 700, 0, 1);
        const antCount = this.antarcticaPinEntries.length;
        const hudMinY = 102;
        const hudMaxY = winH - 58;
        if (this._antOrder.length !== antCount) {
          this._antOrder.length = antCount;
          for (let i = 0; i < antCount; i++) this._antOrder[i] = i;
        }
        for (let idx = 0; idx < antCount; idx++) {
          const entry = this.antarcticaPinEntries[idx];
          const st = entry.station;
          const ss = ((90 - st.lat) / 180) * DISK_RAD;
          const elevU = Math.max(0, this.hAt(st.lon, st.lat)) * this.uniforms.uHS.value;
          morphPos(ss, st.lon, elevU + 1.2, this.gK, this.gY, entry.pos);
          entry.holder.position.copy(entry.pos);
          const nrm = morphNormal(ss, st.lon, this.gK, this._v3d);
          entry.holder.quaternion.setFromUnitVectors(this._up, nrm);

          const isSel = this.selectedAntarcticaStationId === st.id;
          const pinScale = isSel
            ? 1.38 + 0.1 * Math.sin(timeSec * 3.8)
            : 0.88 + detailZoomT * 0.22;
          const flagScale = isSel ? 1.18 : 0.68 + detailZoomT * 0.36;
          entry.holder.scale.setScalar(pinScale);
          entry.flagPivot.scale.setScalar(flagScale);

          entry.holder.updateMatrixWorld();
          this.invMatrix.copy(entry.holder.matrixWorld).invert();
          this._v3.copy(this.camera.position).applyMatrix4(this.invMatrix);
          const breeze = 0.2 + 0.07 * Math.sin(timeSec * 2.6 + idx * 0.85);
          entry.flagPivot.rotation.y = Math.atan2(this._v3.x, this._v3.z) + breeze;

          (entry.ring.material as THREE.MeshBasicMaterial).opacity = isSel ? 0.95 : 0.55;

          if (entry.lastSel !== isSel) {
            entry.lastSel = isSel;
            entry.el.style.borderWidth = isSel ? '2px' : '1px';
            entry.el.style.boxShadow = isSel ? `0 0 12px ${st.countryColor}` : '';
          }

          if (!showBadges) {
            this._antProjVis[idx] = 0;
            continue;
          }
          this._v3.copy(entry.pos).addScaledVector(nrm, 20 * pinScale).applyMatrix4(this.disk.matrixWorld);
          const worldPos = this._v3b.copy(this._v3);
          this._v3.project(this.camera);
          const tx = (this._v3.x * 0.5 + 0.5) * winW;
          const ty = (-this._v3.y * 0.5 + 0.5) * winH;
          let vis =
            this._v3.z < 1 &&
            Math.abs(this._v3.x) < 1.04 &&
            Math.abs(this._v3.y) < 1.04 &&
            ty >= hudMinY &&
            ty <= hudMaxY;
          if (this.gm > 0.5 && vis) {
            const nr = this._v3d.copy(worldPos).normalize();
            const toCam = this._v3c.copy(this.camera.position).sub(worldPos);
            if (nr.dot(toCam) <= 0) vis = false;
          }
          const dd = vis ? this.camera.position.distanceTo(worldPos) : 99999;
          const sc = isSel
            ? 0.96
            : vis
              ? Math.max(0.62, Math.min(0.92, Math.pow(420 / Math.max(dd, 160), 0.45)))
              : 1;
          this._antProjVis[idx] = vis ? 1 : 0;
          this._antProjX[idx] = tx;
          this._antProjY[idx] = ty;
          this._antProjD[idx] = dd;
          this._antProjSc[idx] = sc;
        }
        this._antOrder.sort((a, b) => {
          const stA = this.antarcticaPinEntries[a].station.id;
          const stB = this.antarcticaPinEntries[b].station.id;
          const pA = stA === this.selectedAntarcticaStationId ? -2 : stA === 'union-glacier' ? -1 : 0;
          const pB = stB === this.selectedAntarcticaStationId ? -2 : stB === 'union-glacier' ? -1 : 0;
          if (pA !== pB) return pA - pB;
          return this._antProjD[a] - this._antProjD[b];
        });
        let accCount = 0;
        const minDx = 88 - detailZoomT * 44;
        const minDy = 23 - detailZoomT * 8;
        for (let oi = 0; oi < antCount; oi++) {
          const idx = this._antOrder[oi];
          const entry = this.antarcticaPinEntries[idx];
          const isSel = this.selectedAntarcticaStationId === entry.station.id;
          let vis = this._antProjVis[idx] === 1;
          const tx = this._antProjX[idx];
          const ty = this._antProjY[idx];
          if (vis && !isSel) {
            for (let ai = 0; ai < accCount; ai++) {
              if (
                Math.abs(tx - this._antAcceptedX[ai]) < minDx &&
                Math.abs(ty - this._antAcceptedY[ai]) < minDy
              ) {
                vis = false;
                break;
              }
            }
          }
          if (vis && accCount < 64) {
            this._antAcceptedX[accCount] = tx;
            this._antAcceptedY[accCount] = ty;
            accCount++;
          }
          this.syncLabelDom(
            entry.el,
            vis,
            tx,
            ty,
            'translate(-50%,-130%)',
            this._antProjSc[idx],
            isSel ? '109000' : String(Math.round(1.06e5 - this._antProjD[idx]))
          );
        }
      } else {
        for (const entry of this.antarcticaPinEntries) {
          this.syncLabelDom(entry.el, false, 0, 0, 'translate(-50%,-130%)', 1, '');
        }
      }
      const projKobaLabel = (
        localPos: THREE.Vector3,
        el: HTMLDivElement,
        showCond: boolean,
        zOrder = '16'
      ) => {
        if (!showCond) {
          this.syncLabelDom(el, false, 0, 0, 'translate(-50%,-50%)', 0.9, '');
          return;
        }
        this.disk.updateMatrixWorld();
        this._v3.copy(localPos).applyMatrix4(this.disk.matrixWorld);
        this._v3.project(this.camera);
        const tx = (this._v3.x * 0.5 + 0.5) * winW;
        const ty = (-this._v3.y * 0.5 + 0.5) * winH;
        const vis =
          this._v3.z < 1 &&
          Math.abs(this._v3.x) < 1.03 &&
          Math.abs(this._v3.y) < 1.03 &&
          ty >= 102 &&
          ty <= winH - 58;
        this.syncLabelDom(
          el,
          vis,
          tx,
          ty,
          'translate(-50%,-120%)',
          0.92,
          zOrder
        );
      };
      const npcAtOrBeyondAntarctica = gObsW.lat <= -60;
      const showKobaBadges = showKobayashi && !this.eyeView && npcAtOrBeyondAntarctica;
      const showKobaDetailAnchors = showKobaBadges && orbitCamDist <= 2450;
      const showKobaHotspotBadge =
        showKobayashi && (this.layers.secondSunCusp || showTfe);
      if (showKobaHotspotBadge) {
        const hotA = this.kobayashiSystem.anchors.hotspot;
        const hotSight = computeFlatDiskSightline(
          gObsW.lat,
          gObsW.lon,
          hotA.x,
          Math.max(26, hotA.y - 46),
          hotA.z
        );
        const hotAzRound = Math.round(hotSight.azDeg);
        const hotCard = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round((((hotSight.azDeg % 360) + 360) % 360) / 45) % 8];
        const nextHotLabel = `✦ Apparent 2nd Sun · Dome Caustic (${hotAzRound}° ${hotCard} · ${hotSight.elevDeg >= 0 ? '+' : ''}${hotSight.elevDeg.toFixed(1)}°)`;
        if (this.kobaHotspotLabelEl.textContent !== nextHotLabel) {
          this.kobaHotspotLabelEl.textContent = nextHotLabel;
        }
      }
      projKobaLabel(this.kobayashiSystem.anchors.n1Ring, this.kobaN1LabelEl, showKobaDetailAnchors);
      projKobaLabel(this.kobayashiSystem.anchors.landsCluster, this.kobaLandsLabelEl, showKobaBadges);
      projKobaLabel(this.kobayashiSystem.anchors.hotspot, this.kobaHotspotLabelEl, showKobaHotspotBadge, '18');
      projKobaLabel(this.kobayashiSystem.anchors.outerWall, this.kobaOuterRingLabelEl, showKobaDetailAnchors);

      this.kobayashiPinsGroup.visible = showKobayashi && !this.localGroundState.active;
      if (this.kobayashiPinsGroup.visible) {
        this.disk.updateMatrixWorld();
        const showPinLabelsByZoom = orbitCamDist <= 2150;
        for (const kEntry of this.kobayashiPinEntries) {
          const isSel = this.selectedKobayashiLandId === kEntry.land.id;
          const pinScale = isSel ? 1.48 + 0.14 * Math.sin(timeSec * 3.8) : 0.92;
          kEntry.holder.scale.setScalar(pinScale);
          (kEntry.ring.material as THREE.MeshBasicMaterial).opacity = isSel ? 0.96 : 0.56;

          if (!isSel && (!showKobaBadges || !showPinLabelsByZoom)) {
            this.syncLabelDom(kEntry.el, false, 0, 0, 'translate(-50%,-125%)', 1, '');
            continue;
          }
          this._v3.set(kEntry.pos.x, kEntry.pos.y + 15 * pinScale, kEntry.pos.z).applyMatrix4(this.disk.matrixWorld);
          const worldP = this._v3b.copy(this._v3);
          this._v3.project(this.camera);
          const ktx = (this._v3.x * 0.5 + 0.5) * winW;
          const kty = (-this._v3.y * 0.5 + 0.5) * winH;
          const vis =
            this._v3.z < 1 &&
            Math.abs(this._v3.x) < 1.03 &&
            Math.abs(this._v3.y) < 1.03 &&
            kty >= 102 &&
            kty <= winH - 58;
          const dd = vis ? this.camera.position.distanceTo(worldP) : 0;
          const sc = isSel
            ? 0.96
            : vis
              ? Math.max(0.58, Math.min(0.88, Math.pow(950 / Math.max(dd, 340), 0.42)))
              : 0.85;
          if (kEntry.lastSel !== isSel) {
            kEntry.lastSel = isSel;
            kEntry.el.style.borderWidth = isSel ? '2px' : '1px';
            kEntry.el.style.boxShadow = isSel ? `0 0 12px ${kEntry.land.accentHex}` : '';
          }
          this.syncLabelDom(
            kEntry.el,
            vis,
            ktx,
            kty,
            'translate(-50%,-125%)',
            sc,
            isSel ? '109500' : String(Math.round(9.8e4 - dd * 2))
          );
        }
      } else {
        for (const kEntry of this.kobayashiPinEntries) {
          this.syncLabelDom(kEntry.el, false, 0, 0, 'translate(-50%,-125%)', 1, '');
        }
      }

      if (this.layers.coffeeCup) {
        const g = this.obsGeo();
        const S = azAlt(g.lat, g.lon, a.sLat, a.sLon);
        this.callbacks.onCupCanvasUpdate?.(S.az, S.alt);
      }

      // Update procedural atmospheric Sky Dome & horizon haze for Eye View, Bow View and low-altitude scenic city framing
      const inCockpit = flightSnapNow.cockpitView;
      const inBow = yachtSnapNow.bowView;
      const inIssCupola = issSnapNow.cockpitView;
      const gObsSky = this.obsGeo();
      const sAltObs = azAlt(gObsSky.lat, gObsSky.lon, a.sLat, a.sLon).alt;
      const isTwilightMode = this.mode === 'twilight';
      const dayFactor = isTwilightMode
        ? THREE.MathUtils.clamp((sAltObs + 14) / 30, 0, 1)
        : THREE.MathUtils.clamp((sAltObs + 10) / 38, 0, 1);
      const racePlayerGeo = raceActive ? this.raceSystem.getPlayerLatLon() : null;
      const eyeAtmoFade = this.eyeView
        ? 1 - THREE.MathUtils.smoothstep(this.obs.agl, 35000, 550000)
        : 1;
      const inPairFly =
        this.cityPairFlightActive && this.cityPairFlightCamMode !== 'explore';
      const pairSkyFade = inPairFly
        ? 0.85 * (1 - THREE.MathUtils.smoothstep(this.cityPairFlightAltKm, 38, 220))
        : 0;
      const lowCamSky =
        this.eyeView
          ? 0.96 * eyeAtmoFade
          : inPairFly
            ? pairSkyFade
            : raceActive && !racePaused
              ? this.raceSystem.getTrackId() === 'iss-orbit'
                ? 0
                : 0.74
              : this.gm < 0.001 && !underside && !isMagOnly && curCamDist < 380
                ? THREE.MathUtils.clamp((380 - curCamDist) / 220, 0, 0.92)
                : 0;
      const skyOp = inCockpit || inIssCupola ? 0 : inBow ? 0.78 : lowCamSky;
      this.skyUniforms.uOpacity.value = skyOp;
      this.skyUniforms.uTwilight.value = isTwilightMode ? 1 : 0;
      this.skyDome.visible = skyOp > 0.01;
      if (this.skyDome.visible) {
        this.skyDome.position.copy(this.camera.position);
        this.disk.updateMatrixWorld();
        const skyLat =
          inPairFly
            ? this.cityPairFlightCurLat
            : racePlayerGeo && !racePaused
              ? racePlayerGeo.lat
              : gObsSky.lat;
        const skyLon =
          inPairFly
            ? this.cityPairFlightCurLon
            : racePlayerGeo && !racePaused
              ? racePlayerGeo.lon
              : gObsSky.lon;
        const sObs = ((90 - skyLat) / 180) * DISK_RAD;
        morphNormal(sObs, skyLon, this.gK, this.skyUniforms.uUp.value)
          .transformDirection(this.disk.matrixWorld)
          .normalize();
        const sunWorld = this.sun.getWorldPosition(this._v3);
        this.skyUniforms.uSunDir.value.copy(sunWorld).sub(this.camera.position).normalize();
        this.skyUniforms.uDayFactor.value = dayFactor;
        const fogCurve = THREE.MathUtils.smoothstep(dayFactor, 0.25, 0.85);
        const fogR = THREE.MathUtils.lerp(isTwilightMode ? 0.014 : 0.06, 0.56, fogCurve);
        const fogG = THREE.MathUtils.lerp(isTwilightMode ? 0.022 : 0.11, 0.78, fogCurve);
        const fogB = THREE.MathUtils.lerp(isTwilightMode ? 0.055 : 0.22, 0.96, fogCurve);
        this.sceneFog.color.setRGB(fogR, fogG, fogB);
        this.sceneFog.density = skyOp * (this.eyeView ? (isTwilightMode ? 0.00046 : 0.00058) : 0.00032);
      } else {
        this.sceneFog.density = 0;
      }

      if (this.stripDaylightForStars) {
        this.skyUniforms.uOpacity.value = Math.min(skyOp, 0.14);
        this.sceneFog.density *= 0.25;
      } else if (this.layers.constellations) {
        this.skyUniforms.uOpacity.value = Math.min(skyOp, dayFactor < 0.72 ? 0.36 : 0.62);
      }

      const showStarsOverlay = this.layers.constellations || this.stripDaylightForStars;
      this.constellationSystem.setSiderealRotation(this.simT);
      this.constellationSystem.setVisible(showStarsOverlay);
      if (showStarsOverlay || (this.gm <= 1e-4 && this.eyeView && (dayFactor < 0.78 || this.obs.agl > 180000))) {
        const starsMat = this.stars.material as THREE.PointsMaterial;
        this.farG.visible = true;
        this.stars.visible = true;
        if (this.gm <= 1e-4) this.sunFar.visible = false;
        const orbitalStarBoost = this.eyeView
          ? THREE.MathUtils.smoothstep(this.obs.agl, 120000, 600000) * 0.92
          : 0;
        starsMat.opacity = this.stripDaylightForStars
          ? 0.96
          : this.layers.constellations
            ? Math.max(0.72, THREE.MathUtils.clamp((0.88 - dayFactor) / 0.5, 0.35, 0.95))
            : Math.max(orbitalStarBoost, THREE.MathUtils.clamp((0.78 - dayFactor) / 0.55, 0, 0.95));
      }

      if (this.farG.visible) {
        this.farCam.position.copy(this.camera.position);
        this.farCam.quaternion.copy(this.camera.quaternion);
        this.farCam.fov = this.camera.fov;
        this.farCam.aspect = this.camera.aspect;
        this.farCam.updateProjectionMatrix();
      }

      // Project constellation labels when Constellation Sky layer or daylight-stripped star reveal is enabled
      if (showStarsOverlay && this.farG.visible && !underside) {
        this.constellationSystem.group.updateMatrixWorld();
        for (const anchor of this.constellationSystem.anchors) {
          const isFeaturedCon =
            anchor.id === 'cru' ||
            anchor.id === 'ori' ||
            anchor.id === 'uma' ||
            anchor.id === 'umi';
          let el = this.constellationLabelEls.get(anchor.id);
          if (!el) {
            el = document.createElement('div');
            el.className = 'map-label';
            el.style.color =
              anchor.hemisphere === 'north'
                ? '#7dd3fc'
                : anchor.hemisphere === 'south'
                  ? '#fde047'
                  : '#6ee7b7';
            el.style.borderColor =
              anchor.hemisphere === 'north'
                ? isFeaturedCon
                  ? 'rgba(125,211,252,0.75)'
                  : 'rgba(56,189,248,0.4)'
                : anchor.hemisphere === 'south'
                  ? isFeaturedCon
                    ? 'rgba(253,224,71,0.82)'
                    : 'rgba(245,158,11,0.4)'
                  : isFeaturedCon
                    ? 'rgba(110,231,183,0.78)'
                    : 'rgba(52,211,153,0.4)';
            el.style.background = isFeaturedCon ? 'rgba(4,9,22,0.82)' : 'rgba(4,9,22,0.68)';
            el.style.fontSize = isFeaturedCon ? '11px' : '10px';
            el.style.fontWeight = isFeaturedCon ? '700' : '500';
            el.style.pointerEvents = 'none';
            el.textContent = anchor.shortLabel;
            this.labelLayer.appendChild(el);
            this.constellationLabelEls.set(anchor.id, el);
          }
          this._v3.copy(anchor.localPos).applyMatrix4(this.constellationSystem.group.matrixWorld);
          this._v3.project(this.farCam);
          const vis =
            this._v3.z < 1 && Math.abs(this._v3.x) < 0.98 && Math.abs(this._v3.y) < 0.96;
          this.syncLabelDom(
            el,
            vis,
            (this._v3.x * 0.5 + 0.5) * window.innerWidth,
            (-this._v3.y * 0.5 + 0.5) * window.innerHeight,
            'translate(-50%,-50%)',
            isFeaturedCon ? 0.96 : 0.85,
            isFeaturedCon ? '14' : '12'
          );
        }
      } else {
        for (const el of this.constellationLabelEls.values()) {
          this.syncLabelDom(el, false, 0, 0, 'translate(-50%,-50%)', 0.88, '');
        }
      }

      // Gently boost orbital Sun Track visibility at 30,000+ km
      const trackOrbitBoost = THREE.MathUtils.smoothstep(curCamDist, 900, 2200);
      const trackChildren = this.trackG.children;
      for (let idx = 0; idx < 3 && idx < trackChildren.length; idx++) {
        const ch = trackChildren[idx];
        if (ch instanceof THREE.Line) {
          (ch.material as THREE.LineBasicMaterial).opacity = 0.35 + 0.22 * trackOrbitBoost;
        }
      }

      this.renderer.clear();
      if (this.farG.visible) {
        this.renderer.render(this.farScene, this.farCam);
        this.renderer.clearDepth();
      }
      this.renderer.render(this.scene, this.camera);

      const hudInterval = raceActive && !racePaused ? 0.1 : 0.25;
      if (
        raceStep.countdownChanged ||
        raceStep.checkpointJustPassed ||
        raceStep.justFinished ||
        (this.hudTimer += dt) > hudInterval
      ) {
        this.hudTimer = 0;
        this.emitSnapshot(a);
      }

      if (this.isSoftwareGl) this.afterDraw(tick);
      else this.frameId = requestAnimationFrame(tick);
    };

    if (this.isSoftwareGl) this.afterDraw(tick);
    else this.frameId = requestAnimationFrame(tick);
  }

  private syncLabelDom(
    el: HTMLElement,
    vis: boolean,
    tx: number,
    ty: number,
    translateOff: string,
    sc: number,
    zStr: string,
    borderColor = ''
  ) {
    let c = this._domVisCache.get(el);
    if (!c) {
      c = { vis: el.style.display !== 'none', transform: '', z: '', border: '' };
      this._domVisCache.set(el, c);
    }
    if (!vis) {
      if (c.vis) {
        el.style.display = 'none';
        c.vis = false;
      }
      return;
    }
    if (!c.vis) {
      el.style.display = 'block';
      c.vis = true;
    }
    const transform = `translate(${tx.toFixed(1)}px,${ty.toFixed(1)}px) ${translateOff} scale(${sc.toFixed(3)})`;
    if (c.transform !== transform) {
      el.style.transform = transform;
      c.transform = transform;
    }
    if (c.z !== zStr) {
      el.style.zIndex = zStr;
      c.z = zStr;
    }
    if (borderColor && c.border !== borderColor) {
      el.style.borderColor = borderColor;
      c.border = borderColor;
    }
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || !gl.fenceSync) {
      this.frameId = window.setTimeout(cb, 16);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 4);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 16);
      }
    };
    this.frameId = window.setTimeout(poll, 4);
  }

  private updateGlobeBodies(a: ReturnType<typeof astro>, show: boolean) {
    const moonMat = this.moon.material as THREE.ShaderMaterial;
    const sunMat = this.sun.material as THREE.MeshBasicMaterial;
    const sunGlowMat = this.sunGlow.material as THREE.SpriteMaterial;
    const sunFarMat = this.sunFar.material as THREE.MeshBasicMaterial;
    const sunFarGlowMat = this.sunFarGlow.material as THREE.SpriteMaterial;
    const starsMat = this.stars.material as THREE.PointsMaterial;

    const eclGlobe = computeLunarEclipseState(this.simT, a);
    moonMat.uniforms.uG.value = this.gm > 0.6 ? 1 : 0;
    const mGlowMat = this.moonGlow.material as THREE.SpriteMaterial;
    const baseGlowOp = eclGlobe.active && eclGlobe.intensity > 0.35
      ? 0.34 + 0.22 * eclGlobe.intensity
      : 0.14 + 0.34 * a.k;
    if (this.gm <= 1e-4) {
      this.farG.visible = false;
      this.moon.scale.setScalar(1);
      this.moonGlow.visible = true;
      mGlowMat.opacity = baseGlowOp;
      sunMat.opacity = 1;
      sunGlowMat.opacity = 1;
      return;
    }

    const sstep = (a0: number, b0: number, x: number) => {
      const t = Math.max(0, Math.min(1, (x - a0) / (b0 - a0)));
      return t * t * (3 - 2 * t);
    };

    this.celestialPivot.updateMatrixWorld();
    this.celestialPivot.matrixWorld.decompose(this._v3b, this._q2, this._v3c);
    const ds = sphDir(a.sLat, a.sLon, this._ds).applyQuaternion(this._q2);
    const dm = sphDir(a.mLat, a.mLon, this._dm).applyQuaternion(this._q2);
    const fs = sstep(0.75, 1, this.gm);
    const fm = sstep(0.55, 1, this.gm);

    morphPos(((90 - a.sLat) / 180) * DISK_RAD, a.sLon, HSUN, this.gK, this.gY, this.sun.position);
    sunMat.opacity = 1 - fs;
    sunGlowMat.opacity = 1 - fs;
    this.sun.visible = show && fs < 0.98;

    morphPos(((90 - a.mLat) / 180) * DISK_RAD, a.mLon, HMOON, this.gK, this.gY, this.moon.position);
    this.moon.position.lerp(dm.clone().multiplyScalar(MOON_DIST), fm);
    this.moon.scale.setScalar(1 + (MOON_RADIUS / 11 - 1) * fm);
    this.moonGlow.visible = true;
    mGlowMat.opacity = THREE.MathUtils.lerp(baseGlowOp, baseGlowOp * 0.72, fm);
    moonMat.uniforms.uL.value.copy(ds);

    this.farG.visible = true;
    starsMat.opacity = this.gm;
    this.stars.visible = this.gm > 0.3;
    this.sunFar.visible = show && fs > 0.01;
    this.sunFar.position.copy(ds).multiplyScalar(SUN_DIST);
    sunFarMat.opacity = fs;
    sunFarGlowMat.opacity = fs;
  }

  private emitSnapshot(a = astro(this.simT)) {
    const t = new Date(this.simT);
    const doy = Math.floor((this.simT - utcYearStartMs(t.getUTCFullYear())) / 864e5) + 1;
    const g = this.obsGeo();
    const S = azAlt(g.lat, g.lon, a.sLat, a.sLon);
    const M = azAlt(g.lat, g.lon, a.mLat, a.mLon);
    const dayBucket = Math.floor(this.simT / 864e5);
    const sunDayKey = `${dayBucket}:${g.lat.toFixed(2)}:${g.lon.toFixed(2)}`;
    if (sunDayKey !== this.lastSunDayKey) {
      this.lastSunDayKey = sunDayKey;
      const d0 = dayBucket * 864e5;
      let mn = 1e9;
      let mx = -1e9;
      for (let i = 0; i < 48; i++) {
        const q = astro(d0 + i * 18e5);
        const z = azAlt(g.lat, g.lon, q.sLat, q.sLon).alt;
        if (z < mn) mn = z;
        if (z > mx) mx = z;
      }
      this.lastSunDayMin = mn;
      this.lastSunDayMax = mx;
    }
    const mn = this.lastSunDayMin;
    const mx = this.lastSunDayMax;
    const underside = this.isUnderside(this.flipDeg);

    const telem = this.computeOrientationTelemetry();

    const rulerStats = this.computeRulerStats();
    const auroraRange = getAuroraLatRange(this.auroraSystem.getIntensity());
    const vitD = computeVitaminDInfo(S.alt);
    const tropicState = computeAnalemmaTropicState(this.simT, a.sLat);
    const eclState = computeLunarEclipseState(this.simT, a);
    const moonParDeg = computeLunarParallacticAngleDeg(g.lat, g.lon, a.mLat, a.mLon);
    const pvAlign = computePolarVortexAlignment(this.simT, a, eclState);
    const solState = computeSolarEclipseState(this.simT, g.lat, g.lon, a);
    const todH = (((this.simT % 864e5) + 864e5) % 864e5) / 36e5;
    const meanSunLon = normLon(180 - todH * 15);
    const solarEotMin = Math.round(normLon(a.sLon - meanSunLon) * 4 * 10) / 10;

    this.callbacks.onSnapshot({
      loaded: this.loaded,
      loadingText: this.loadingText,
      errorText: this.errorText,
      mode: this.mode,
      magneticPreset: this.magneticPreset,
      magneticFlowMode: this.magSystem.getFlowMode(),
      magnetismEnabled: this.layers.magDots || this.layers.magLines || this.layers.magRings,
      magDotScale: this.magSystem.getDotScale(),
      magLineWidth: this.magSystem.getLineWidth(),
      auroraIntensity: this.auroraSystem.getIntensity(),
      auroraMinLatDeg: auroraRange.minLatDeg,
      auroraMaxLatDeg: auroraRange.maxLatDeg,
      historyMapId: this.historyMapId,
      historyMapOpacity: this.historyMapOpacity,
      cernActive: this.cernActive,
      cernMode: this.cernMode,
      cernVortexTwist: this.cernVortexTwist,
      cernNullKm: this.magSystem.getCernNullDistanceKm(),
      globeMode: Boolean(this.gTarget),
      flipped: this.isUnderside(this.flipTargetDeg),
      flipDeg: Math.round(((this.flipDeg % 360) + 360) % 360),
      flipAxis: this.flipAxis,
      eyeView: this.eyeView,
      wasdTarget: this.wasdTarget,
      ride: this.ride,
      speedValue: this.speedValue,
      timeSpeed: this.moonAnaMode
        ? Math.round(LUNAR_DAY_MS / 1000) * this.timeDir
        : this.anaMode
          ? 86400 * this.timeDir
          : this.speed,
      timeSpeedMag: this.speedMag,
      timeDir: this.timeDir,
      simTimeMs: this.simT,
      dayOfYear: doy,
      exaggeration: Math.round(this.exBlend()),
      bandStep: this.uniforms.uBand.value,
      agl: this.localGroundState.active ? this.localEyeAglM : this.obs.agl,
      meshDetail: this.N,
      autoMeshLod: this.autoMeshLod,
      wireframeColor: this.wireframeColor,
      polarityDir: (this.magSystem.uniforms.uDir.value >= 0 ? 1 : -1) as 1 | -1,
      sunLat: a.sLat,
      sunLon: a.sLon,
      moonLat: a.mLat,
      moonLon: a.mLon,
      moonPhaseName: phaseName(a.k, a.waxing),
      moonIllumPct: Math.round(a.k * 100),
      lunarAgeDays: a.lunarAgeDays,
      lunarElongDeg: a.elongDeg,
      sunMoonSepDeg: a.e / RAD_DEG,
      lunarEclipseKind: eclState.kind,
      lunarEclipseIntensity: eclState.intensity,
      lunarEclipseLabel: eclState.label,
      moonParallacticDeg: Math.round(moonParDeg * 10) / 10,
      eclipseCauseMode: this.eclipseCauseMode,
      polarVortexMissKm: Math.round(pvAlign.poleMissKm),
      polarVortexLatSumDeg: Math.round(pvAlign.latSumDeg * 10) / 10,
      polarVortexStatus: pvAlign.status,
      solarEclipsePct: Math.round(solState.obscurationPct * 10) / 10,
      obsLat: g.lat,
      obsLon: g.lon,
      obsGroundAlt: this.localGroundState.active && this.localStage.getPack()
        ? Math.round(this.localStage.sampleGroundMetersAtXZ(this.localPosX, this.localPosZ))
        : this.obs.ground,
      obsAlt: this.localGroundState.active && this.localStage.getPack()
        ? Math.round(
            this.localStage.sampleGroundMetersAtXZ(this.localPosX, this.localPosZ) +
              this.localEyeAglM
          )
        : this.obs.alt,
      obsLocationLabel: this.resolveLocationLabel(g.lat, g.lon, this.obs.ground),
      obsWeather: { ...this.obsWeather },
      obsSunAlt: S.alt,
      obsSunAz: S.az,
      obsSunDayMin: mn,
      obsSunDayMax: mx,
      obsShadowRatio: vitD.obsShadowRatio,
      vitDActive: vitD.vitDActive,
      vitDRatePct: vitD.vitDRatePct,
      vitDWindowLabel: vitD.vitDWindowLabel,
      obsMoonAlt: M.alt,
      obsMoonAz: M.az,
      analemmaTropicPhase: tropicState.phaseLabel,
      analemmaFlashKind: tropicState.flashKind,
      analemmaFlashDateLabel: tropicState.flashDateLabel,
      solarEotMin,
      dataMin: this.stats.min,
      dataMax: this.stats.max,
      compassDeg: telem.compassDeg,
      compassHeading: `${telem.compassFocusLat.toFixed(1)}° ${telem.compassFocusLon.toFixed(1)}°`,
      compassEastLabel: underside ? 'W' : 'E',
      compassWestLabel: underside ? 'E' : 'W',
      compassHeadingDeg: telem.compassHeadingDeg,
      compassCardinal: telem.compassCardinal,
      compassFocusLat: telem.compassFocusLat,
      compassFocusLon: telem.compassFocusLon,
      gyroPitchDeg: telem.gyroPitchDeg,
      gyroRollDeg: telem.gyroRollDeg,
      gyroCamAltM: telem.gyroCamAltM,
      camDist: this.localGroundState.active
        ? Math.round(this.localEyeAglM)
        : this.eyeView
          ? Math.round(this.eyeZoom)
          : Math.round(this.camera.position.distanceTo(this.controls.target)),
      camRotDeg: Math.round(this.getCamRotDeg()),
      analemmaForegroundLock: this.analemmaForegroundLock,
      analemmaEarthSpinDeg: Math.round(this.analemmaEarthSpinDeg),
      analemmaEarthSpinAuto: this.analemmaEarthSpinAuto,
      activePresetLabel: this.activePresetLabel,
      activeEclipseId: this.activeEclipseId,
      activeDiversionId: this.activeDiversionId,
      selectedAntarcticaStationId: this.selectedAntarcticaStationId,
      selectedKobayashiLandId: this.selectedKobayashiLandId,
      tfeUnionMode: this.tfeUnionMode,
      tfeStationId: this.tfeStationId,
      stripDaylightForStars: this.stripDaylightForStars,
      domeHeight: this.domeHeight,
      domeConvexity: this.domeConvexity,
      firmamentShape: this.firmamentShape,
      firmamentWaterIor: this.firmamentWaterIor,
      firmamentShellThickness: this.firmamentShellThickness,
      domeHotspotBounceCount:
        this.kobayashiSystem.getLastTraceStats()?.multiBounceRays ?? 0,
      domeTirBounceCount:
        this.kobayashiSystem.getLastTraceStats()?.tirBounceCount ?? 0,
      domeCriticalAngleDeg:
        this.kobayashiSystem.getLastTraceStats()?.criticalAngleDeg ?? 48.6,
      domeAvgFresnelPct:
        this.kobayashiSystem.getLastTraceStats()?.avgFresnelPct ?? 0,
      domeCausticRadiusKm: Math.round(
        ((this.kobayashiSystem.getLastTraceStats()?.focusRadiusUnits ?? 1490) * M_PER_UNIT) / 1000
      ),
      wanderingStars: this.wanderingStarsSystem.entries.map((e) => ({ ...e.telemetry })),
      cityPair: {
        stops: this.cityPairStops.map((s) => ({ ...s })),
        from: this.cityPairStops[0] ? { ...this.cityPairStops[0] } : null,
        to:
          this.cityPairStops.length >= 2
            ? { ...this.cityPairStops[this.cityPairStops.length - 1] }
            : null,
        greatCircleKm: this.cityPairGcKm,
        flatDiskKm: this.cityPairFlatKm,
        drawOnMapMode: this.cityPairDrawMode,
        flight: this.getCityPairFlightSnapshot(),
      },
      layers: { ...this.layers },
      ruler: {
        active: this.rulerActive,
        points: [...this.rulerPoints],
        segmentsKm: rulerStats.segmentsKm,
        totalKm: rulerStats.totalKm,
        seabedTotalKm: rulerStats.seabedTotalKm,
        minDepthM: rulerStats.minDepthM,
        maxDepthM: rulerStats.maxDepthM,
      },
      flight: this.flightSystem.getStateSnapshot((lon, lat) => this.hAt(lon, lat)),
      yacht: this.yachtSystem.getStateSnapshot(),
      cables: this.cableSystem.getSnapshot(),
      iss: this.issSystem.getSnapshot(this.simT),
      weather: this.weatherSystem.getSnapshot(),
      disasters: this.disasterSystem.getSnapshot(),
      localGround: { ...this.localGroundState },
      race: this.raceSystem.getSnapshot(),
      freeFlight: this.freeFlightSystem.getSnapshot(),
      flightRadar: this.flightRadarLayer.getSnapshot(),
    });
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.cleanupFns.forEach((fn) => fn());

    for (const item of this.labelItems) {
      item.el.remove();
    }
    this.labelItems = [];
    for (const el of this.wxLabelEls.values()) {
      el.remove();
    }
    this.wxLabelEls.clear();
    for (const el of this.airportLabelEls.values()) {
      el.remove();
    }
    this.airportLabelEls.clear();
    for (const el of this.portLabelEls.values()) {
      el.remove();
    }
    this.portLabelEls.clear();
    for (const el of this.localLabelEls.values()) {
      el.remove();
    }
    this.localLabelEls.clear();
    for (const el of this.constellationLabelEls.values()) {
      el.remove();
    }
    this.constellationLabelEls.clear();
    this.constellationSystem.dispose();
    for (const el of this.wandererLabelEls.values()) {
      el.remove();
    }
    this.wandererLabelEls.clear();
    this.wanderingStarsSystem.dispose();
    this.cuspLabelEl.remove();
    this.kobaN1LabelEl.remove();
    this.kobaLandsLabelEl.remove();
    this.kobaHotspotLabelEl.remove();
    this.kobaOuterRingLabelEl.remove();
    this.kobayashiSystem.dispose();
    this.freeFlightSystem.dispose();
    this.geoOverlay3D?.dispose();
    this.timeZonesOverlay.dispose();
    this.historyNamesOverlay.dispose();
    for (const kEntry of this.kobayashiPinEntries) {
      kEntry.el.remove();
      kEntry.holder.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry?.dispose();
          const mat = obj.material;
          if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
          else mat?.dispose();
        }
      });
    }
    this.kobayashiPinEntries = [];
    for (const entry of this.antarcticaPinEntries) {
      entry.el.remove();
      entry.holder.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry?.dispose();
          const mat = obj.material;
          if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
          else mat?.dispose();
        }
      });
    }
    this.antarcticaPinEntries = [];
    disposeCountryFlagCache(this.antarcticaFlagCache);
    this.cernLabelEl.remove();
    this.npcHintEl.remove();
    for (const km of this.anaKeyMeta) {
      km.el.remove();
    }
    this.anaKeyMeta = [];
    this.anaGDots.geometry.dispose();
    (this.anaGDots.material as THREE.Material).dispose();
    this.anaKeyNodes.geometry.dispose();
    (this.anaKeyNodes.material as THREE.Material).dispose();
    this.anaSunHotspot.material.dispose();
    this.anaSunHotspotRing.geometry.dispose();
    (this.anaSunHotspotRing.material as THREE.Material).dispose();
    this.npcShadowGroup.traverse((obj) => {
      if ((obj as THREE.Mesh).geometry) (obj as THREE.Mesh).geometry.dispose();
    });
    this.npcShadowMat.dispose();
    this.npcPoleGroup.traverse((obj) => {
      const m = obj as THREE.Mesh;
      if (m.geometry) m.geometry.dispose();
      const mat = m.material as THREE.Material | undefined;
      if (mat) mat.dispose();
    });
    this.npcShadowRod.geometry.dispose();
    (this.npcShadowRod.material as THREE.Material).dispose();
    this.npc24hShadowLines.geometry.dispose();
    (this.npc24hShadowLines.material as THREE.Material).dispose();
    this.npcVitDRing.geometry.dispose();
    this.npcVitDRingMat.dispose();
    this.tfeGroup.traverse((obj) => {
      const m = obj as THREE.Mesh | THREE.Line;
      if (m.geometry) m.geometry.dispose();
      const mat = m.material as THREE.Material | THREE.Material[] | undefined;
      if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
      else if (mat) mat.dispose();
    });
    this.tfeNorthEl.remove();
    this.tfeSouthEl.remove();
    this.tfeEastEl.remove();
    this.tfeWestEl.remove();
    this.tfeObsLabelEl.remove();
    this.tfeFlatLabelEl.remove();
    if (this.obsWeatherDebounceTimer !== null) {
      window.clearTimeout(this.obsWeatherDebounceTimer);
      this.obsWeatherDebounceTimer = null;
    }

    if (this.lidarPatchMesh) {
      this.lidarPatchGroup.remove(this.lidarPatchMesh);
      this.lidarPatchMesh.geometry.dispose();
      (this.lidarPatchMesh.material as THREE.Material).dispose();
      this.lidarPatchMesh = null;
    }

    this.clearRuler();
    this.localStage.dispose();
    this.leuchtturm.dispose();
    this.npcGroundRing.geometry.dispose();
    (this.npcGroundRing.material as THREE.Material).dispose();
    this.npcPlumbLine.geometry.dispose();
    (this.npcPlumbLine.material as THREE.Material).dispose();
    this.magSystem.dispose();
    this.auroraSystem.dispose();
    this.bathymetryFlow.dispose();
    this.flightSystem.dispose();
    this.flightRadarLayer.dispose();
    this.yachtSystem.dispose();
    this.cableSystem.dispose();
    this.issSystem.dispose();
    this.clearDiversionGroup();
    this.clearCityPairOverlay();
    this.cityPairDistEl.remove();
    this.weatherSystem.dispose();
    this.disasterSystem.dispose();
    this.raceSystem.dispose();

    this.cuspOrb.geometry.dispose();
    (this.cuspOrb.material as THREE.Material).dispose();
    this.cuspGlow.material.dispose();
    this.cuspPin.geometry.dispose();
    (this.cuspPin.material as THREE.Material).dispose();
    this.cuspNephroid.geometry.dispose();
    (this.cuspNephroid.material as THREE.Material).dispose();
    this.cuspRays.geometry.dispose();
    (this.cuspRays.material as THREE.Material).dispose();

    this.mesh?.geometry.dispose();
    this.wire?.geometry.dispose();
    this.heightTex?.dispose();
    this.invalidateHistoryTextures();
    this.historyFallbackTex.dispose();
    this.terrainMat.dispose();
    this.wireMat.dispose();
    this.rim.geometry.dispose();
    (this.rim.material as THREE.Material).dispose();
    this.water.geometry.dispose();
    (this.water.material as THREE.Material).dispose();
    this.slice.geometry.dispose();
    (this.slice.material as THREE.Material).dispose();
    this.skyDome.geometry.dispose();
    (this.skyDome.material as THREE.Material).dispose();

    this.controls.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }

  public setFlightRadarMode(mode: FlightRadarMode) {
    this.flightRadarLayer.setMode(mode);
    this.emitSnapshot();
  }

  public refreshFlightRadar() {
    const [lon, lat] = planeXYToLonLat(
      (this.obs.u - 0.5) * 2 * DISK_RAD,
      -(this.obs.v - 0.5) * 2 * DISK_RAD
    );
    this.flightRadarLayer.refreshLive(lat, lon);
    this.emitSnapshot();
  }

  public setFlightRadarTrails(show: boolean) {
    this.flightRadarLayer.setShowTrails(show);
    this.emitSnapshot();
  }

  public clearFlightRadarSelection() {
    this.flightRadarLayer.clearSelection();
    this.emitSnapshot();
  }

  public focusFlightRadarPlane(plane: FlightRadarPlane) {
    this.flightRadarLayer.selectPlaneById(plane.id);
    this.animateFlipTo(0);
    if (!this.eyeView) {
      const planeHeightUnits = Math.max(0, plane.altFt * 0.3048) * this.uniforms.uHS.value;
      const dist = Math.max(this.gTarget ? 320 : 280, planeHeightUnits * 1.55 + 140);
      this.focusCameraOnGeo(plane.lat, plane.lon, dist);
    }
    this.activePresetLabel = `${plane.callsign} · ${plane.altFt.toLocaleString()} ft · ${plane.speedKt} kt`;
    this.emitSnapshot();
  }

  public focusFlightRadarHub(lat: number, lon: number, label: string) {
    if (!this.layers.flightRadar) {
      this.layers.flightRadar = true;
      this.flightRadarLayer.setEnabled(true);
    }
    this.animateFlipTo(0);
    if (!this.eyeView) {
      this.focusCameraOnGeo(lat, lon, this.gTarget ? 420 : 380);
    }
    if (this.flightRadarLayer.getSnapshot().mode === 'live') {
      this.flightRadarLayer.refreshLive(lat, lon);
    }
    this.activePresetLabel = `Radar Hub · ${label}`;
    this.emitSnapshot();
  }

  public getFlightRadarPlanes(query?: string, limit = 36): FlightRadarPlane[] {
    return this.flightRadarLayer.getPlanesList(query, limit);
  }
}
