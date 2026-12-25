import type { WanderingStarTelemetry } from '../engine/astronomy';
import type { FirmamentShapeMode } from '../engine/domeRaytracer';

export type PlaceCategory =
  | 'Europe'
  | 'Asia'
  | 'North America'
  | 'South America'
  | 'Africa'
  | 'Oceania'
  | 'Antarctica'
  | 'Archaeological (LiDAR)'
  | 'Peaks'
  | 'Trenches';

export type LabelType = 'pk' | 'tr' | 'city' | 'geo' | 'mag' | 'lidar';

export interface PlaceEntry {
  id: string;
  type: LabelType;
  category: PlaceCategory | 'Geographic' | 'Magnetic';
  name: string;
  lon: number;
  lat: number;
  realAlt: number | null;
  labelText: string;
}

export type TerrainMode =
  | 'terrain'
  | 'seasons'
  | 'lidarXray'
  | 'bathymetry'
  | 'reliefSlope'
  | 'infrared'
  | 'sight'
  | 'magneticOnly'
  | 'weather'
  | 'twilight';

export type MagneticPresetId =
  | 'twoRing'
  | 'equatorRing'
  | 'fourPoleDielectric'
  | 'planeOfInertia'
  | 'birkelandHelix'
  | 'doubleTorusCell'
  | 'kobayashiOuterRing';

export type HistoricalMapId =
  | 'gleason1892'
  | 'mercator1569'
  | 'piriReis1513'
  | 'fraMauro1459'
  | 'alIdrisi1154'
  | 'ptolemy150'
  | 'tartaria1587'
  | 'antarctica1570';

export type MagneticFlowMode = 'dc' | 'ac';

export type EclipseCauseMode = 'globeUmbra' | 'polarVortex';

export type PolarVortexStatus = 'normal' | 'polar-pinch' | 'clear-pass' | 'direct-occultation';

export type FlipAxis = 'x' | 'z';

export type CernMagneticMode = 'oneRing' | 'twoNested' | 'fourPole';

export type RideSpeedMode = 'real' | 'day' | 'ana' | null;

export interface FlightStop {
  iata: string;
  city: string;
  country: string;
  lon: number;
  lat: number;
}

export interface FlightRoute {
  id: string;
  code: string;
  name: string;
  aircraft: string;
  cruiseKmh: number;
  cruiseAltM: number;
  color: string;
  flatNote: string;
  stops: FlightStop[];
}

export interface FlightSnapshot {
  activeRouteId: string;
  playing: boolean;
  speedMult: number;
  progress: number;
  cockpitView: boolean;
  exaggeratedAlt: boolean;
  curLat: number;
  curLon: number;
  curAltM: number;
  curSpeedKmh: number;
  headingDeg: number;
  legIndex: number;
  legLabel: string;
  totalKm: number;
  flownKm: number;
}

export type WeatherCloudForm =
  | 'clear'
  | 'cirrus'
  | 'altostratus'
  | 'cumulus'
  | 'stratus'
  | 'nimbostratus'
  | 'cumulonimbus';

export type WeatherPrecipKind =
  | 'none'
  | 'drizzle'
  | 'lightRain'
  | 'heavyRain'
  | 'lightSnow'
  | 'heavySnow'
  | 'thunderstorm';

export interface WeatherStationLive {
  id: string;
  name: string;
  region: string;
  lat: number;
  lon: number;
  elevationM: number;
  tempC: number;
  humidityPct: number;
  pressureHpa: number;
  windKmh: number;
  windDirDeg: number;
  wind80mKmh: number;
  wind80mDirDeg: number;
  cloudTotalPct: number;
  cloudLowPct: number;
  cloudMidPct: number;
  cloudHighPct: number;
  precipMm: number;
  rainMm: number;
  snowCm: number;
  wmoCode: number;
  wmoLabel: string;
  cloudForm: WeatherCloudForm;
  cloudName: string;
  cloudCode: string;
  cloudBaseM: number;
  cloudTopM: number;
  precipKind: WeatherPrecipKind;
}

export interface WeatherSnapshot {
  status: 'idle' | 'loading' | 'live' | 'error';
  lastUpdatedIso: string | null;
  errorText: string | null;
  playing: boolean;
  speedMult: number;
  realAltMode: boolean;
  showLowClouds: boolean;
  showMidClouds: boolean;
  showHighClouds: boolean;
  showPrecip: boolean;
  selectedStationId: string;
  stations: WeatherStationLive[];
}

