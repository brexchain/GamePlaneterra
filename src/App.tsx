import { useCallback, useEffect, useRef, useState } from 'react';
import { Minimize2, Plane, Sun } from 'lucide-react';
import { AntarcticaStationCard } from './components/AntarcticaStationCard';
import { CernLhcCard } from './components/CernLhcCard';
import { CityPairFlightHud } from './components/CityPairFlightHud';
import { CompassAndLegend } from './components/CompassAndLegend';
import { ContinentPickerModal } from './components/ContinentPickerModal';
import { ContextMenu } from './components/ContextMenu';
import { ControlDrawer } from './components/ControlDrawer';
import { DisasterDetailCard } from './components/DisasterDetailCard';
import { FlightCockpitCard } from './components/FlightCockpitCard';
import { FlightRadarHud } from './components/FlightRadarHud';
import { FreeFlightHud } from './components/FreeFlightHud';
import { GeoInfoCard } from './components/GeoInfoCard';
import { HistoryNameCard } from './components/HistoryNameCard';
import { ImpressumModal } from './components/ImpressumModal';
import { BottomNavTab, IosBottomDock, SkySubTab } from './components/IosBottomDock';
import { IssCockpitCard } from './components/IssCockpitCard';
import { LidarSiteOverlay } from './components/LidarSiteOverlay';
import { LocalGroundHud } from './components/LocalGroundHud';
import { MainInspectionBar } from './components/MainInspectionBar';
import { OfflineIndicator } from './components/OfflineIndicator';
import { RaceHudOverlay } from './components/RaceHudOverlay';
import { RotateWideButton } from './components/RotateWideButton';
import { Steuerungskugel } from './components/Steuerungskugel';
import { TfeUnionCard } from './components/TfeUnionCard';
import { VehicleFrameOverlay } from './components/VehicleFrameOverlay';
import { WeatherPanel } from './components/WeatherPanel';
import { YachtJourneyCard } from './components/YachtJourneyCard';
import { ANTARCTICA_STATIONS } from './data/antarcticaStations';
import { FREE_FLIGHT_BADGES, FREE_FLIGHT_QUESTS } from './data/flightCatalog';
import { HistoricalNameEntry } from './data/historicalNames';
import { GeoInfoCardData } from './data/worldGeography';
import { createDefaultProgress } from './engine/flightProgress';
import { requestFlightGyroPermission } from './hooks/useMobileFlightGyro';
import { getRaceTrackMeta, loadRaceRecords } from './data/raceTracks';
import { EarthEngine } from './engine/EarthEngine';
import {
  DEFAULT_WIREFRAME_COLOR,
  NPC_MOON_AGL_M,
  NPC_SUN_AGL_M,
  astro,
  phaseName,
} from './engine/astronomy';
import {
  describeSublunarClock,
  describeSubsolarClock,
  getUserLocalClockSummary,
} from './engine/solarClock';
import {
  DEFAULT_DOME_CONVEXITY,
  DEFAULT_DOME_HEIGHT,
  DEFAULT_FIRMAMENT_SHAPE,
  DEFAULT_FIRMAMENT_SHELL_THICKNESS,
  DEFAULT_FIRMAMENT_WATER_IOR,
} from './engine/domeRaytracer';
import {
  ContextMenuState,
  EngineSnapshot,
  EyeAltitudePreset,
  LayerToggles,
  RaceTrackId,
  TerrainMode,
} from './types/earth';

const INITIAL_SNAPSHOT: EngineSnapshot = {
  loaded: false,
  loadingText: '',
  errorText: null,
  mode: 'terrain',
  magneticPreset: 'kobayashiOuterRing',
  magneticFlowMode: 'dc',
  magnetismEnabled: false,
  magDotScale: 1.0,
  magLineWidth: 1.0,
  auroraIntensity: 1.0,
  auroraMinLatDeg: 62,
  auroraMaxLatDeg: 74,
  historyMapId: 'gleason1892',
  historyMapOpacity: 0.78,
  cernActive: false,
  cernMode: 'oneRing',
  cernVortexTwist: true,
  cernNullKm: 1920,
  globeMode: false,
  flipped: false,
  flipDeg: 0,
  flipAxis: 'x',
  eyeView: false,
  wasdTarget: 'lighthouse',
  ride: null,
  speedValue: '3600',
  timeSpeed: 3600,
  timeSpeedMag: 3600,
  timeDir: 1,
  simTimeMs: Date.now(),
  dayOfYear: 1,
  exaggeration: 101,
  wireframeColor: DEFAULT_WIREFRAME_COLOR,
  bandStep: 500,
  agl: 0,
  meshDetail: 512,
  autoMeshLod: false,
  polarityDir: 1,
  sunLat: 0,
  sunLon: -34,
  moonLat: 0,
  moonLon: -34,
  moonPhaseName: 'New moon',
  moonIllumPct: 0,
  lunarAgeDays: 0,
  lunarElongDeg: 0,
  sunMoonSepDeg: 90,
  lunarEclipseKind: 'none',
  lunarEclipseIntensity: 0,
  lunarEclipseLabel: 'New moon',
  moonParallacticDeg: 0,
  eclipseCauseMode: 'globeUmbra',
  polarVortexMissKm: 0,
  polarVortexLatSumDeg: 0,
  polarVortexStatus: 'normal',
  solarEclipsePct: 0,
  obsLat: 14.95,
  obsLon: -24.35,
  obsGroundAlt: 2829,
  obsAlt: 2829,
  obsLocationLabel: 'Fogo · Cape Verde',
  obsWeather: {
    status: 'idle',
    placeName: 'Fogo · Cape Verde',
    lat: 14.95,
    lon: -24.35,
    tempC: null,
    humidityPct: null,
    pressureHpa: null,
    windKmh: null,
    windDirDeg: null,
    cloudTotalPct: null,
    wmoCode: null,
    wmoLabel: 'Weather off',
    precipKind: 'none',
  },
  obsSunAlt: 0,
  obsSunAz: 180,
  obsSunDayMin: -20,
  obsSunDayMax: 75,
  obsShadowRatio: 1.0,
  vitDActive: false,
  vitDRatePct: 0,
  vitDWindowLabel: 'Waiting for sun ≥ 45°',
  obsMoonAlt: 0,
  obsMoonAz: 180,
  analemmaTropicPhase: 'Equator → Tropic of Cancer',
  analemmaFlashKind: null,
  analemmaFlashDateLabel: null,
  solarEotMin: 0,
  dataMin: -11000,
  dataMax: 8849,
  compassDeg: 0,
  compassHeading: '1.0° -34.0°',
  compassEastLabel: 'E',
  compassWestLabel: 'W',
  compassHeadingDeg: 0,
  compassCardinal: 'N',
  compassFocusLat: 1.0,
  compassFocusLon: -34.0,
  gyroPitchDeg: -45,
  gyroRollDeg: 0,
  gyroCamAltM: 550000,
  camDist: 28,
  camRotDeg: 0,
  analemmaForegroundLock: false,
  analemmaEarthSpinDeg: 0,
  analemmaEarthSpinAuto: false,
  activePresetLabel: 'Live Sky · 1h/s Default',
  activeEclipseId: null,
  activeDiversionId: null,
  selectedAntarcticaStationId: null,
  selectedKobayashiLandId: null,
  tfeUnionMode: false,
  tfeStationId: 'unionGlacier',
  stripDaylightForStars: false,
  domeHeight: DEFAULT_DOME_HEIGHT,
  domeConvexity: DEFAULT_DOME_CONVEXITY,
  firmamentShape: DEFAULT_FIRMAMENT_SHAPE,
  firmamentWaterIor: DEFAULT_FIRMAMENT_WATER_IOR,
  firmamentShellThickness: DEFAULT_FIRMAMENT_SHELL_THICKNESS,
  domeHotspotBounceCount: 0,
  domeTirBounceCount: 0,
  domeCriticalAngleDeg: 48.6,
  domeAvgFresnelPct: 0,
  domeCausticRadiusKm: 40867,
  wanderingStars: [],
  cityPair: {
    stops: [],
    from: null,
    to: null,
    greatCircleKm: null,
    flatDiskKm: null,
    drawOnMapMode: false,
    flight: {
      active: false,
      playing: false,
      paused: false,
      cameraMode: 'chase',
      speedMult: 800,
      progress: 0,
      altitudeKm: 18,
      curLat: 0,
      curLon: 0,
      headingDeg: 0,
      legIndex: 0,
      legLabel: 'No Route',
      totalKm: 0,
      flownKm: 0,
    },
  },
  layers: {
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
    weatherClouds: false,
    disasters: false,
    subseaCables: false,
    issOrbit: false,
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
    antarcticaPins: true,
    visionDome: false,
    polarEclipseBeam: false,
    altitudeSlice: true,
    faceted: false,
    wireframe: true,
    navRig: false,
  },
  ruler: {
    active: false,
    points: [],
    segmentsKm: [],
    totalKm: 0,
  },
  flight: {
    activeRouteId: 'nz-europe-dxb',
    playing: true,
    speedMult: 250,
    progress: 0,
    cockpitView: false,
    exaggeratedAlt: true,
    curLat: -37.01,
    curLon: 174.79,
    curAltM: 11300,
    curSpeedKmh: 910,
    headingDeg: 315,
    legIndex: 0,
    legLabel: 'AKL → SIN',
    totalKm: 20450,
    flownKm: 0,
  },
  yacht: {
    activeRouteId: 'jules-verne',
    playing: true,
    speedMult: 1500,
    progress: 0,
    bowView: false,
    curLat: 48.46,
    curLon: -5.2,
    curKnots: 26.8,
    headingDeg: 198,
    legIndex: 0,
    legLabel: 'USH → CAN',
    totalNm: 26412,
    sailedNm: 0,
  },
  weather: {
    status: 'idle',
    lastUpdatedIso: null,
    errorText: null,
    playing: true,
    speedMult: 180,
    realAltMode: false,
    showLowClouds: true,
    showMidClouds: true,
    showHighClouds: true,
    showPrecip: true,
    selectedStationId: 'wx-zurich',
    stations: [],
  },
  disasters: {
    status: 'idle',
    lastUpdatedIso: null,
    errorText: null,
    showRingOfFire: true,
    showEarthquakes: true,
    showVolcanoes: true,
    selectedId: null,
    earthquakes: [],
    volcanoes: [],
  },
  localGround: {
    active: false,
    status: 'idle',
    dataSource: 'hd-live',
    areaLabel: 'Mont Blanc',
    centerLat: 45.833,
    centerLon: 6.865,
    radiusKm: 9,
    resolutionM: 28,
    minAltM: 0,
    maxAltM: 4808,
    eyeAglM: 28,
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
  },
  cables: {
    enabled: false,
    showPulses: false,
    showStations: true,
    showTransatlantic: true,
    showTranspacific: true,
    showEurasiaAfrica: true,
    showAmericasPolar: true,
    seabedMode: true,
    selectedCableId: null,
    activeCount: 22,
  },
  iss: {
    active: false,
    playing: true,
    cockpitView: false,
    speedMult: 180,
    trailEnabled: true,
    trailColor: '#22d3ee',
    trailThickness: 2.6,
    showFutureArc: true,
    curLat: 39.2,
    curLon: 18.0,
    altKm: 408,
    speedKmh: 27580,
    headingDeg: 52,
    orbitCount: 1,
    trailPoints: 1,
    isDaylit: true,
  },
  race: {
    active: false,
    phase: 'idle',
    trackId: 'tropics-bus',
    trackName: 'Equator (0°) Open-Deck Bus Tour',
    subRouteId: 'equator-tour',
    subRoutes: getRaceTrackMeta('tropics-bus').subRoutes,
    cameraMode: 'high10km',
    zoomDist: 54,
    isUnderside: false,
    difficulty: 'standard',
    steerAssist: true,
    muted: false,
    paused: false,
    countdownNum: 3,
    elapsedSec: 0,
    targetTimeSec: 60,
    bestTimeSec: null,
    realRecordLabel: '24h Solar Belt · 1,670 km/h',
    dayRefLabel: '40,075 km Tour · 1 Day = 1,670 km/h',
    progress: 0,
    distanceTotalKm: 40075,
    distanceCoveredKm: 0,
    speedKmh: 0,
    avgSpeedKmh: 0,
    refSpeedKmh: 1670,
    boostPct: 100,
    boosting: false,
    rank: 1,
    totalRacers: 4,
    finishRank: null,
    isNewRecord: false,
    curLat: 0,
    curLon: -78.5,
    curAltM: 2850,
    headingDeg: 90,
    currentRegionLabel: 'South America & Surroundings',
    nearbyContinentHint: 'Ahead: Galápagos Islands',
    visibleContinents: [],
    nextCheckpointName: 'Galápagos Marine Sanctuary',
    nextCheckpointRegion: 'Equatorial Pacific Islands',
    nextCheckpointFact: '',
    distanceToNextKm: 1335,
    checkpointsPassed: 0,
    totalCheckpoints: 9,
    lastPassedTitle: null,
    lastPassedFact: null,
    opponents: [],
    recordsByTrack: loadRaceRecords(),
  },
  freeFlight: {
    active: false,
    paused: false,
    aircraftId: 'cessna',
    cameraMode: 'chase',
    curLat: -79.77,
    curLon: -82.87,
    headingDeg: 0,
    bankDeg: 0,
    pitchDeg: 0,
    altM: 2200,
    groundAltM: 0,
    aglM: 2200,
    speedKmh: 220,
    speedScale: 1,
    throttle: 0.65,
    boosting: false,
    muted: false,
    showBorders: true,
    showRivers: true,
    showCityBars: true,
    showGeoLabels: true,
    activeQuestId: 'union-glacier',
    targetName: 'Union Glacier',
    targetLat: -79.77,
    targetLon: -82.87,
    targetDistanceKm: 0,
    targetBearingDeg: 0,
    discoveredCount: 0,
    totalQuests: FREE_FLIGHT_QUESTS.length,
    xp: 0,
    unlockedBadgeCount: 0,
    totalBadges: FREE_FLIGHT_BADGES.length,
    lastDiscovery: null,
  },
  flightRadar: {
    enabled: false,
    mode: 'live',
    sourceLabel: 'Live ADS-B',
    loading: false,
    error: null,
    count: 0,
    totalDailyFlights: 1400,
    hubsOk: 0,
    hubsTotal: 15,
    updatedAt: null,
    showTrails: true,
    selectedPlane: null,
  },
};