export interface PresetDefinition {
  id: string;
  label: string;
  subtitle: string;
  group: 'scenic' | 'antarctica' | 'phenomena' | 'eclipse';
}

export interface EclipseEntry {
  id: string;
  kind: 'solar' | 'lunar';
  era: 'historical' | 'future';
  title: string;
  dateLabel: string;
  utcIso: string;
  lat: number;
  lon: number;
  region: string;
  duration: string;
  summary: string;
}

export interface RulerPoint {
  id: string;
  lat: number;
  lon: number;
  alt: number;
}

export interface RulerState {
  active: boolean;
  points: RulerPoint[];
  segmentsKm: number[];
  totalKm: number;
  seabedTotalKm?: number;
  minDepthM?: number | null;
  maxDepthM?: number | null;
}

export interface ContextMenuState {
  open: boolean;
  x: number;
  y: number;
  hitValid: boolean;
  lat: number;
  lon: number;
  alt: number;
  u: number;
  v: number;
}

export type DisasterKind = 'earthquake' | 'volcano';

export interface DisasterEvent {
  id: string;
  kind: DisasterKind;
  title: string;
  place: string;
  lat: number;
  lon: number;
  timeMs: number | null;
  dateLabel: string;
  magnitude: number | null;
  depthKm: number | null;
  elevationM: number | null;
  tsunami: boolean;
  ringOfFire: boolean;
  statusText: string;
  url?: string;
}

export interface DisasterSnapshot {
  status: 'idle' | 'loading' | 'live' | 'error';
  lastUpdatedIso: string | null;
  errorText: string | null;
  showRingOfFire: boolean;
  showEarthquakes: boolean;
  showVolcanoes: boolean;
  selectedId: string | null;
  earthquakes: DisasterEvent[];
  volcanoes: DisasterEvent[];
}

export type WasdTarget = 'lighthouse' | 'map';

export type SphereControlMode = 'auto' | 'move' | 'orbit' | 'look';

export type EyeAltitudePreset =
  | 'diver'
  | 'ground'
  | 'lighthouse'
  | 'airliner'
  | 'stratos35km'
  | 'iss'
  | 'moon'
  | 'sun';

export interface ObsWeatherInfo {
  status: 'idle' | 'loading' | 'live' | 'error';
  placeName: string;
  lat: number;
  lon: number;
  tempC: number | null;
  humidityPct: number | null;
  pressureHpa: number | null;
  windKmh: number | null;
  windDirDeg: number | null;
  cloudTotalPct: number | null;
  wmoCode: number | null;
  wmoLabel: string;
  precipKind: WeatherPrecipKind;
}

export interface YachtPort {
  code: string;
  name: string;
  country: string;
  lon: number;
  lat: number;
}

export interface YachtRoute {
  id: string;
  code: string;
  name: string;
  yachtName: string;
  recordTime: string;
  avgKnots: number;
  color: string;
  note: string;
  ports: YachtPort[];
}

export interface YachtSnapshot {
  activeRouteId: string;
  playing: boolean;
  speedMult: number;
  progress: number;
  bowView: boolean;
  curLat: number;
  curLon: number;
  curKnots: number;
  headingDeg: number;
  legIndex: number;
  legLabel: string;
  totalNm: number;
  sailedNm: number;
}

export type LocalLandmarkKind = 'peak' | 'hill' | 'river' | 'lake' | 'town' | 'landmark';

export interface LocalFeaturePoint {
  id: string;
  name: string;
  kind: LocalLandmarkKind;
  lat: number;
  lon: number;
  altM: number | null;
  subtitle: string;
  distanceKm: number;
}

export interface LocalWaterway {
  id: string;
  name: string;
  kind: 'river' | 'stream' | 'lake';
  points: Array<[number, number]>; // [lat, lon]
}

export interface LocalSavedAreaMeta {
  key: string;
  label: string;
  lat: number;
  lon: number;
  savedAtIso: string;
  featureCount: number;
  pinnedOffline: boolean;
}

export interface LocalGroundSnapshot {
  active: boolean;
  status: 'idle' | 'loading' | 'ready' | 'error';
  dataSource: 'hd-live' | 'hd-offline' | 'global-fallback';
  areaLabel: string;
  centerLat: number;
  centerLon: number;
  radiusKm: number;
  resolutionM: number;
  minAltM: number;
  maxAltM: number;
  eyeAglM: number;
  reliefScale: number;
  wireframe: boolean;
  showRivers: boolean;
  showLabels: boolean;
  filter: 'all' | 'peaks' | 'water' | 'landmarks';
  pinnedOffline: boolean;
  features: LocalFeaturePoint[];
  waterwaysCount: number;
  savedAreas: LocalSavedAreaMeta[];
  errorText: string | null;
}

export type SubseaCableRegion =
  | 'transatlantic'
  | 'transpacific'
  | 'eurasia-africa'
  | 'americas-polar';

export interface SubseaCableRoute {
  id: string;
  name: string;
  region: SubseaCableRegion;
  color: string;
  lengthKm: number;
  capacityTbps: number;
  year: number;
  ownerSummary: string;
  hubs: string[];
  waypoints: Array<[number, number]>; // [lon, lat]
}

export interface SubseaCableSnapshot {
  enabled: boolean;
  showPulses: boolean;
  showStations: boolean;
  showTransatlantic: boolean;
  showTranspacific: boolean;
  showEurasiaAfrica: boolean;
  showAmericasPolar: boolean;
  seabedMode: boolean;
  selectedCableId: string | null;
  activeCount: number;
}

export interface IssSnapshot {
  active: boolean;
  playing: boolean;
  cockpitView: boolean;
  speedMult: number;
  trailEnabled: boolean;
  trailColor: string;
  trailThickness: number;
  showFutureArc: boolean;
  curLat: number;
  curLon: number;
  altKm: number;
  speedKmh: number;
  headingDeg: number;
  orbitCount: number;
  trailPoints: number;
  isDaylit: boolean;
}

export interface LayerToggles {
  water: boolean;
  flatOceans: boolean;
  graticule: boolean;
  dayNight: boolean;
  terminatorLine: boolean;
  sunMoon: boolean;
  peakLabels: boolean;
  cityLabels: boolean;
  trenchLabels: boolean;
  lidarLabels: boolean;
  geoLabels: boolean;
  autoCullZoomLabels: boolean;
  magLines: boolean;
  magDots: boolean;
  magRings: boolean;
  seaDots: boolean;
  seaLines: boolean;
  flightRoutes: boolean;
  flightRadar: boolean;
  yachtRoutes: boolean;
  subseaCables: boolean;
  issOrbit: boolean;
  weatherClouds: boolean;
  disasters: boolean;
  historyMap: boolean;
  historyNames: boolean;
  aurora: boolean;
  legend: boolean;
  seasonalSnow: boolean;
  sunTrack: boolean;
  tropicLabels: boolean;
  moonTrack: boolean;
  radialTimeZones: boolean;
  actualTimeZones: boolean;
  constellations: boolean;
  wanderingStars: boolean;
  coffeeCup: boolean;
  secondSunCusp: boolean;
  kobayashiOuter: boolean;
  polarEclipseBeam: boolean;
  antarcticaPins: boolean;
  visionDome: boolean;
  altitudeSlice: boolean;
  faceted: boolean;
  wireframe: boolean;
  navRig: boolean;
}

export type RaceTrackId =
  | 'tropics-bus'
  | 'history-wonders'
  | 'pyramid-circuit'
  | 'emergency-flights'
  | 'analemma-africa'
  | 'eclipse-chase'
  | 'antarctica-circle'
  | 'continent-circle'
  | 'telecom-cables'
  | 'yacht-current'
  | 'river-current'
  | 'iss-orbit'
  | 'subsea-trenches';

export type EclipsePhaseCode = 'C1' | 'BEADS' | 'C2' | 'MAX' | 'C3' | 'C4';

export type RacePhase = 'idle' | 'countdown' | 'racing' | 'finished';

export type RaceCameraMode =
  | 'high10km'
  | 'chase15m'
  | 'spotter'
  | 'moon'
  | 'cockpit'
  | 'overhead';

export type RaceDifficulty = 'chill' | 'standard' | 'turbo';