const INITIAL_CONTEXT_MENU: ContextMenuState = {
  open: false,
  x: 0,
  y: 0,
  hitValid: false,
  lat: 0,
  lon: 0,
  alt: 0,
  u: 0.5,
  v: 0.5,
};

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement>(null);
  const labelLayerRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<EarthEngine | null>(null);

  const [snap, setSnap] = useState<EngineSnapshot>(INITIAL_SNAPSHOT);
  const snapRef = useRef<EngineSnapshot>(snap);
  snapRef.current = snap;

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [mainBarVisible, setMainBarVisible] = useState(() => {
    try {
      return localStorage.getItem('topBar.visible.v1') !== '0';
    } catch {
      return true;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem('topBar.visible.v1', mainBarVisible ? '1' : '0');
    } catch {
      // ignore storage errors
    }
  }, [mainBarVisible]);
  const [bottomNavVisible, setBottomNavVisible] = useState(true);
  const [activeBottomTab, setActiveBottomTab] = useState<BottomNavTab | null>(null);
  const [flightHudOpen, setFlightHudOpen] = useState(false);
  const [yachtHudOpen, setYachtHudOpen] = useState(false);
  const [weatherPanelOpen, setWeatherPanelOpen] = useState(false);
  const [issHudOpen, setIssHudOpen] = useState(false);
  const [kugelOpen, setKugelOpen] = useState<boolean>(true);
  const [lidarCardOpen, setLidarCardOpen] = useState(true);
  const [dismissedAntarcticaId, setDismissedAntarcticaId] = useState<string | null>(null);
  const [contextMenu, setContextMenu] = useState<ContextMenuState>(INITIAL_CONTEXT_MENU);
  const [selectedGeoInfo, setSelectedGeoInfo] = useState<GeoInfoCardData | null>(null);
  const [selectedHistoryName, setSelectedHistoryName] = useState<HistoricalNameEntry | null>(null);
  const [cupSun, setCupSun] = useState({ az: 180, alt: 30 });
  const [impressumOpen, setImpressumOpen] = useState(false);
  const [continentPickerOpen, setContinentPickerOpen] = useState(false);
  const [diversionHistorySignal, setDiversionHistorySignal] = useState(0);
  const [skySubTabSignal, setSkySubTabSignal] = useState<{ subTab: SkySubTab; nonce: number } | null>(
    null
  );
  const [gpsBusy, setGpsBusy] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [nativeFullscreen, setNativeFullscreen] = useState(false);
  const [theaterFullscreen, setTheaterFullscreen] = useState(false);
  const isFullscreen = nativeFullscreen || theaterFullscreen;

  useEffect(() => {
    const onFsChange = () => {
      const fs = Boolean(document.fullscreenElement);
      setNativeFullscreen(fs);
      if (!fs) setTheaterFullscreen(false);
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  useEffect(() => {
    if (
      dismissedAntarcticaId &&
      snap.selectedAntarcticaStationId !== dismissedAntarcticaId
    ) {
      setDismissedAntarcticaId(null);
    }
  }, [snap.selectedAntarcticaStationId, dismissedAntarcticaId]);

  const handleSelectAntarcticaStation = useCallback(
    (id: string, opts?: { eyeView?: boolean; frameCamera?: boolean }) => {
      setDismissedAntarcticaId(null);
      engineRef.current?.selectAntarcticaStation(id, opts);
    },
    []
  );

  const handleToggleFullscreen = useCallback(() => {
    if (isFullscreen) {
      setTheaterFullscreen(false);
      if (document.fullscreenElement && document.exitFullscreen) {
        void document.exitFullscreen().catch(() => {});
      }
      return;
    }
    setTheaterFullscreen(true);
    const el = document.documentElement;
    if (el.requestFullscreen) {
      void el.requestFullscreen().catch(() => {
        // In iframe or restricted context, theaterFullscreen stays active cleanly
      });
    }
  }, [isFullscreen]);

  const isMobileFullscreenTarget = () =>
    typeof window !== 'undefined' &&
    (window.innerWidth < 768 ||
      Boolean(window.matchMedia?.('(pointer: coarse)').matches));

  const enterFullscreenIfMobile = useCallback(() => {
    if (!isMobileFullscreenTarget()) return;
    setTheaterFullscreen(true);
    const el = document.documentElement;
    if (!document.fullscreenElement && el.requestFullscreen) {
      void el.requestFullscreen().catch(() => {
        // Fallback theaterFullscreen remains active on restricted mobile/iOS webviews
      });
    }
  }, []);

  const handleStartFreeFlight = useCallback(() => {
    setTheaterFullscreen(true);
    const el = document.documentElement;
    if (!document.fullscreenElement && el.requestFullscreen) {
      void el.requestFullscreen().catch(() => {
        // Fallback theaterFullscreen remains active in iframes/restricted webviews
      });
    }
    void requestFlightGyroPermission();
    setDrawerOpen(false);
    setActiveBottomTab(null);
    setSelectedGeoInfo(null);
    setSelectedHistoryName(null);
    engineRef.current?.startFreeFlight({ questId: 'union-glacier' });
  }, []);

  const handleStartRace = useCallback(
    (trackId?: RaceTrackId, subRouteId?: string) => {
      enterFullscreenIfMobile();
      void requestFlightGyroPermission();
      setDrawerOpen(false);
      setActiveBottomTab(null);
      setFlightHudOpen(false);
      setYachtHudOpen(false);
      setWeatherPanelOpen(false);
      setIssHudOpen(false);
      setKugelOpen(false);
      setMainBarVisible(false);
      engineRef.current?.startRace(trackId, subRouteId);
    },
    [enterFullscreenIfMobile]
  );

  const handleFastSwapOrbit = useCallback((trackId: RaceTrackId, subRouteId?: string) => {
    setDrawerOpen(false);
    setActiveBottomTab(null);
    setFlightHudOpen(false);
    setYachtHudOpen(false);
    setWeatherPanelOpen(false);
    setIssHudOpen(false);
    setMainBarVisible(false);
    engineRef.current?.swapRaceOrbitFast(trackId, subRouteId);
  }, []);

  const handleStopRace = useCallback(() => {
    engineRef.current?.stopRace();
    setTheaterFullscreen(false);
    if (document.fullscreenElement && document.exitFullscreen) {
      void document.exitFullscreen().catch(() => {});
    }
    setMainBarVisible(true);
    setBottomNavVisible(true);
  }, []);

  const handleStartCityPairFlight = useCallback(() => {
    enterFullscreenIfMobile();
    setDrawerOpen(false);
    setActiveBottomTab(null);
    setFlightHudOpen(false);
    setYachtHudOpen(false);
    setWeatherPanelOpen(false);
    setIssHudOpen(false);
    setKugelOpen(false);
    setMainBarVisible(false);
    engineRef.current?.startCityPairFlight('chase');
  }, [enterFullscreenIfMobile]);

  const handleStopCityPairFlight = useCallback(() => {
    engineRef.current?.stopCityPairFlight(true);
    setTheaterFullscreen(false);
    if (document.fullscreenElement && document.exitFullscreen) {
      void document.exitFullscreen().catch(() => {});
    }
    setMainBarVisible(true);
    setBottomNavVisible(true);
  }, []);

  const launchCityPairFlightRef = useRef(handleStartCityPairFlight);
  launchCityPairFlightRef.current = handleStartCityPairFlight;

  const isCompactViewport = () =>
    typeof window !== 'undefined' && window.innerWidth < 768;

  const toggleDrawer = useCallback(() => {
    setDrawerOpen((prev) => {
      const next = !prev;
      if (next) {
        setActiveBottomTab(null);
        if (isCompactViewport()) {
          setFlightHudOpen(false);
          setYachtHudOpen(false);
          setWeatherPanelOpen(false);
          setIssHudOpen(false);
        }
      }
      return next;
    });
  }, []);

  const handleSelectBottomTab = useCallback((tab: BottomNavTab | null) => {
    setBottomNavVisible(true);
    setActiveBottomTab(tab);
    if (tab === 'antarctica') {
      engineRef.current?.focusAntarcticaOverview(true);
    }
    if (tab === 'flightRadar' && !snapRef.current.layers.flightRadar) {
      engineRef.current?.setLayer('flightRadar', true);
    }
    if (tab !== null && isCompactViewport()) {
      setDrawerOpen(false);
    }
  }, []);

  const handleOpenSkySubTab = useCallback((subTab: SkySubTab) => {
    setBottomNavVisible(true);
    setActiveBottomTab('sky');
    setSkySubTabSignal((prev) => ({ subTab, nonce: (prev?.nonce ?? 0) + 1 }));
    if (isCompactViewport()) {
      setDrawerOpen(false);
    }
  }, []);

  const toggleMainBar = useCallback(() => {
    setMainBarVisible((prev) => !prev);
  }, []);

  const toggleBottomNav = useCallback(() => {
    setBottomNavVisible((prev) => !prev);
  }, []);

  const toggleKugel = useCallback(() => {
    setKugelOpen((prev) => !prev);
  }, []);

  const enterZenMode = useCallback(() => {
    setActiveBottomTab(null);
    setBottomNavVisible(false);
    setDrawerOpen(false);
    setMainBarVisible(false);
    setKugelOpen(false);
  }, []);

  const toggleFlightHud = useCallback(() => {
    setFlightHudOpen((prev) => {
      const next = !prev;
      engineRef.current?.setLayer('flightRoutes', next);
      if (next) {
        setYachtHudOpen(false);
        setIssHudOpen(false);
        if (isCompactViewport()) {
          setWeatherPanelOpen(false);
          setDrawerOpen(false);
          setActiveBottomTab(null);
        }
      }
      return next;
    });
  }, []);

  const toggleYachtHud = useCallback(() => {
    setYachtHudOpen((prev) => {
      const next = !prev;
      engineRef.current?.setLayer('yachtRoutes', next);
      if (next) {
        setFlightHudOpen(false);
        setIssHudOpen(false);
        if (isCompactViewport()) {
          setWeatherPanelOpen(false);
          setDrawerOpen(false);
          setActiveBottomTab(null);
        }
      }
      return next;
    });
  }, []);

  const toggleWeatherPanel = useCallback(() => {
    setWeatherPanelOpen((prev) => {
      const next = !prev;
      if (next) {
        engineRef.current?.refreshWeather();
        setIssHudOpen(false);
        if (isCompactViewport()) {
          setFlightHudOpen(false);
          setYachtHudOpen(false);
          setDrawerOpen(false);
          setActiveBottomTab(null);
        }
      } else {
        engineRef.current?.setLayer('weatherClouds', false);
        if (snapRef.current.mode === 'weather') {
          engineRef.current?.setMode('terrain');
        }
      }
      return next;
    });
  }, []);

  const toggleIssHud = useCallback(() => {
    setIssHudOpen((prev) => {
      const next = !prev;
      engineRef.current?.setIssActive(next);
      if (next) {
        setFlightHudOpen(false);
        setYachtHudOpen(false);
        setWeatherPanelOpen(false);
        if (isCompactViewport()) {
          setDrawerOpen(false);
          setActiveBottomTab(null);
        }
      }
      return next;
    });
  }, []);

  const launchYachtRecord = useCallback((routeId: string, bowView = false) => {
    engineRef.current?.setLayer('yachtRoutes', true);
    engineRef.current?.selectYachtRoute(routeId);
    engineRef.current?.setYachtPlaying(true);
    if (bowView) {
      engineRef.current?.toggleYachtBowView(true);
    }
    setYachtHudOpen(true);
    setFlightHudOpen(false);
    setWeatherPanelOpen(false);
    setIssHudOpen(false);
    if (isCompactViewport()) {
      setDrawerOpen(false);
      setActiveBottomTab(null);
    }
  }, []);

  const launchFlightRecord = useCallback((routeId: string, cockpitView = false) => {
    engineRef.current?.setLayer('flightRoutes', true);
    engineRef.current?.selectFlightRoute(routeId);
    engineRef.current?.setFlightPlaying(true);
    if (cockpitView) {
      engineRef.current?.toggleFlightCockpitView(true);
    }
    setFlightHudOpen(true);
    setYachtHudOpen(false);
    setWeatherPanelOpen(false);
    setIssHudOpen(false);
    if (isCompactViewport()) {
      setDrawerOpen(false);
      setActiveBottomTab(null);
    }
  }, []);

  const collapseSecondaryPanelsOnMobile = useCallback(() => {
    if (!isCompactViewport()) return;
    setDrawerOpen(false);
    setActiveBottomTab(null);
    setFlightHudOpen(false);
    setYachtHudOpen(false);
    setWeatherPanelOpen(false);
    setIssHudOpen(false);
  }, []);

  const handleToggleMode = useCallback((m: TerrainMode) => {
    const cur = snapRef.current;
    const nextMode: TerrainMode = cur.mode === m && m !== 'terrain' ? 'terrain' : m;
    if (nextMode === 'lidarXray') setLidarCardOpen(true);
    if (nextMode === 'weather') {
      setWeatherPanelOpen(true);
      setFlightHudOpen(false);
      setYachtHudOpen(false);
      setIssHudOpen(false);
    } else if (cur.mode === 'weather' && nextMode === 'terrain') {
      setWeatherPanelOpen(false);
      engineRef.current?.setLayer('weatherClouds', false);
    }
    engineRef.current?.setMode(nextMode);
  }, []);

  const handleToggleEyeAltitudePreset = useCallback((p: EyeAltitudePreset) => {
    const cur = snapRef.current;
    const presetAgl =
      p === 'diver'
        ? 25
        : p === 'ground'
          ? 0
          : p === 'lighthouse'
            ? 1000
            : p === 'airliner'
              ? 10000
              : p === 'stratos35km'
                ? 35000
                : p === 'iss'
                  ? 400000
                  : p === 'moon'
                    ? NPC_MOON_AGL_M
                    : NPC_SUN_AGL_M;
    const tol = presetAgl >= 1000000 ? 200000 : presetAgl >= 10000 ? 2000 : 120;
    const isActive =
      !cur.localGround.active &&
      cur.eyeView &&
      (p === 'diver'
        ? cur.mode === 'bathymetry' && cur.obsGroundAlt < -100 && Math.abs(cur.agl - 25) < 40
        : p === 'ground'
          ? cur.agl < 10 && cur.mode !== 'bathymetry'
          : Math.abs(cur.agl - presetAgl) < tol);

    if (isActive) {
      engineRef.current?.toggleEyeView(false);
      return;
    }

    engineRef.current?.setEyeAltitudePreset(p);
  }, []);

  const handleToggleFlightCockpitView = useCallback(() => {
    const next = !snapRef.current.flight.cockpitView;
    if (next) {
      engineRef.current?.setLayer('flightRoutes', true);
      engineRef.current?.setFlightPlaying(true);
      setFlightHudOpen(true);
      setYachtHudOpen(false);
      setIssHudOpen(false);
    }
    engineRef.current?.toggleFlightCockpitView(next);
  }, []);

  const handleToggleYachtBowView = useCallback(() => {
    const next = !snapRef.current.yacht.bowView;
    if (next) {
      engineRef.current?.setLayer('yachtRoutes', true);
      engineRef.current?.setYachtPlaying(true);
      setYachtHudOpen(true);
      setFlightHudOpen(false);
      setIssHudOpen(false);
    }
    engineRef.current?.toggleYachtBowView(next);
  }, []);

  const handleToggleIssCupola = useCallback(() => {
    const next = !snapRef.current.iss.cockpitView;
    if (next) {
      engineRef.current?.setIssActive(true);
      setIssHudOpen(true);
      setFlightHudOpen(false);
      setYachtHudOpen(false);
      setWeatherPanelOpen(false);
    }
    engineRef.current?.toggleIssCockpitView(next);
  }, []);

  const handleFocusIssOverview = useCallback(
    (subject: 'flights' | 'yachts' | 'iss' | 'cables' | 'weather' | 'disasters') => {
      if (subject === 'flights') {
        engineRef.current?.setLayer('flightRoutes', true);
        setFlightHudOpen(true);
        setYachtHudOpen(false);
        setIssHudOpen(false);
      } else if (subject === 'yachts') {
        engineRef.current?.setLayer('yachtRoutes', true);
        setYachtHudOpen(true);
        setFlightHudOpen(false);
        setIssHudOpen(false);
      } else if (subject === 'iss') {
        engineRef.current?.setIssActive(true);
        setIssHudOpen(true);
        setFlightHudOpen(false);
        setYachtHudOpen(false);
        setWeatherPanelOpen(false);
      } else if (subject === 'cables') {
        engineRef.current?.setLayer('subseaCables', true);
      } else if (subject === 'weather') {
        engineRef.current?.setLayer('weatherClouds', true);
        if (snapRef.current.weather.status === 'idle') {
          engineRef.current?.refreshWeather();
        }
        setWeatherPanelOpen(true);
        setFlightHudOpen(false);
        setYachtHudOpen(false);
        setIssHudOpen(false);
      } else if (subject === 'disasters') {
        engineRef.current?.setLayer('disasters', true);
      }
      engineRef.current?.focusIssOverview(subject);
    },
    []
  );

  const openDiversionHistory = useCallback(() => {
    setBottomNavVisible(true);
    setActiveBottomTab('antiqueMaps');
    setDiversionHistorySignal((n) => n + 1);
  }, []);

  const handleUseMyGps = useCallback(() => {
    setGpsError(null);
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsError('GPS geolocation is unavailable in this browser. Pick a city or tap anywhere on the map.');
      return;
    }
    setGpsBusy(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsBusy(false);
        setGpsError(null);
        collapseSecondaryPanelsOnMobile();
        void engineRef.current?.enterLocalGroundExplorer(
          pos.coords.latitude,
          pos.coords.longitude,
          'My GPS Area'
        );
      },
      (err) => {
        setGpsBusy(false);
        setGpsError(
          err.code === err.PERMISSION_DENIED
            ? 'Location permission denied. Allow GPS access or select any place to inspect its HD ground terrain.'
            : 'Unable to determine GPS position right now.'
        );
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  }, [collapseSecondaryPanelsOnMobile]);

  useEffect(() => {
    const mount = canvasMountRef.current;
    const labels = labelLayerRef.current;
    if (!mount || !labels) return;

    let cancelled = false;
    let engine: EarthEngine | null = null;
    let raf2 = 0;

    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        if (cancelled) return;
        try {
          engine = new EarthEngine(mount, labels, {
            onSnapshot: (next) => setSnap(next),
            onContextMenu: (menu) => setContextMenu(menu),
            onToggleMenuShortcut: () => setDrawerOpen((prev) => !prev),
            onCupCanvasUpdate: (az, alt) => setCupSun({ az, alt }),
            onLaunchCityPairFlight: () => launchCityPairFlightRef.current(),
          });
          engine.setOnSelectGeoInfo((info) => setSelectedGeoInfo(info));
          engine.setOnSelectHistoryName((entry) => {
            setSelectedGeoInfo(null);
            setSelectedHistoryName(entry);
          });
          engineRef.current = engine;
        } catch (err) {
          const msg =
            err instanceof Error && /webgl/i.test(err.message)
              ? '3D WebGL view could not start in this browser. Enable hardware acceleration or try a WebGL-capable browser.'
              : err instanceof Error
                ? `3D view failed to start: ${err.message}`
                : '3D view failed to start.';
          mount.innerHTML = '';
          setSnap((prev) => ({ ...prev, loaded: true, loadingText: '', errorText: msg }));
        }
      });
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
      if (!engine) return;
      engine.setOnSelectGeoInfo(null);
      engine.setOnSelectHistoryName(null);
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const closeMenu = useCallback(() => {
    setContextMenu((prev) => (prev.open ? { ...prev, open: false } : prev));
  }, []);

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#03050a] select-none">
      {/* Isolated WebGL canvas mount */}
      <div ref={canvasMountRef} className="fixed inset-0 w-full h-full" />

      {/* Projected 3D map labels */}
      <div ref={labelLayerRef} className="fixed inset-0 pointer-events-none z-10 overflow-hidden" />

      {/* Cockpit Windshield Struts / Yacht Bow Frame / Circular ISS Cupola Overlay */}
      <VehicleFrameOverlay
        flight={snap.flight}
        yacht={snap.yacht}
        iss={snap.iss}
        cityPairFlight={snap.cityPair.flight}
        globeMode={snap.globeMode}
      />

      {/* Non-blocking Solar Clock loading / error card (user can look around immediately once 3D starts) */}
      {snap.errorText ? (
        <div className="pointer-events-auto fixed top-14 left-1/2 -translate-x-1/2 z-40 rounded-xl bg-rose-950/90 border border-rose-400/60 px-3.5 py-1.5 text-[11px] font-medium text-rose-100 shadow-lg max-w-[90vw] text-center">
          {snap.errorText}
        </div>
      ) : !snap.loaded || snap.loadingText ? (() => {
        const nowMs = Date.now();
        const aLive = astro(nowMs);
        const subsolar = describeSubsolarClock(aLive.sLon, aLive.sLat);
        const sublunar = describeSublunarClock(aLive.mLon, aLive.mLat);
        const moonPhase = phaseName(aLive.k, aLive.waxing);
        const moonIllum = Math.round(aLive.k * 100);
        const localClock = getUserLocalClockSummary(nowMs);
        return (
          <div
            className={`pointer-events-none fixed left-1/2 -translate-x-1/2 z-40 w-[min(92vw,420px)] rounded-2xl bg-[#061022]/90 border border-amber-400/45 px-3.5 py-2.5 text-[11px] text-slate-100 shadow-2xl backdrop-blur-md ${
              !snap.loaded ? 'top-1/2 -translate-y-1/2' : 'top-[58px] sm:top-[64px]'
            }`}
          >
            <div className="flex items-center justify-between gap-2 pb-1.5 mb-1.5 border-b border-slate-700/70">
              <span className="inline-flex items-center gap-1.5 font-semibold text-cyan-200">
                <Sun className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                <span>{snap.loadingText || 'Starting 3D Earth…'}</span>
              </span>
              <span className="font-mono-tabular text-[10px] text-slate-300">
                {localClock.timeStr} · {localClock.tzShort}
              </span>
            </div>
            <div className="space-y-0.5 leading-snug">
              <div className="text-slate-200">
                Your area:{' '}
                <span className="font-semibold text-white">
                  {localClock.timeStr} ({localClock.tzShort}, {localClock.utcOffsetLabel})
                </span>
              </div>
              <div className="text-amber-100">
                12:00 Solar Noon:{' '}
                <span className="font-semibold text-amber-300">
                  {subsolar.flag} Over {subsolar.placeLabel}
                </span>{' '}
                <span className="text-slate-300 font-mono-tabular">
                  ({subsolar.latStr}, {subsolar.lonStr} · {subsolar.utcZoneLabel})
                </span>
              </div>
              <div className="text-indigo-100">
                Current Moon:{' '}
                <span className="font-semibold text-indigo-300">
                  {sublunar.flag} Over {sublunar.placeLabel}
                </span>{' '}
                <span className="text-slate-300 font-mono-tabular">
                  ({sublunar.latStr}, {sublunar.lonStr} · {moonPhase}, {moonIllum}%)
                </span>
              </div>
              <div className="text-[10.5px] text-sky-200">
                Apparent Sun speed: <span className="font-mono-tabular font-semibold">15°/h</span> (~
                {subsolar.groundSpeedKmh.toLocaleString('en-US')} km/h here · ~1,670 km/h @ Eq · 1× Clock = 24h)
              </div>
            </div>
          </div>
        );
      })() : null}

      {/* All Settings · Earth Disk Controller Drawer */}
      <ControlDrawer
        open={drawerOpen}
        hideCollapsedHandle={true}
        onToggleOpen={toggleDrawer}
        snap={snap}
        flightHudOpen={flightHudOpen}
        yachtHudOpen={yachtHudOpen}
        weatherPanelOpen={weatherPanelOpen}
        issHudOpen={issHudOpen}
        kugelOpen={kugelOpen}
        mainBarVisible={mainBarVisible}
        bottomNavVisible={bottomNavVisible}
        onToggleKugel={toggleKugel}
        onToggleMainBar={toggleMainBar}
        onToggleBottomNav={toggleBottomNav}
        onZenMode={enterZenMode}
        onSelectBottomTab={handleSelectBottomTab}
        onOpenSkySubTab={handleOpenSkySubTab}
        onTogglePointWeather={() => engineRef.current?.togglePointWeather()}
        onApplySphere={(dx, dy, dz, mode, sp, dt) =>
          engineRef.current?.applySphereControl(dx, dy, dz, mode, sp, dt)
        }
        onSetWasdTarget={(t) => engineRef.current?.setWasdTarget(t)}
        onToggleEyeAltitudePreset={handleToggleEyeAltitudePreset}
        onSetZoomDistance={(d) => engineRef.current?.setCameraZoomDistance(d)}
        onZoomStep={(f) => engineRef.current?.zoomByFactor(f)}
        onSetDiskRotationDeg={(deg) => engineRef.current?.setDiskRotationDeg(deg)}
        onRotateStep={(deg) => engineRef.current?.rotateByDeg(deg)}
        onSetDiskFlipDeg={(deg) => engineRef.current?.setDiskFlipDeg(deg)}
        onFlipStep={(delta) => engineRef.current?.flipByDeg(delta)}
        onSetFlipAxis={(ax) => engineRef.current?.setFlipAxis(ax)}
        onNudgeWasd={(code, fast) => engineRef.current?.nudgeWasd(code, fast)}
        onVirtualKey={(code, down) => engineRef.current?.setVirtualKey(code, down)}
        onSelectFlightRoute={(id) => engineRef.current?.selectFlightRoute(id)}
        onSelectYachtRoute={(id) => engineRef.current?.selectYachtRoute(id)}
        onToggleCockpitView={handleToggleFlightCockpitView}
        onToggleBowView={handleToggleYachtBowView}
        onRefreshWeather={() => engineRef.current?.refreshWeather()}
        onSetWeatherFilters={(f) => engineRef.current?.setWeatherFilters(f)}
        onSetWeatherRealAlt={(ra) => engineRef.current?.setWeatherRealAlt(ra)}
        onSetTimePlayback={(action) => engineRef.current?.setTimePlayback(action)}
        onSetTimeWarpSpeed={(mag, dir) => engineRef.current?.setTimeWarpSpeed(mag, dir)}
        onJumpHours={(h) => engineRef.current?.jumpHours(h)}
        onJumpYears={(y) => engineRef.current?.jumpYears(y)}
        onSetYearDate={(iso) => engineRef.current?.setSimYearDate(iso)}
        onStartCelestialMotion={(k) => engineRef.current?.startCelestialMotion(k)}
        onNow={() => engineRef.current?.setNow()}
        onDayOfYear={(d) => engineRef.current?.setDayOfYear(d)}
        onSeason={(s) => engineRef.current?.setSeason(s)}
        onStartRide={(m) => engineRef.current?.startRide(m)}
        onStopRide={() => engineRef.current?.stopRide()}
        onAnalemmaPreset={(opts) => engineRef.current?.activateAnalemmaCleanPreset(opts)}
        onViewConstellationHemisphere={(h) => engineRef.current?.viewConstellationHemisphere(h)}
        onToggleFlightHud={toggleFlightHud}
        onToggleYachtHud={toggleYachtHud}
        onToggleWeatherPanel={toggleWeatherPanel}
        onToggleIssHud={toggleIssHud}
        onToggleIssCupola={handleToggleIssCupola}
        onFocusIssOverview={handleFocusIssOverview}
        onSetIssPlaying={(pl) => engineRef.current?.setIssPlaying(pl)}
        onSetIssSpeed={(sp) => engineRef.current?.setIssSpeed(sp)}
        onSetIssTrailEnabled={(en) => engineRef.current?.setIssTrailEnabled(en)}
        onSetIssTrailColor={(hex) => engineRef.current?.setIssTrailColor(hex)}
        onSetIssTrailThickness={(px) => engineRef.current?.setIssTrailThickness(px)}
        onSetIssShowFutureArc={(sh) => engineRef.current?.setIssShowFutureArc(sh)}
        onClearIssTrail={() => engineRef.current?.clearIssTrail()}
        onSetSubseaCableOptions={(opts) => engineRef.current?.setSubseaCableOptions(opts)}
        onFocusSubseaCable={(id) => engineRef.current?.focusSubseaCable(id)}
        onInspectBottomCables={() => engineRef.current?.inspectBottomSeabedCables()}
        onToggleRuler={() => engineRef.current?.setRulerActive(!snapRef.current.ruler.active)}
        onTraceCableOnRuler={(id) => engineRef.current?.traceCableOnRuler(id)}
        onLaunchYachtRecord={launchYachtRecord}
        onLaunchFlightRecord={launchFlightRecord}
        onSelectPlace={(id) => {
          setLidarCardOpen(true);
          engineRef.current?.goToPlace(id);
        }}
        onApplyPreset={(id) => {
          if (id === 'localGroundHd') collapseSecondaryPanelsOnMobile();
          engineRef.current?.applyPreset(id);
        }}
        onSelectEclipse={(eclipse) => engineRef.current?.goToEclipse(eclipse)}
        onJumpLunarPhase={(elongDeg, offsetDays, lookAtSky) =>
          engineRef.current?.jumpToLunarPhase(elongDeg, offsetDays, lookAtSky)
        }
        onFocusMoonSky={(opts) => engineRef.current?.focusMoonFromObserver(opts)}
        onSetEclipseCauseMode={(mode) => engineRef.current?.setEclipseCauseMode(mode)}
        onTogglePolarBeam={() =>
          engineRef.current?.setLayer('polarEclipseBeam', !snapRef.current.layers.polarEclipseBeam)
        }
        onSetMode={handleToggleMode}
        onSetMagnetismEnabled={(en) => engineRef.current?.setMagnetismEnabled(en)}
        onSetMagneticPreset={(p) => engineRef.current?.setMagneticPreset(p)}
        onSetMagneticFlowMode={(fm) => engineRef.current?.setMagneticFlowMode(fm)}
        onSetMagDotScale={(s) => engineRef.current?.setMagDotScale(s)}
        onSetMagLineWidth={(w) => engineRef.current?.setMagLineWidth(w)}
        onSetAuroraIntensity={(v) => engineRef.current?.setAuroraIntensity(v)}
        onSetHistoryMap={(id) => engineRef.current?.setHistoryMap(id)}
        onSetHistoryMapOpacity={(op) => engineRef.current?.setHistoryMapOpacity(op)}
        onFocusHistoryLandmark={(lat, lon, lbl) =>
          engineRef.current?.focusHistoryLandmark(lat, lon, lbl)
        }
        onFocusPyramid={(lat, lon, lbl, isUnderwater) =>
          engineRef.current?.focusPyramidSite(lat, lon, lbl, isUnderwater)
        }
        onSetActiveDiversion={(id) => engineRef.current?.setActiveDiversion(id)}
        getMinimapCanvas={() => engineRef.current?.getMinimapCanvas() ?? null}
        diversionHistorySignal={diversionHistorySignal}
        onStartRace={handleStartRace}
        onSetCernActive={(en) => engineRef.current?.setCernActive(en)}
        onSetCernMode={(m) => engineRef.current?.setCernMode(m)}
        onSetExaggeration={(v) => engineRef.current?.setExaggeration(v)}
        onSetBandStep={(v) => engineRef.current?.setBandStep(v)}
        onSetMeshDetail={(d) => engineRef.current?.setMeshDetail(d)}
        onSetAutoMeshLod={(en) => engineRef.current?.setAutoMeshLod(en)}
        onSetWireframeColor={(hex) => engineRef.current?.setWireframeColor(hex)}
        onSetAgl={(v) => engineRef.current?.setAgl(v)}
        onSetLayer={(k: keyof LayerToggles, val) => {
          engineRef.current?.setLayer(k, val);
          if (k === 'flightRoutes') setFlightHudOpen(Boolean(val));
          if (k === 'yachtRoutes') setYachtHudOpen(Boolean(val));
          if (k === 'issOrbit') setIssHudOpen(Boolean(val));
          if (k === 'weatherClouds') {
            if (val) {
              setWeatherPanelOpen(true);
              if (snap.weather.status === 'idle') engineRef.current?.refreshWeather();
            } else {
              setWeatherPanelOpen(false);
            }
          }
        }}
        onSetDomeParams={(opts) => engineRef.current?.setDomeParams(opts)}
        onToggleFlip={() => engineRef.current?.toggleFlip()}
        onToggleGlobe={() => engineRef.current?.toggleGlobe()}
        onGlobeBodyView={(w) => engineRef.current?.setGlobeBodyView(w)}
        onCameraPresetView={(v) => engineRef.current?.setCameraPresetView(v)}
        onToggleEyeView={() => engineRef.current?.toggleEyeView()}
        onReversePolarity={() => engineRef.current?.reversePolarity()}
        onOpenImpressum={() => setImpressumOpen(true)}
        onRefreshDisasters={() => engineRef.current?.refreshDisasters()}
        onSetDisasterFilters={(opts) => engineRef.current?.setDisasterFilters(opts)}
        onSelectDisaster={(id) => engineRef.current?.selectDisaster(id)}
        onFocusRingOfFire={() => engineRef.current?.focusRingOfFire()}
        onActivateVisionDome={(station, opts) =>
          engineRef.current?.activateVisionDomeStation(station, opts)
        }
        onUseMyGps={handleUseMyGps}
        gpsBusy={gpsBusy}
      />

      {/* Compact Top Info Bar: Fullscreen, Globus, Jump, From->To, Weather, Time, NPC Elev & Coords */}
      {!snap.race.active && !snap.cityPair.flight.active && !snap.freeFlight.active && !isFullscreen && (
        <MainInspectionBar
          snap={snap}
          visible={mainBarVisible}
          isFullscreen={isFullscreen}
          onToggleFullscreen={handleToggleFullscreen}
          onShow={() => setMainBarVisible(true)}
          onHide={() => setMainBarVisible(false)}
          onSelectPlace={(id) => {
            setLidarCardOpen(true);
            engineRef.current?.goToPlace(id);
          }}
          onSelectCityPair={(from, to) => engineRef.current?.setCityPairRoute(from, to)}
          onSetCityPairStops={(stops) => engineRef.current?.setCityPairStops(stops, { frameCamera: true })}
          onSetCityPairDrawMode={(active) => engineRef.current?.setCityPairDrawMode(active)}
          onStartCityPairFlight={handleStartCityPairFlight}
          onClearCityPair={() => engineRef.current?.clearCityPairRoute()}
          onToggleEyeView={() => engineRef.current?.toggleEyeView()}
          onToggleEyeAltitudePreset={handleToggleEyeAltitudePreset}
          onToggleMode={handleToggleMode}
          onAnalemmaPreset={(opts) => engineRef.current?.activateAnalemmaCleanPreset(opts)}
          onToggleGlobe={() => engineRef.current?.toggleGlobe()}
          onToggleFlip={() => engineRef.current?.toggleFlip()}
          onCameraPresetView={(v) => engineRef.current?.setCameraPresetView(v)}
          onGlobeBodyView={(w) => engineRef.current?.setGlobeBodyView(w)}
          onUseMyGps={handleUseMyGps}
          gpsBusy={gpsBusy}
          onUndoRuler={() => engineRef.current?.undoRulerPoint()}
          onFinishRulerPlacing={() => engineRef.current?.setRulerActive(false)}
          onClearRuler={() => engineRef.current?.clearRuler()}
          onTogglePointWeather={() => engineRef.current?.togglePointWeather()}
          onSetAgl={(agl) => engineRef.current?.setAgl(agl)}
          onSetWasdTarget={(target) => engineRef.current?.setWasdTarget(target)}
          onFocusNpcOrbit={() => engineRef.current?.focusNpcOrbit()}
          onSetTimePlayback={(action) => engineRef.current?.setTimePlayback(action)}
          onSetTimeWarpSpeed={(mag, dir) => engineRef.current?.setTimeWarpSpeed(mag, dir)}
          onSetSpeed={(val) => engineRef.current?.setSpeed(val)}
          onSetNow={() => engineRef.current?.setNow()}
          onJumpHours={(h) => engineRef.current?.jumpHours(h)}
          onToggleSunClockZones={() => {
            engineRef.current?.setTimeWarpSpeed(1, 1);
            engineRef.current?.setLayer('radialTimeZones', true);
            engineRef.current?.setLayer('actualTimeZones', true);
          }}
          onActivateVisionDome={(station, opts) =>
            engineRef.current?.activateVisionDomeStation(station, opts)
          }
        />
      )}

      {/* Non-blocking Sun Analemma Tropic Turn & Equator Equinox Date Flash Banner */}
      {!snap.race.active &&
        !snap.cityPair.flight.active &&
        !isFullscreen &&
        snap.layers.sunTrack &&
        snap.analemmaFlashDateLabel && (
          <div className="fixed top-[54px] left-1/2 -translate-x-1/2 z-20 pointer-events-none px-3">
            <div
              className={`px-3 py-1 rounded-lg border shadow-lg text-[11px] font-semibold tracking-tight backdrop-blur-sm animate-pulse whitespace-nowrap ${
                snap.analemmaFlashKind === 'equinox'
                  ? 'bg-emerald-950/90 border-emerald-400/80 text-emerald-100'
                  : snap.analemmaFlashKind === 'cancer'
                    ? 'bg-amber-950/90 border-amber-400/80 text-amber-100'
                    : 'bg-orange-950/90 border-orange-400/80 text-orange-100'
              }`}
            >
              {snap.analemmaFlashDateLabel}
            </div>
          </div>
        )}

      {/* iOS-Style Full-Width Bottom Navbar & Expandable Horizontal Control Trays */}
      {!isFullscreen && !snap.cityPair.flight.active && !snap.freeFlight.active && (
      <IosBottomDock
        visible={bottomNavVisible}
        activeTab={activeBottomTab}
        drawerOpen={drawerOpen}
        snap={snap}
        flightHudOpen={flightHudOpen}
        yachtHudOpen={yachtHudOpen}
        weatherPanelOpen={weatherPanelOpen}
        issHudOpen={issHudOpen}
        kugelOpen={kugelOpen}
        mainBarVisible={mainBarVisible}
        onSelectTab={handleSelectBottomTab}
        onToggleDrawer={toggleDrawer}
        onToggleKugel={toggleKugel}
        onToggleMainBar={toggleMainBar}
        onHideNavbar={() => setBottomNavVisible(false)}
        onShowNavbar={() => setBottomNavVisible(true)}
        onToggleMode={handleToggleMode}
        onToggleEyeView={() => engineRef.current?.toggleEyeView()}
        onToggleEyeAltitudePreset={handleToggleEyeAltitudePreset}
        onToggleGlobe={() => engineRef.current?.toggleGlobe()}
        onToggleFlip={() => engineRef.current?.toggleFlip()}
        onCameraPresetView={(v) => engineRef.current?.setCameraPresetView(v)}
        onGlobeBodyView={(w) => engineRef.current?.setGlobeBodyView(w)}
        onSetWasdTarget={(t) => engineRef.current?.setWasdTarget(t)}
        onSetAgl={(v) => engineRef.current?.setAgl(v)}
        onSetExaggeration={(v) => engineRef.current?.setExaggeration(v)}
        onSetBandStep={(v) => engineRef.current?.setBandStep(v)}
        onSetMeshDetail={(d) => engineRef.current?.setMeshDetail(d)}
        onSetAutoMeshLod={(en) => engineRef.current?.setAutoMeshLod(en)}
        onSetWireframeColor={(hex) => engineRef.current?.setWireframeColor(hex)}
        onSetLayer={(k: keyof LayerToggles, val) => {
          engineRef.current?.setLayer(k, val);
          if (k === 'flightRoutes') setFlightHudOpen(Boolean(val));
          if (k === 'yachtRoutes') setYachtHudOpen(Boolean(val));
          if (k === 'issOrbit') setIssHudOpen(Boolean(val));
          if (k === 'weatherClouds') {
            if (val) {
              setWeatherPanelOpen(true);
              if (snap.weather.status === 'idle') engineRef.current?.refreshWeather();
            } else {
              setWeatherPanelOpen(false);
            }
          }
        }}
        onSetSubseaCableOptions={(opts) => engineRef.current?.setSubseaCableOptions(opts)}
        onInspectBottomCables={() => engineRef.current?.inspectBottomSeabedCables()}
        onToggleRuler={() => engineRef.current?.setRulerActive(!snapRef.current.ruler.active)}
        onFocusRingOfFire={() => engineRef.current?.focusRingOfFire()}
        onToggleFlightHud={toggleFlightHud}
        onToggleYachtHud={toggleYachtHud}
        onToggleWeatherPanel={toggleWeatherPanel}
        onToggleIssHud={toggleIssHud}
        onToggleCockpitView={handleToggleFlightCockpitView}
        onToggleBowView={handleToggleYachtBowView}
        onToggleIssCupola={handleToggleIssCupola}
        onSelectFlightRoute={(id) => engineRef.current?.selectFlightRoute(id)}
        onSelectYachtRoute={(id) => engineRef.current?.selectYachtRoute(id)}
        onSetIssTrailEnabled={(en) => engineRef.current?.setIssTrailEnabled(en)}
        onFocusIssOverview={handleFocusIssOverview}
        onSetMagnetismEnabled={(en) => engineRef.current?.setMagnetismEnabled(en)}
        onSetMagneticPreset={(p) => engineRef.current?.setMagneticPreset(p)}
        onSetMagneticFlowMode={(fm) => engineRef.current?.setMagneticFlowMode(fm)}
        onReversePolarity={() => engineRef.current?.reversePolarity()}
        onSetMagDotScale={(s) => engineRef.current?.setMagDotScale(s)}
        onSetMagLineWidth={(w) => engineRef.current?.setMagLineWidth(w)}
        onSetAuroraIntensity={(v) => engineRef.current?.setAuroraIntensity(v)}
        onSetCernActive={(en) => engineRef.current?.setCernActive(en)}
        onSetCernMode={(m) => engineRef.current?.setCernMode(m)}
        onSetHistoryMap={(id) => engineRef.current?.setHistoryMap(id)}
        onSetHistoryMapOpacity={(op) => engineRef.current?.setHistoryMapOpacity(op)}
        onStartRide={(m) => engineRef.current?.startRide(m)}
        onStopRide={() => engineRef.current?.stopRide()}
        onToggleSunMoon={(en) => engineRef.current?.setLayer('sunMoon', en)}
        onToggleSecondSun={(en) => engineRef.current?.setLayer('secondSunCusp', en)}
        onSetTimeWarpSpeed={(mag, dir) => engineRef.current?.setTimeWarpSpeed(mag, dir)}
        onSetTimePlayback={(action) => engineRef.current?.setTimePlayback(action)}
        onJumpHours={(h) => engineRef.current?.jumpHours(h)}
        onJumpYears={(y) => engineRef.current?.jumpYears(y)}
        onSetYearDate={(iso) => engineRef.current?.setSimYearDate(iso)}
        onStartCelestialMotion={(k) => engineRef.current?.startCelestialMotion(k)}
        onNow={() => engineRef.current?.setNow()}
        onDayOfYear={(d) => engineRef.current?.setDayOfYear(d)}
        onSeason={(s) => engineRef.current?.setSeason(s)}
        onAnalemmaPreset={(opts) => engineRef.current?.activateAnalemmaCleanPreset(opts)}
        onJumpToVitDPeak={(mode) => engineRef.current?.jumpToVitDPeak(mode)}
        onSetAnalemmaStepSpeed={(kind) => {
          engineRef.current?.stopRide();
          engineRef.current?.setSpeed(kind);
        }}
        onMoveAnalemmaLon={(lon, kind) => engineRef.current?.moveAnalemmaToLon(lon, kind)}
        onSetAnalemmaForegroundLock={(en) => engineRef.current?.setAnalemmaForegroundLock(en)}
        onSetAnalemmaEarthSpinDeg={(deg) => engineRef.current?.setAnalemmaEarthSpinDeg(deg)}
        onSetAnalemmaEarthSpinAuto={(en) => engineRef.current?.setAnalemmaEarthSpinAuto(en)}
        onViewConstellationHemisphere={(h) => engineRef.current?.viewConstellationHemisphere(h)}
        onOpenTfeUnion={() => engineRef.current?.setTfeUnionMode(true)}
        onActivateVisionDome={(station, opts) =>
          engineRef.current?.activateVisionDomeStation(station, opts)
        }
        onJumpTfeCheckpoint={(utcHour, solsticeDec21) =>
          engineRef.current?.jumpTfeCheckpoint(utcHour, solsticeDec21)
        }
        onSetDomeParams={(opts) => engineRef.current?.setDomeParams(opts)}
        onFocusWanderingStar={(id) => engineRef.current?.focusWanderingStar(id)}
        onToggleStripDaylight={(en) => engineRef.current?.setStripDaylightForStars(en)}
        skySubTabSignal={skySubTabSignal}
        onFocusAntarcticaOverview={(enablePins = true) =>
          engineRef.current?.focusAntarcticaOverview(enablePins)
        }
        onSelectAntarcticaStation={handleSelectAntarcticaStation}
        onOpenAntarcticaDetails={() => setDismissedAntarcticaId(null)}
        onSelectHistoryName={(entry) => {
          setSelectedGeoInfo(null);
          setSelectedHistoryName(entry);
          engineRef.current?.focusHistoryName(entry);
        }}
        onFocusKobayashiOverview={() => engineRef.current?.focusKobayashiOverview()}
        onSelectKobayashiLand={(id, opts) =>
          engineRef.current?.selectKobayashiLand(id, opts)
        }
        onSetCityPairStart={(stop) =>
          engineRef.current?.setCityPairStops([stop], { frameCamera: false })
        }
        onAddCityPairStop={(stop) => engineRef.current?.addCityPairStop(stop, false)}
        onJumpLunarPhase={(elongDeg, offsetDays, lookAtSky) =>
          engineRef.current?.jumpToLunarPhase(elongDeg, offsetDays, lookAtSky)
        }
        onFocusMoonSky={(opts) => engineRef.current?.focusMoonFromObserver(opts)}
        onSetEclipseCauseMode={(mode) => engineRef.current?.setEclipseCauseMode(mode)}
        onTogglePolarBeam={() =>
          engineRef.current?.setLayer('polarEclipseBeam', !snapRef.current.layers.polarEclipseBeam)
        }
        onNudgeWasd={(code, fast) => engineRef.current?.nudgeWasd(code, fast)}
        onVirtualKey={(code, down) => engineRef.current?.setVirtualKey(code, down)}
        onSetZoomDistance={(d) => engineRef.current?.setCameraZoomDistance(d)}
        onZoomStep={(f) => engineRef.current?.zoomByFactor(f)}
        onSetDiskRotationDeg={(deg) => engineRef.current?.setDiskRotationDeg(deg)}
        onRotateStep={(deg) => engineRef.current?.rotateByDeg(deg)}
        onSetDiskFlipDeg={(deg) => engineRef.current?.setDiskFlipDeg(deg)}
        onFlipStep={(delta) => engineRef.current?.flipByDeg(delta)}
        onSetFlipAxis={(axis) => engineRef.current?.setFlipAxis(axis)}
        onApplySphere={(dx, dy, dz, mode, sp, dt) =>
          engineRef.current?.applySphereControl(dx, dy, dz, mode, sp, dt)
        }
        onOpenImpressum={() => setImpressumOpen(true)}
        onZenMode={enterZenMode}
        isFullscreen={isFullscreen}
        onToggleFullscreen={handleToggleFullscreen}
        onStartRace={handleStartRace}
        onFastSwapOrbit={handleFastSwapOrbit}
        onOpenContinentPicker={() => setContinentPickerOpen(true)}
        onStopRace={handleStopRace}
        onSetRaceCameraMode={(m) => engineRef.current?.setRaceCameraMode(m)}
        onSetRaceDifficulty={(d) => engineRef.current?.setRaceDifficulty(d)}
        onSetRaceSteerAssist={(en) => engineRef.current?.setRaceSteerAssist(en)}
        onFocusHistoryLandmark={(lat, lon, lbl) =>
          engineRef.current?.focusHistoryLandmark(lat, lon, lbl)
        }
        onFocusPyramid={(lat, lon, lbl, isUnderwater) =>
          engineRef.current?.focusPyramidSite(lat, lon, lbl, isUnderwater)
        }
        onSetActiveDiversion={(id) => engineRef.current?.setActiveDiversion(id)}
        getMinimapCanvas={() => engineRef.current?.getMinimapCanvas() ?? null}
        diversionHistorySignal={diversionHistorySignal}
        onSetFlightRadarMode={(mode) => engineRef.current?.setFlightRadarMode(mode)}
        onRefreshFlightRadar={() => engineRef.current?.refreshFlightRadar()}
        onSetFlightRadarTrails={(show) => engineRef.current?.setFlightRadarTrails(show)}
        onFocusFlightRadarPlane={(plane) => engineRef.current?.focusFlightRadarPlane(plane)}
        onClearFlightRadarSelection={() => engineRef.current?.clearFlightRadarSelection()}
        onFocusFlightRadarHub={(lat, lon, label) =>
          engineRef.current?.focusFlightRadarHub(lat, lon, label)
        }
        getFlightRadarPlanes={(query, limit) =>
          engineRef.current?.getFlightRadarPlanes(query, limit) ?? []
        }
      />
      )}

      {/* Floating Plane-of-Inertia Steuerungskreis (Bottom-Center) */}
      <Steuerungskugel
        open={kugelOpen}
        variant="floating"
        dockVisible={!isFullscreen && !snap.cityPair.flight.active && !snap.freeFlight.active && bottomNavVisible}
        snap={snap}
        getMinimapCanvas={() => engineRef.current?.getMinimapCanvas() ?? null}
        onClose={() => setKugelOpen(false)}
        onApplySphere={(dx, dy, dz, mode, sp, dt) =>
          engineRef.current?.applySphereControl(dx, dy, dz, mode, sp, dt)
        }
        onSelectViewPreset={(preset) => {
          const eng = engineRef.current;
          if (!eng) return;
          if (preset === 'walk') {
            eng.setWasdTarget('lighthouse');
            eng.setEyeAltitudePreset('ground');
            eng.setCameraTiltDeg(0);
          } else if (preset === 'plane') {
            if (snapRef.current.eyeView) eng.toggleEyeView(false);
            eng.setCameraPresetView('top');
          } else if (preset === 'moon') {
            eng.setEyeAltitudePreset('moon');
            eng.setCameraTiltDeg(-32);
            eng.zoomByFactor(1.45);
          } else if (preset === 'sun') {
            eng.setEyeAltitudePreset('sun');
            eng.setCameraTiltDeg(-30);
            eng.zoomByFactor(1.35);
          } else if (preset === 'edge') {
            if (snapRef.current.eyeView) eng.toggleEyeView(false);
            eng.setCameraPresetView('edge');
          } else if (preset === 'sky') {
            eng.setWasdTarget('lighthouse');
            eng.setEyeAltitudePreset('ground');
            eng.setCameraTiltDeg(26);
            eng.setLayer('wanderingStars', true);
          }
        }}
        onRotateStep={(deg) => engineRef.current?.rotateByDeg(deg)}
        onSetDiskRotationDeg={(deg) => engineRef.current?.setDiskRotationDeg(deg)}
        onSetWasdTarget={(t) => engineRef.current?.setWasdTarget(t)}
        onFlightStick={(steer, throttleDelta) =>
          engineRef.current?.setFreeFlightInput({ steer, throttleDelta })
        }
        onFocusIssOverview={handleFocusIssOverview}
        onStartRace={handleStartRace}
        onFastSwapOrbit={handleFastSwapOrbit}
        onResetTop={() => {
          engineRef.current?.setDiskRotationDeg(0);
          engineRef.current?.setCameraPresetView('top');
        }}
      />

      {/* Quick Launch: GTAiroplane 6 Free Flight + Mobile Widescreen Rotate */}
      {!snap.freeFlight.active && !snap.race.active && !snap.cityPair.flight.active && !isFullscreen && (
        <div className="pl-safe fixed bottom-[72px] sm:bottom-[76px] left-2 sm:left-3 z-20 flex items-center gap-1.5 pointer-events-auto">
          <button
            type="button"
            onClick={handleStartFreeFlight}
            title="Launch GTAiroplane 6 free-roam flight simulator in fullscreen with gyroscope"
            className="inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-xl bg-gradient-to-r from-cyan-500 to-emerald-400 hover:brightness-110 text-slate-950 border border-cyan-100/70 shadow-lg text-xs font-extrabold tracking-tight cursor-pointer"
          >
            <Plane className="w-3.5 h-3.5" />
            <span>GTAiroplane 6</span>
          </button>
          <RotateWideButton compact className="sm:hidden" />
        </div>
      )}

      {/* GTAiroplane 6 Free-Roam Flight Simulator HUD */}
      {snap.freeFlight.active && (
        <FreeFlightHud
          snap={snap}
          progress={engineRef.current?.getFreeFlightProgress() ?? createDefaultProgress()}
          isFullscreen={isFullscreen}
          onToggleFullscreen={handleToggleFullscreen}
          onExitFlight={() => {
            setSelectedGeoInfo(null);
            setTheaterFullscreen(false);
            if (document.fullscreenElement && document.exitFullscreen) {
              void document.exitFullscreen().catch(() => {});
            }
            engineRef.current?.stopFreeFlight();
          }}
          onTogglePause={() => {
            if (snap.freeFlight.paused) setSelectedGeoInfo(null);
            engineRef.current?.toggleFreeFlightPause();
          }}
          onSelectAircraft={(id) => engineRef.current?.setFreeFlightAircraft(id)}
          onSelectCamera={(mode) => engineRef.current?.setFreeFlightCamera(mode)}
          onSelectQuest={(qId) => engineRef.current?.setFreeFlightQuest(qId)}
          onLaunchQuest={(qId) => {
            setSelectedGeoInfo(null);
            engineRef.current?.launchFreeFlightAtQuest(qId);
          }}
          onAdvanceQuest={() => engineRef.current?.advanceFreeFlightQuest()}
          onClearDiscovery={() => engineRef.current?.clearFreeFlightDiscovery()}
          onToggleMuted={() =>
            engineRef.current?.setFreeFlightMuted(!snap.freeFlight.muted)
          }
          onSetThrottle={(t01) => engineRef.current?.setFreeFlightThrottle(t01)}
          onSetSpeedScale={(mult) => engineRef.current?.setFreeFlightSpeedScale(mult)}
          onSetGeoOptions={(opts) => engineRef.current?.setFreeFlightGeoOptions(opts)}
          onSetInput={(input) => engineRef.current?.setFreeFlightInput(input)}
          onResetLook={() => engineRef.current?.resetFreeFlightLook()}
          onResetProgress={() => engineRef.current?.resetFreeFlightProgress()}
        />
      )}

      {/* Beginner Geography Info Card (opens when clicking a city, river, peak, or wildlife spot on standard map or while paused in flight) */}
      {selectedGeoInfo && !snap.race.active && (
        <GeoInfoCard
          info={selectedGeoInfo}
          onClose={() => setSelectedGeoInfo(null)}
          onFlyHere={(lat, lon) => {
            setSelectedGeoInfo(null);
            engineRef.current?.flyOverGeoPoint(lat, lon);
          }}
          onOpenVisionDome={(station) => {
            engineRef.current?.activateVisionDomeStation(
              station,
              station === 'puntaArenas' ? { phase: 'sunrise' } : { datePreset: 'dec14' }
            );
          }}
        />
      )}

      {/* Historical / Antique City & Country Name Etymology Card */}
      {selectedHistoryName && !snap.race.active && (
        <HistoryNameCard
          entry={selectedHistoryName}
          onClose={() => setSelectedHistoryName(null)}
          onSelectEntry={(entry) => {
            setSelectedHistoryName(entry);
            engineRef.current?.focusHistoryName(entry);
          }}
          onFlyHere={(entry) => {
            engineRef.current?.focusHistoryName(entry);
          }}
        />
      )}

      {/* Commercial Long-Haul Flight Corridors & Cockpit View Card */}
      {flightHudOpen && (
        <FlightCockpitCard
          flight={snap.flight}
          globeMode={snap.globeMode}
          rightDockOpen={false}
          onClose={() => {
            engineRef.current?.setLayer('flightRoutes', false);
            setFlightHudOpen(false);
          }}
          onSelectRoute={(id) => engineRef.current?.selectFlightRoute(id)}
          onSetPlaying={(pl) => engineRef.current?.setFlightPlaying(pl)}
          onSetSpeed={(sp) => engineRef.current?.setFlightSpeed(sp)}
          onSetProgress={(p) => engineRef.current?.setFlightProgress(p)}
          onSetAltitudeMode={(ex) => engineRef.current?.setFlightAltitudeMode(ex)}
          onToggleCockpitView={handleToggleFlightCockpitView}
          onFocusIssOverview={() => handleFocusIssOverview('flights')}
          onToggleGlobe={() => engineRef.current?.toggleGlobe()}
          onOpenDiversionHistory={openDiversionHistory}
        />
      )}

      {/* World-Record Yacht Voyages & Front-of-Boat Bow View Card */}
      {yachtHudOpen && !flightHudOpen && (
        <YachtJourneyCard
          yacht={snap.yacht}
          globeMode={snap.globeMode}
          rightDockOpen={false}
          onClose={() => {
            engineRef.current?.setLayer('yachtRoutes', false);
            setYachtHudOpen(false);
          }}
          onSelectRoute={(id) => engineRef.current?.selectYachtRoute(id)}
          onSetPlaying={(pl) => engineRef.current?.setYachtPlaying(pl)}
          onSetSpeed={(sp) => engineRef.current?.setYachtSpeed(sp)}
          onSetProgress={(p) => engineRef.current?.setYachtProgress(p)}
          onToggleBowView={handleToggleYachtBowView}
          onFocusIssOverview={() => handleFocusIssOverview('yachts')}
          onToggleGlobe={() => engineRef.current?.toggleGlobe()}
        />
      )}

      {/* ISS Orbital Ride, Persistent Ground-Track Trail & Circular Cupola Deck */}
      {issHudOpen && !flightHudOpen && !yachtHudOpen && !weatherPanelOpen && (
        <IssCockpitCard
          iss={snap.iss}
          globeMode={snap.globeMode}
          rightDockOpen={false}
          onClose={() => {
            engineRef.current?.setIssActive(false);
            setIssHudOpen(false);
          }}
          onSetPlaying={(pl) => engineRef.current?.setIssPlaying(pl)}
          onSetSpeed={(sp) => engineRef.current?.setIssSpeed(sp)}
          onSetTrailEnabled={(en) => engineRef.current?.setIssTrailEnabled(en)}
          onSetTrailColor={(hex) => engineRef.current?.setIssTrailColor(hex)}
          onSetTrailThickness={(px) => engineRef.current?.setIssTrailThickness(px)}
          onSetShowFutureArc={(sh) => engineRef.current?.setIssShowFutureArc(sh)}
          onClearTrail={() => engineRef.current?.clearIssTrail()}
          onToggleCockpitView={handleToggleIssCupola}
          onFocusIssOverview={() => handleFocusIssOverview('iss')}
          onToggleGlobe={() => engineRef.current?.toggleGlobe()}
        />
      )}

      {/* Live Global Weather, 3D Cloud Forms & Precipitation Navigation Panel */}
      {weatherPanelOpen && (
        <WeatherPanel
          weather={snap.weather}
          globeMode={snap.globeMode}
          rightDockOpen={false}
          flightHudOpen={flightHudOpen || yachtHudOpen || issHudOpen}
          onClose={() => {
            engineRef.current?.setLayer('weatherClouds', false);
            setWeatherPanelOpen(false);
          }}
          onRefresh={() => engineRef.current?.refreshWeather()}
          onSetPlaying={(pl) => engineRef.current?.setWeatherPlaying(pl)}
          onSetSpeed={(sp) => engineRef.current?.setWeatherSpeed(sp)}
          onSetRealAlt={(ra) => engineRef.current?.setWeatherRealAlt(ra)}
          onSetFilters={(f) => engineRef.current?.setWeatherFilters(f)}
          onSelectStation={(id) => engineRef.current?.selectWeatherStation(id)}
          onFocusIssOverview={() => handleFocusIssOverview('weather')}
          onToggleGlobe={() => engineRef.current?.toggleGlobe()}
        />
      )}

      {/* Selected Earthquake or Volcano Detail Card */}
      {(() => {
        if (
          !snap.layers.disasters ||
          !snap.disasters.selectedId ||
          flightHudOpen ||
          yachtHudOpen ||
          weatherPanelOpen ||
          issHudOpen
        ) {
          return null;
        }
        const selectedDisaster =
          snap.disasters.earthquakes.find((e) => e.id === snap.disasters.selectedId) ??
          snap.disasters.volcanoes.find((v) => v.id === snap.disasters.selectedId) ??
          null;
        if (!selectedDisaster) return null;
        return (
          <DisasterDetailCard
            event={selectedDisaster}
            globeMode={snap.globeMode}
            rightDockOpen={false}
            onClose={() => engineRef.current?.selectDisaster(null, false)}
            onFocusEvent={(id) => engineRef.current?.selectDisaster(id, true)}
            onToggleGlobe={() => engineRef.current?.toggleGlobe()}
          />
        );
      })()}

      {/* Flight Radar Yellow Planes HUD (Live ADS-B & 24h Day Wave) */}
      {snap.layers.flightRadar && activeBottomTab !== 'flightRadar' && (
        <FlightRadarHud
          radar={snap.flightRadar}
          exaggeration={snap.exaggeration}
          onSetMode={(mode) => engineRef.current?.setFlightRadarMode(mode)}
          onRefresh={() => engineRef.current?.refreshFlightRadar()}
          onToggleTrails={(show) => engineRef.current?.setFlightRadarTrails(show)}
          onFocusPlane={(plane) => engineRef.current?.focusFlightRadarPlane(plane)}
          onClearSelection={() => engineRef.current?.clearFlightRadarSelection()}
          onClose={() => engineRef.current?.setLayer('flightRadar', false)}
        />
      )}

      {/* Detailed LiDAR Bare-Earth Scenery & Findings Overlay */}
      {snap.mode === 'lidarXray' && lidarCardOpen && !flightHudOpen && !yachtHudOpen && !weatherPanelOpen && !issHudOpen && (
        <LidarSiteOverlay
          obsLat={snap.obsLat}
          obsLon={snap.obsLon}
          eyeView={snap.eyeView}
          globeMode={snap.globeMode}
          rightDockOpen={false}
          onSelectSite={(id) => engineRef.current?.goToPlace(id)}
          onToggleEyeView={() => engineRef.current?.toggleEyeView()}
          onClose={() => setLidarCardOpen(false)}
        />
      )}

      {/* CERN Large Hadron Collider Magnetic Ring Mode Switcher */}
      {snap.cernActive && snap.mode !== 'lidarXray' && !flightHudOpen && !yachtHudOpen && !weatherPanelOpen && !issHudOpen && (
        <CernLhcCard
          cernMode={snap.cernMode}
          magneticFlowMode={snap.magneticFlowMode}
          polarityDir={snap.polarityDir}
          cernVortexTwist={snap.cernVortexTwist}
          cernNullKm={snap.cernNullKm}
          rightDockOpen={false}
          onSetCernMode={(m) => engineRef.current?.setCernMode(m)}
          onSetMagneticFlowMode={(fm) => engineRef.current?.setMagneticFlowMode(fm)}
          onToggleVortexTwist={(en) => engineRef.current?.setCernVortexTwist(en)}
          onReversePolarity={() => engineRef.current?.reversePolarity()}
          onHideCern={() => engineRef.current?.setCernActive(false)}
        />
      )}

      {/* Union Glacier Dec 14 TFE Anniversary & Punta Arenas Atmospheric Vision Dome Card */}
      {snap.tfeUnionMode &&
        !snap.race.active &&
        !snap.cityPair.flight.active &&
        !isFullscreen &&
        !flightHudOpen &&
        !yachtHudOpen &&
        !weatherPanelOpen &&
        !issHudOpen && (
          <TfeUnionCard
            snap={snap}
            rightDockOpen={false}
            onClose={() => engineRef.current?.setTfeUnionMode(false)}
            onSelectStation={(station) =>
              engineRef.current?.activateVisionDomeStation(station)
            }
            onJumpPhase={(phase, datePreset) =>
              engineRef.current?.jumpTfePhase(phase, datePreset)
            }
            onJumpCheckpoint={(utcHour, solsticeDec21) =>
              engineRef.current?.jumpTfeCheckpoint(utcHour, solsticeDec21)
            }
            onToggleVisionDome={(en) => engineRef.current?.setLayer('visionDome', en)}
            onToggleEyeView={() => engineRef.current?.toggleEyeView()}
            onToggleSecondSun={(en) => engineRef.current?.setLayer('secondSunCusp', en)}
            onToggleKobayashiOuter={(en) => {
              engineRef.current?.setLayer('kobayashiOuter', en);
              if (en) {
                engineRef.current?.focusKobayashiOverview();
              }
            }}
            onToggleStripDaylight={(en) => engineRef.current?.setStripDaylightForStars(en)}
            onSetDomeParams={(opts) => engineRef.current?.setDomeParams(opts)}
            onFocusWanderingStar={(id) => engineRef.current?.focusWanderingStar(id)}
            onToggleGlobe={() => engineRef.current?.toggleGlobe()}
            onSetPlaying={(play) => engineRef.current?.setSpeed(play ? '3600' : '0')}
          />
        )}

      {/* Floating Draggable Antarctica Station Details Card (Official Site, Live Cam, Photos, Wiki, Weather & Sun) */}
      {snap.selectedAntarcticaStationId &&
        snap.selectedAntarcticaStationId !== dismissedAntarcticaId &&
        !snap.race.active &&
        !snap.cityPair.flight.active &&
        !snap.freeFlight.active &&
        !isFullscreen && (() => {
          const st = ANTARCTICA_STATIONS.find((s) => s.id === snap.selectedAntarcticaStationId);
          if (!st) return null;
          return (
            <AntarcticaStationCard
              station={st}
              snap={snap}
              onClose={() => setDismissedAntarcticaId(st.id)}
              onSelectStation={handleSelectAntarcticaStation}
              onAddRouteStop={(stop) => engineRef.current?.addCityPairStop(stop, false)}
              onOpenVisionDome={() =>
                engineRef.current?.activateVisionDomeStation('unionGlacier', {
                  datePreset: 'dec14',
                })
              }
            />
          );
        })()}

      {/* Compass, Gyroscope, Dynamic Legend & Cup Caustic */}
      {!snap.race.active && !snap.cityPair.flight.active && !snap.freeFlight.active && !isFullscreen && (
        <CompassAndLegend
          snap={snap}
          cupSun={cupSun}
          rightDockOpen={false}
          getMinimapCanvas={() => engineRef.current?.getMinimapCanvas() ?? null}
          onCloseCoffeeCup={() => engineRef.current?.setLayer('coffeeCup', false)}
          onCloseLegend={() => engineRef.current?.setLayer('legend', false)}
          onSetCameraHeading={(deg) => engineRef.current?.setCameraHeadingDeg(deg)}
          onSetCameraTilt={(deg) => engineRef.current?.setCameraTiltDeg(deg)}
          onStepCameraTilt={(delta) => engineRef.current?.stepCameraTiltDeg(delta)}
          onSetCameraRoll={(roll) => engineRef.current?.setCameraRollDeg(roll)}
          onToggleFlip={() => engineRef.current?.toggleFlip()}
          onSetFlipAxis={(ax) => engineRef.current?.setFlipAxis(ax)}
          onSetExaggeration={(v) => engineRef.current?.setExaggeration(v)}
        />
      )}

      {/* Non-race / Non-flight Fullscreen Exit Floating Button pinned at Top-Left */}
      {isFullscreen && !snap.race.active && !snap.cityPair.flight.active && !snap.freeFlight.active && (
        <button
          type="button"
          onClick={handleToggleFullscreen}
          className="fixed top-2 left-2 z-40 inline-flex items-center gap-1.5 min-h-[36px] px-2.5 py-1 rounded-xl bg-amber-500 hover:bg-amber-400 border border-amber-300 text-xs font-bold text-slate-950 cursor-pointer shadow-xl"
        >
          <Minimize2 className="w-3.5 h-3.5 shrink-0" />
          <span>Exit Fullscreen</span>
        </button>
      )}

      {/* Custom Multi-Stop Route Flight & Earth/Sky Explorer HUD */}
      <CityPairFlightHud
        cityPair={snap.cityPair}
        globeMode={snap.globeMode}
        isFullscreen={isFullscreen}
        onToggleFullscreen={handleToggleFullscreen}
        onStopFlight={handleStopCityPairFlight}
        onSetPaused={(paused) => engineRef.current?.setCityPairFlightPaused(paused)}
        onSetCameraMode={(mode) => engineRef.current?.setCityPairFlightCameraMode(mode)}
        onSetSpeedMult={(mult) => engineRef.current?.setCityPairFlightSpeedMult(mult)}
        onSetAltitudeKm={(altKm) => engineRef.current?.setCityPairFlightAltitudeKm(altKm)}
        onSetProgress={(t) => engineRef.current?.setCityPairFlightProgress(t)}
        onResetLook={() => engineRef.current?.resetCityPairFlightLook()}
        onToggleGlobe={() => engineRef.current?.toggleGlobe()}
      />

      {/* Playful 1-Minute World Geography Race HUD */}
      <RaceHudOverlay
        race={snap.race}
        isFullscreen={isFullscreen}
        getMinimapCanvas={() => engineRef.current?.getMinimapCanvas() ?? null}
        onToggleFullscreen={handleToggleFullscreen}
        onStartRace={handleStartRace}
        onFastSwapOrbit={handleFastSwapOrbit}
        onOpenContinentPicker={() => setContinentPickerOpen(true)}
        onStopRace={handleStopRace}
        onRestartRace={() => engineRef.current?.restartRace()}
        onSetSubRoute={(id) => engineRef.current?.setRaceSubRoute(id)}
        onSetCameraMode={(m) => engineRef.current?.setRaceCameraMode(m)}
        onSetDifficulty={(d) => engineRef.current?.setRaceDifficulty(d)}
        onSetSteerAssist={(en) => engineRef.current?.setRaceSteerAssist(en)}
        onSetMuted={(mu) => engineRef.current?.setRaceMuted(mu)}
        onSetPaused={(p) => engineRef.current?.setRacePaused(p)}
        onResetLook={() => engineRef.current?.resetRaceLook()}
        onVirtualControls={(st, th, bs) =>
          engineRef.current?.setRaceVirtualControls(st, th, bs)
        }
        magnetismEnabled={snap.magnetismEnabled}
        seabedExploreActive={snap.flipped || snap.mode === 'bathymetry'}
        onToggleSeabedExplore={() => engineRef.current?.toggleRaceSeabedExplore()}
        onToggleMagnetismExplore={() => engineRef.current?.toggleRaceMagnetismExplore()}
      />

      {/* Right-Click Spatial & Side-Expanding Context Menu */}
      <ContextMenu
        menu={contextMenu}
        snap={snap}
        drawerOpen={drawerOpen}
        mainBarVisible={mainBarVisible}
        bottomNavVisible={bottomNavVisible}
        activeBottomTab={activeBottomTab}
        flightHudOpen={flightHudOpen}
        yachtHudOpen={yachtHudOpen}
        weatherPanelOpen={weatherPanelOpen}
        issHudOpen={issHudOpen}
        kugelOpen={kugelOpen}
        onClose={closeMenu}
        onMoveLighthouse={(u, v) => engineRef.current?.setObserverFromUV(u, v)}
        onStartRuler={(lat, lon, alt) => engineRef.current?.startRulerAt(lat, lon, alt)}
        onMeasureFromLighthouse={(lat, lon, alt) =>
          engineRef.current?.measureFromLighthouseTo(lat, lon, alt)
        }
        onAddWaypoint={(lat, lon, alt) => engineRef.current?.addRulerWaypoint(lat, lon, alt)}
        onUndoWaypoint={() => engineRef.current?.undoRulerPoint()}
        onClearRuler={() => engineRef.current?.clearRuler()}
        onToggleMode={handleToggleMode}
        onSetExaggeration={(v) => engineRef.current?.setExaggeration(v)}
        onSetBandStep={(v) => engineRef.current?.setBandStep(v)}
        onSetMeshDetail={(d) => engineRef.current?.setMeshDetail(d)}
        onSetAutoMeshLod={(en) => engineRef.current?.setAutoMeshLod(en)}
        onSetWireframeColor={(hex) => engineRef.current?.setWireframeColor(hex)}
        onSetMagnetismEnabled={(en) => engineRef.current?.setMagnetismEnabled(en)}
        onSetMagneticPreset={(p) => engineRef.current?.setMagneticPreset(p)}
        onSetMagneticFlowMode={(fm) => engineRef.current?.setMagneticFlowMode(fm)}
        onReversePolarity={() => engineRef.current?.reversePolarity()}
        onSetMagDotScale={(s) => engineRef.current?.setMagDotScale(s)}
        onSetMagLineWidth={(w) => engineRef.current?.setMagLineWidth(w)}
        onSetAuroraIntensity={(v) => engineRef.current?.setAuroraIntensity(v)}
        onSetCernActive={(en) => engineRef.current?.setCernActive(en)}
        onSetCernMode={(m) => engineRef.current?.setCernMode(m)}
        onSetHistoryMap={(id) => engineRef.current?.setHistoryMap(id)}
        onSetHistoryMapOpacity={(op) => engineRef.current?.setHistoryMapOpacity(op)}
        onSetLayer={(k, val) => {
          engineRef.current?.setLayer(k, val);
          if (k === 'flightRoutes') setFlightHudOpen(Boolean(val));
          if (k === 'yachtRoutes') setYachtHudOpen(Boolean(val));
          if (k === 'issOrbit') setIssHudOpen(Boolean(val));
          if (k === 'weatherClouds') {
            if (val) {
              setWeatherPanelOpen(true);
              if (snap.weather.status === 'idle') engineRef.current?.refreshWeather();
            } else {
              setWeatherPanelOpen(false);
            }
          }
        }}
        onSetSubseaCableOptions={(opts) => engineRef.current?.setSubseaCableOptions(opts)}
        onZoomStep={(f) => engineRef.current?.zoomByFactor(f)}
        onRotateStep={(deg) => engineRef.current?.rotateByDeg(deg)}
        onCameraPresetView={(v) => engineRef.current?.setCameraPresetView(v)}
        onToggleEyeView={() => engineRef.current?.toggleEyeView()}
        onToggleEyeAltitudePreset={handleToggleEyeAltitudePreset}
        onSetWasdTarget={(t) => engineRef.current?.setWasdTarget(t)}
        onSetAgl={(v) => engineRef.current?.setAgl(v)}
        onSetFlipAxis={(ax) => engineRef.current?.setFlipAxis(ax)}
        onStartCelestialMotion={(k) => engineRef.current?.startCelestialMotion(k)}
        onSetTimePlayback={(action) => engineRef.current?.setTimePlayback(action)}
        onSetTimeWarpSpeed={(mag) => engineRef.current?.setTimeWarpSpeed(mag)}
        onJumpYears={(y) => engineRef.current?.jumpYears(y)}
        onNow={() => engineRef.current?.setNow()}
        onAnalemmaPreset={(opts) => engineRef.current?.activateAnalemmaCleanPreset(opts)}
        onViewConstellationHemisphere={(h) => engineRef.current?.viewConstellationHemisphere(h)}
        onOpenTfeUnion={() => engineRef.current?.setTfeUnionMode(true)}
        onActivateVisionDome={(station, opts) =>
          engineRef.current?.activateVisionDomeStation(station, opts)
        }
        onOpenSkySubTab={handleOpenSkySubTab}
        onSetDomeParams={(opts) => engineRef.current?.setDomeParams(opts)}
        onJumpTfeCheckpoint={(utcHour, solsticeDec21) =>
          engineRef.current?.jumpTfeCheckpoint(utcHour, solsticeDec21)
        }
        onJumpLunarPhase={(elongDeg, offsetDays, lookAtSky) =>
          engineRef.current?.jumpToLunarPhase(elongDeg, offsetDays, lookAtSky)
        }
        onFocusMoonSky={(opts) => engineRef.current?.focusMoonFromObserver(opts)}
        onSetEclipseCauseMode={(mode) => engineRef.current?.setEclipseCauseMode(mode)}
        onTogglePolarBeam={() =>
          engineRef.current?.setLayer('polarEclipseBeam', !snapRef.current.layers.polarEclipseBeam)
        }
        onSetCityPairStart={(stop) =>
          engineRef.current?.setCityPairStops([stop], { frameCamera: false })
        }
        onAddCityPairStop={(stop) => engineRef.current?.addCityPairStop(stop, false)}
        onSetCityPairDrawMode={(active) => engineRef.current?.setCityPairDrawMode(active)}
        onStartCityPairFlight={handleStartCityPairFlight}
        onClearCityPair={() => engineRef.current?.clearCityPairRoute()}
        onFocusAntarcticaOverview={() => engineRef.current?.focusAntarcticaOverview(true)}
        onFocusKobayashiOverview={() => engineRef.current?.focusKobayashiOverview()}
        onSelectAntarcticaStation={handleSelectAntarcticaStation}
        onSelectKobayashiLand={(id, opts) => engineRef.current?.selectKobayashiLand(id, opts)}
        onFocusWanderingStar={(id) => engineRef.current?.focusWanderingStar(id)}
        onToggleStripDaylight={(en) => engineRef.current?.setStripDaylightForStars(en)}
        onSetAnalemmaForegroundLock={(en) => engineRef.current?.setAnalemmaForegroundLock(en)}
        onSetAnalemmaEarthSpinAuto={(en) => engineRef.current?.setAnalemmaEarthSpinAuto(en)}
        onEnterLocalGround={(lat, lon, label) =>
          void engineRef.current?.enterLocalGroundExplorer(lat, lon, label)
        }
        onUseMyGps={handleUseMyGps}
        onFocusPyramid={(lat, lon, lbl, isUnderwater) =>
          engineRef.current?.focusPyramidSite(lat, lon, lbl, isUnderwater)
        }
        onSetCameraHeading={(deg) => engineRef.current?.setCameraHeadingDeg(deg)}
        onSetCameraTilt={(deg) => engineRef.current?.setCameraTiltDeg(deg)}
        onSetCameraRoll={(deg) => engineRef.current?.setCameraRollDeg(deg)}
        onSetDisasterFilters={(opts) => engineRef.current?.setDisasterFilters(opts)}
        onRefreshDisasters={() => engineRef.current?.refreshDisasters()}
        onRefreshWeather={() => engineRef.current?.refreshWeather()}
        onToggleFlip={() => engineRef.current?.toggleFlip()}
        onToggleGlobe={() => engineRef.current?.toggleGlobe()}
        onToggleMainBar={toggleMainBar}
        onToggleBottomNav={toggleBottomNav}
        onSelectBottomTab={handleSelectBottomTab}
        onToggleDrawer={toggleDrawer}
        onOpenDiversionHistory={openDiversionHistory}
        onToggleFlightHud={toggleFlightHud}
        onToggleCockpitView={handleToggleFlightCockpitView}
        onToggleYachtHud={toggleYachtHud}
        onToggleBowView={handleToggleYachtBowView}
        onToggleWeatherPanel={toggleWeatherPanel}
        onToggleIssHud={toggleIssHud}
        onToggleIssCupola={handleToggleIssCupola}
        onToggleKugel={toggleKugel}
        onOpenImpressum={() => setImpressumOpen(true)}
        onFocusRingOfFire={() => engineRef.current?.focusRingOfFire()}
        onInspectBottomCables={() => engineRef.current?.inspectBottomSeabedCables()}
        onToggleRuler={() => engineRef.current?.setRulerActive(!snapRef.current.ruler.active)}
        onFocusIssOverview={handleFocusIssOverview}
        isFullscreen={isFullscreen}
        onToggleFullscreen={handleToggleFullscreen}
        onZenMode={enterZenMode}
        onStartRace={handleStartRace}
        onOpenContinentPicker={() => setContinentPickerOpen(true)}
        onStopRace={handleStopRace}
        onSetRaceCameraMode={(m) => engineRef.current?.setRaceCameraMode(m)}
        onSetRaceDifficulty={(d) => engineRef.current?.setRaceDifficulty(d)}
        onSetRaceSteerAssist={(en) => engineRef.current?.setRaceSteerAssist(en)}
      />

      {/* Detailed Local Ground Explorer HUD (18×18 km HD Terrain, Rivers, Peaks & Offline Packs) */}
      <LocalGroundHud
        local={snap.localGround}
        onExit={() => engineRef.current?.exitLocalGroundExplorer()}
        onUseMyGps={handleUseMyGps}
        gpsBusy={gpsBusy}
        gpsError={gpsError}
        onSaveOffline={() => engineRef.current?.saveCurrentLocalAreaOffline()}
        onLoadSavedArea={(lat, lon, label) =>
          engineRef.current?.loadSavedLocalArea(lat, lon, label)
        }
        onDeleteSavedArea={(key) => void engineRef.current?.deleteSavedLocalArea(key)}
        onFocusFeature={(lat, lon) => engineRef.current?.focusLocalFeature(lat, lon)}
        onUpdateOptions={(opts) => engineRef.current?.setLocalGroundOptions(opts)}
        cityLabels={snap.layers.cityLabels}
        peakLabels={snap.layers.peakLabels}
        onToggleCityLabels={() =>
          engineRef.current?.setLayer('cityLabels', !snapRef.current.layers.cityLabels)
        }
        onTogglePeakLabels={() =>
          engineRef.current?.setLayer('peakLabels', !snapRef.current.layers.peakLabels)
        }
      />

      {/* Offline Connectivity Banner */}
      <OfflineIndicator />

      {/* Continent Selector Modal ("Which continent would you like to explore?") */}
      <ContinentPickerModal
        open={continentPickerOpen}
        race={snap.race}
        onClose={() => setContinentPickerOpen(false)}
        onSelectContinent={(tId, sId) => {
          if (snap.race.active) {
            handleFastSwapOrbit(tId, sId);
          } else {
            handleStartRace(tId, sId);
          }
        }}
      />

      {/* Impressum, Data Sources & Credentials Modal */}
      <ImpressumModal open={impressumOpen} onClose={() => setImpressumOpen(false)} />
    </div>
  );
}