export interface RaceOpponentSnap {
  id: string;
  name: string;
  color: string;
  progress: number;
  lat: number;
  lon: number;
  rank: number;
}

export interface RaceSubRouteOption {
  id: string;
  label: string;
  subtitle: string;
  lengthKm: number;
  recordLabel: string;
}

export interface RaceContinentBearing {
  name: string;
  relativeDir: string;
  distanceKm: number;
}

export interface RaceSnapshot {
  active: boolean;
  phase: RacePhase;
  trackId: RaceTrackId;
  trackName: string;
  subRouteId: string;
  subRoutes: RaceSubRouteOption[];
  cameraMode: RaceCameraMode;
  zoomDist: number;
  isUnderside: boolean;
  difficulty: RaceDifficulty;
  steerAssist: boolean;
  muted: boolean;
  paused: boolean;
  countdownNum: number;
  elapsedSec: number;
  targetTimeSec: number;
  bestTimeSec: number | null;
  realRecordLabel: string;
  dayRefLabel: string;
  progress: number;
  distanceTotalKm: number;
  distanceCoveredKm: number;
  speedKmh: number;
  avgSpeedKmh: number;
  refSpeedKmh: number;
  boostPct: number;
  boosting: boolean;
  rank: number;
  totalRacers: number;
  finishRank: number | null;
  isNewRecord: boolean;
  curLat: number;
  curLon: number;
  curAltM: number;
  isSeabedSection?: boolean;
  seabedRoadAltM?: number;
  headingDeg: number;
  currentRegionLabel: string;
  nearbyContinentHint: string;
  visibleContinents: RaceContinentBearing[];
  nextCheckpointName: string;
  nextCheckpointRegion: string;
  nextCheckpointFact: string;
  distanceToNextKm: number;
  checkpointsPassed: number;
  totalCheckpoints: number;
  lastPassedTitle: string | null;
  lastPassedFact: string | null;
  isPlaneRace?: boolean;
  flyBelowRoad?: boolean;
  isRiverCurrent?: boolean;
  riverCurrentBoostPct?: number;
  isEclipseChase?: boolean;
  eclipseTitle?: string;
  eclipsePhaseCode?: EclipsePhaseCode;
  eclipsePhaseTitle?: string;
  eclipsePhaseDesc?: string;
  eclipseOffsetMin?: number;
  eclipseUtcLabel?: string;
  eclipseDurationLabel?: string;
  eclipseSunMoonSepDeg?: number;
  eclipseMoonIllumPct?: number;
  analemmaUtcLabel?: string;
  analemmaDateLabel?: string;
  opponents: RaceOpponentSnap[];
  recordsByTrack: Record<string, number>;
}

export type VisionDomeStationId = 'unionGlacier' | 'puntaArenas';

export interface EngineSnapshot {
  loaded: boolean;
  loadingText: string;
  errorText: string | null;
  mode: TerrainMode;
  magneticPreset: MagneticPresetId;
  magneticFlowMode: MagneticFlowMode;
  magnetismEnabled: boolean;
  magDotScale: number;
  magLineWidth: number;
  auroraIntensity: number;
  auroraMinLatDeg: number;
  auroraMaxLatDeg: number;
  historyMapId: HistoricalMapId;
  historyMapOpacity: number;
  cernActive: boolean;
  cernMode: CernMagneticMode;
  cernVortexTwist: boolean;
  cernNullKm: number;
  globeMode: boolean;
  flipped: boolean;
  flipDeg: number;
  flipAxis: FlipAxis;
  eyeView: boolean;
  wasdTarget: WasdTarget;
  ride: RideSpeedMode;
  speedValue: string;
  timeSpeed: number;
  timeSpeedMag: number;
  timeDir: 1 | -1;
  simTimeMs: number;
  dayOfYear: number;
  exaggeration: number;
  bandStep: number;
  agl: number;
  meshDetail: number;
  autoMeshLod: boolean;
  wireframeColor: string;
  polarityDir: 1 | -1;
  sunLat: number;
  sunLon: number;
  moonLat: number;
  moonLon: number;
  moonPhaseName: string;
  moonIllumPct: number;
  lunarAgeDays: number;
  lunarElongDeg: number;
  sunMoonSepDeg: number;
  lunarEclipseKind: 'none' | 'penumbral' | 'partial' | 'total';
  lunarEclipseIntensity: number;
  lunarEclipseLabel: string;
  moonParallacticDeg: number;
  eclipseCauseMode: EclipseCauseMode;
  polarVortexMissKm: number;
  polarVortexLatSumDeg: number;
  polarVortexStatus: PolarVortexStatus;
  solarEclipsePct: number;
  obsLat: number;
  obsLon: number;
  obsGroundAlt: number;
  obsAlt: number;
  obsLocationLabel: string;
  obsWeather: ObsWeatherInfo;
  obsSunAlt: number;
  obsSunAz: number;
  obsSunDayMin: number;
  obsSunDayMax: number;
  obsShadowRatio: number;
  vitDActive: boolean;
  vitDRatePct: number;
  vitDWindowLabel: string;
  obsMoonAlt: number;
  obsMoonAz: number;
  analemmaTropicPhase: string;
  analemmaFlashKind: 'cancer' | 'equinox' | 'capricorn' | null;
  analemmaFlashDateLabel: string | null;
  solarEotMin: number;
  dataMin: number;
  dataMax: number;
  compassDeg: number;
  compassHeading: string;
  compassHeadingDeg: number;
  compassCardinal: string;
  compassFocusLat: number;
  compassFocusLon: number;
  compassEastLabel: string;
  compassWestLabel: string;
  gyroPitchDeg: number;
  gyroRollDeg: number;
  gyroCamAltM: number;
  camDist: number;
  camRotDeg: number;
  analemmaForegroundLock: boolean;
  analemmaEarthSpinDeg: number;
  analemmaEarthSpinAuto: boolean;
  activePresetLabel: string;
  activeEclipseId: string | null;
  activeDiversionId: string | null;
  selectedAntarcticaStationId: string | null;
  selectedKobayashiLandId: number | null;
  tfeUnionMode: boolean;
  tfeStationId: VisionDomeStationId;
  stripDaylightForStars: boolean;
  domeHeight: number;
  domeConvexity: number;
  firmamentShape: FirmamentShapeMode;
  firmamentWaterIor: number;
  firmamentShellThickness: number;
  domeHotspotBounceCount: number;
  domeTirBounceCount: number;
  domeCriticalAngleDeg: number;
  domeAvgFresnelPct: number;
  domeCausticRadiusKm: number;
  wanderingStars: WanderingStarTelemetry[];
  cityPair: CityPairSnapshot;
  layers: LayerToggles;
  ruler: RulerState;
  flight: FlightSnapshot;
  yacht: YachtSnapshot;
  cables: SubseaCableSnapshot;
  iss: IssSnapshot;
  weather: WeatherSnapshot;
  disasters: DisasterSnapshot;
  localGround: LocalGroundSnapshot;
  race: RaceSnapshot;
  freeFlight: FreeFlightSnapshot;
  flightRadar: FlightRadarSnapshot;
}

export type FlightRadarMode = 'live' | 'day24';

export interface FlightRadarPlane {
  id: string;
  hex: string;
  callsign: string;
  reg: string;
  typeCode: string;
  desc: string;
  origin?: string;
  dest?: string;
  originLat?: number;
  originLon?: number;
  destLat?: number;
  destLon?: number;
  progress?: number;
  lat: number;
  lon: number;
  altFt: number;
  speedKt: number;
  headingDeg: number;
  squawk: string;
  source: 'global-live' | 'adsb.lol' | 'adsb.fi' | 'day24';
  isLive: boolean;
}

export interface FlightRadarSnapshot {
  enabled: boolean;
  mode: FlightRadarMode;
  sourceLabel: string;
  loading: boolean;
  error: string | null;
  count: number;
  totalDailyFlights: number;
  hubsOk: number;
  hubsTotal: number;
  updatedAt: number | null;
  showTrails: boolean;
  selectedPlane: FlightRadarPlane | null;
}

export interface CityPairEndpoint {
  id: string;
  name: string;
  lat: number;
  lon: number;
  meta?: string;
}

export type CityPairFlightCameraMode = 'chase' | 'cockpit' | 'explore';

export interface CityPairFlightState {
  active: boolean;
  playing: boolean;
  paused: boolean;
  cameraMode: CityPairFlightCameraMode;
  speedMult: number;
  progress: number;
  altitudeKm: number;
  curLat: number;
  curLon: number;
  headingDeg: number;
  legIndex: number;
  legLabel: string;
  totalKm: number;
  flownKm: number;
}

export interface CityPairSnapshot {
  stops: CityPairEndpoint[];
  from: CityPairEndpoint | null;
  to: CityPairEndpoint | null;
  greatCircleKm: number | null;
  flatDiskKm: number | null;
  drawOnMapMode: boolean;
  flight: CityPairFlightState;
}

export type FreeFlightAircraftId =
  | 'cessna'
  | 'airliner'
  | 'fighter'
  | 'helicopter'
  | 'shuttle';

export type FreeFlightCameraMode = 'chase' | 'cockpit' | 'belly' | 'overhead';

export type FreeFlightQuestCategory =
  | 'polar'
  | 'peaks'
  | 'australia'
  | 'pyramids'
  | 'archaeology'
  | 'cities'
  | 'continents';

export type FreeFlightBadgeId =
  | 'polar-pilot'
  | 'skyline-climber'
  | 'outback-flyer'
  | 'ancient-detective'
  | 'world-explorer'
  | 'speed-demon'
  | 'space-cadet'
  | 'slow-sightseer'
  | 'master-aviator';

export interface FreeFlightAircraftSpec {
  id: FreeFlightAircraftId;
  name: string;
  shortLabel: string;
  tagline: string;
  accentHex: string;
  minSpeedKmh: number;
  cruiseSpeedKmh: number;
  maxSpeedKmh: number;
  boostSpeedKmh: number;
  turnRateDegS: number;
  climbRateMs: number;
  minAltM: number;
  maxAltM: number;
  defaultAltM: number;
  hoverCapable: boolean;
  chaseDist: number;
  chaseHeight: number;
  audioBaseHz: number;
  detailTier: 'micro' | 'regional' | 'continental' | 'orbital';
  detailLabel: string;
}

export interface FreeFlightQuestLandmark {
  id: string;
  name: string;
  shortName: string;
  region: string;
  continent: string;
  category: FreeFlightQuestCategory;
  lat: number;
  lon: number;
  elevationLabel: string;
  captureRadiusKm: number;
  xpReward: number;
  badgeId: FreeFlightBadgeId;
  facts: string[];
  recommendedAircraft: FreeFlightAircraftId;
  starterHub?: boolean;
}

export interface FreeFlightBadgeDef {
  id: FreeFlightBadgeId;
  name: string;
  description: string;
  accentHex: string;
  iconKey:
    | 'snowflake'
    | 'mountain'
    | 'sun'
    | 'landmark'
    | 'globe'
    | 'zap'
    | 'rocket'
    | 'eye'
    | 'award';
}

export interface FreeFlightProgress {
  xp: number;
  discoveredIds: string[];
  unlockedBadgeIds: FreeFlightBadgeId[];
  usedAircraftIds: FreeFlightAircraftId[];
  usedBellyCam: boolean;
  maxSpeedKmh: number;
  maxAltKm: number;
  activeQuestId: string;
  selectedAircraftId: FreeFlightAircraftId;
  muted: boolean;
}

export interface FreeFlightSnapshot {
  active: boolean;
  paused: boolean;
  aircraftId: FreeFlightAircraftId;
  cameraMode: FreeFlightCameraMode;
  curLat: number;
  curLon: number;
  headingDeg: number;
  bankDeg: number;
  pitchDeg: number;
  altM: number;
  groundAltM: number;
  aglM: number;
  speedKmh: number;
  speedScale: number;
  throttle: number;
  boosting: boolean;
  muted: boolean;
  showBorders: boolean;
  showRivers: boolean;
  showCityBars: boolean;
  showGeoLabels: boolean;
  activeQuestId: string;
  targetName: string;
  targetLat: number;
  targetLon: number;
  targetDistanceKm: number;
  targetBearingDeg: number;
  discoveredCount: number;
  totalQuests: number;
  xp: number;
  unlockedBadgeCount: number;
  totalBadges: number;
  lastDiscovery: {
    landmarkId: string;
    nonce: number;
    isNew: boolean;
    xpGained: number;
    newlyUnlockedBadges: FreeFlightBadgeId[];
  } | null;
}

