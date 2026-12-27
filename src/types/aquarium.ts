// 아쿠아리움 엔진, 렌더러, 사운드 및 UI에서 공용으로 사용하는 핵심 타입 정의

export type FishSpecies =
  | 'neonTetra'
  | 'guppy'
  | 'angelfish'
  | 'betta'
  | 'hastatus'
  | 'zebraDanio'
  | 'redPlaty'
  | 'rasbora'
  | 'rummyNose'
  | 'rainbowfish'
  | 'goldfish'
  | 'koi'
  | 'pearlGourami'
  | 'ramirezi'
  | 'clownfish'
  | 'blueTang'
  | 'yellowTang'
  | 'butterflyfish'
  | 'moorishIdol'
  | 'mandarinFish'
  | 'miniTurtle'
  | 'jellyfishLong'
  | 'jellyfishChubby'
  | 'jellyfishMoon'
  | 'seahorse'
  | 'springButterfly'
  | 'blossomSprite'
  | 'honeyBee'
  | 'springLadybug'
  | 'tulipFairy'
  | 'summerDuck'
  | 'vacationDolphin'
  | 'tropicalRay'
  | 'beachStarfish'
  | 'snorkelWhale'
  | 'mapleFish'
  | 'halloweenGhost'
  | 'pumpkinLantern'
  | 'halloweenBat'
  | 'autumnSquirrel'
  | 'santaSleigh'
  | 'reindeer'
  | 'snowmanBuddy'
  | 'gingerbreadMan'
  | 'christmasPenguin';

export type FishPersonality = 'curious' | 'shy';

export type FishDensity = 'low' | 'normal' | 'high';

export type FoodType = 'pellet' | 'wafer';

export type FpsMode = 60 | 30;

export type CleanerKind = 'corydoras' | 'pleco' | 'snail' | 'shrimp';

export type PlantKind =
  | 'vallisneria'
  | 'sword'
  | 'rotala'
  | 'javaFern'
  | 'redRotala'
  | 'lotus'
  | 'hairgrass'
  | 'anemone';

export type AquascapeTheme =
  | 'coral'
  | 'wood'
  | 'rock'
  | 'planted'
  | 'classic'
  | 'dutch'
  | 'moonStone'
  | 'forest'
  | 'meadow'
  | 'neonCoral'
  | 'deepReef'
  | 'neonRock'
  | 'iwagumi'
  | 'reedStream'
  | 'paludarium'
  | 'springBlossom'
  | 'springButterfly'
  | 'summerBeach'
  | 'summerResort'
  | 'autumnMaple'
  | 'autumnHalloween'
  | 'winterTree'
  | 'winterVillage';

export type ArtStyle = 'realistic' | 'pixel';

export type AirPumpStyle = 'shell' | 'house';

export type SeasonMode = 'auto' | 'spring' | 'summer' | 'autumn' | 'winter';

export type ResolvedSeason = 'spring' | 'summer' | 'autumn' | 'winter';

export type LightingMode = 'auto' | 'morning' | 'day' | 'sunset' | 'evening' | 'night';

export type ResolvedLighting = 'morning' | 'day' | 'sunset' | 'evening' | 'night';

export type WeatherMode = 'auto' | 'clear' | 'rain' | 'snow';

export type EffectiveWeather = 'clear' | 'rain' | 'snow';

export type WeatherPreviewMode = 'none' | 'rain' | 'snow';

export type WallpaperChangeMode = 'off' | 'onWake' | 'interval' | 'both';

export type WallpaperChangeIntervalMin = 5 | 15 | 30 | 60;

export type WallpaperQuality = 'eco' | 'standard' | 'high';

export interface SavedLocation {
  lat: number;
  lon: number;
  cityName: string;
  source: 'geolocation' | 'city';
}

export interface CachedForecast {
  cacheKey: string;
  date: string;
  lat: number;
  lon: number;
  cityName: string;
  weather: EffectiveWeather;
  sunriseMin: number;
  sunsetMin: number;
  fetchedAt: number;
}

export interface GeocodingResult {
  id: number;
  name: string;
  country?: string;
  admin1?: string;
  latitude: number;
  longitude: number;
}

export interface PixelShiftOffset {
  x: number;
  y: number;
}

export interface PortraitFrame {
  leftX: number;
  rightX: number;
  width: number;
  centerX: number;
  topY: number;
  ceilingY: number;
  extraHeight: number;
  seamY: number;
}

export interface WorldBounds {
  width: number;
  height: number;
  waterSurfaceY: number;
  substrateBaseY: number;
  dpr: number;
  zoomScale: number;
  viewportWidth: number;
  viewportHeight: number;
  /** 정준(1280×800) 조경 좌표계에서 실제 수면선에 대응되는 상단 Y 한계 (조경 렌더링 전용) */
  canonicalTopY?: number;
  /** 확장 파노라마 윙 렌더링용 정준 X 최소·최대 한계 */
  canonicalMinX?: number;
  canonicalMaxX?: number;
  /** 세로(스마트폰·태블릿 세로) 화면에서 상부 수직 조경을 그리기 위한 정준 좌표 프레임 */
  portraitFrame?: PortraitFrame;
}

export interface SpineSegment {
  x: number;
  y: number;
  angle: number;
}

export interface FishEntity {
  id: number;
  species: FishSpecies;
  personality: FishPersonality;
  x: number;
  y: number;
  vx: number;
  vy: number;
  heading: number;
  speed: number;
  baseSpeed: number;
  length: number;
  bodyHeight: number;
  segmentCount: number;
  segmentSpacing: number;
  /** 생물 크기 비율(creatureScale) 조절을 위한 기본 크기 */
  baseLength: number;
  baseBodyHeight: number;
  baseSegmentSpacing: number;
  segments: SpineSegment[];
  swimPhase: number;
  turnRate: number;
  wanderAngle: number;
  /** 자유 배회 시 향하는 절대 방향(라디안). heading을 매 프레임 따라가지 않아야 제자리 맴돌기가 생기지 않는다. */
  wanderHeading: number;
  wanderTimer: number;
  preferredDepthMin: number;
  preferredDepthMax: number;
  /** 색상 변형 인덱스 및 색상 정보 */
  variant: number;
  primaryColor: string;
  secondaryColor: string;
  finColor: string;
  /** 유리 두드리기 반응 상태 */
  reactionMode: 'none' | 'curiousApproach' | 'curiousLinger' | 'shyFlee';
  reactionTimer: number;
  reactionTargetX: number;
  reactionTargetY: number;
  /** 밀도 변경 시 서서히 등장하거나 퇴장하기 위한 투명도 및 상태 */
  opacity: number;
  leaving: boolean;
  leaveTargetX: number;
  /** 최근 식사 시각(초, O(1) 2분 최대 3회 제한) 및 웨이퍼 누적 섭식량 */
  mealTimes: number[];
  waferNibbleAccum: number;
  /** 수면 호흡 종(거북이·베타·구라미 등)의 호흡 타이머 및 부상 상태 */
  breathTimer: number;
  surfacingForAir: boolean;
  /**
   * 종별 고유 행동 상태 (speciesHabits.ts 참고)
   * - approachPerch/perch: 해마의 수초 이동/붙잡고 쉬기
   * - chase: 영역성 종의 짧은 추격
   * - hover: 꿀벌·무당벌레의 정지 비행
   * - sink: 해파리의 하강 구간
   */
  habitMode: 'none' | 'approachPerch' | 'perch' | 'chase' | 'hover' | 'sink';
  habitTimer: number;
  /** 보금자리 또는 붙잡은 수초의 id (없으면 null) */
  habitPlantId: number | null;
  habitRatio: number;
  chaseTargetId: number | null;
}

export interface CleanerEntity {
  id: number;
  kind: CleanerKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  heading: number;
  facing: 1 | -1;
  size: number;
  /** 생물 크기 비율(creatureScale) 조절을 위한 기본 크기 */
  baseSize: number;
  variant: number;
  /** 코리도라스/플레코/새우/달팽이 구역 행동 모드 */
  zone: 'bottom' | 'glass' | 'decor' | 'plant';
  stateTimer: number;
  resting: boolean;
  /** 새우의 가벼운 도약(hop) 상태 */
  hopVy: number;
  isHopping: boolean;
  /** 유리벽·유목·수초 부착 시 기준 인덱스 */
  anchorIndex: number;
  anchorRatio: number;
  phase: number;
  /** 최근 식사 시각(초, O(1) 2분 최대 3회 제한) 및 웨이퍼 누적 섭식량 */
  mealTimes: number[];
  waferNibbleAccum: number;
}

export interface RootedPlant {
  id: number;
  kind: PlantKind;
  layer: 'back' | 'front';
  /** 정규화 X 위치 (0~1) */
  u: number;
  x: number;
  baseY: number;
  heightRatio: number;
  bladeCount: number;
  blades: PlantBlade[];
  hueShift: number;
  elevationRatio?: number;
  tintColor?: string;
  accentColor?: string;
}

export interface PlantBlade {
  offsetX: number;
  lengthRatio: number;
  width: number;
  segmentCount: number;
  /** 각 세그먼트의 현재 각도 편향(라디안) */
  angles: number[];
  angularVelocities: number[];
  lean: number;
  phase: number;
}

export interface FloatingPlant {
  id: number;
  kind: 'duckweed' | 'frogbit';
  x: number;
  y: number;
  vx: number;
  radius: number;
  leafCount: number;
  rotation: number;
  rootLengths: number[];
  rootAngles: number[];
  phase: number;
}

export interface PelletFood {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  phase: number;
  settled: boolean;
  age: number;
  bitesLeft: number;
  maxBites: number;
}

export interface WaferFood {
  id: number;
  x: number;
  y: number;
  /** 남은 양 (1.0 -> 0.0 소멸) */
  amount: number;
  maxRadius: number;
  nibblers: number;
  age: number;
  crumbPhase: number;
}

export interface GlassRipple {
  id: number;
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  rings: number;
  isFoodImpact?: boolean;
}

export interface AmbientBubble {
  id: number;
  x: number;
  y: number;
  vy: number;
  radius: number;
  wobblePhase: number;
  wobbleAmp: number;
  silent?: boolean;
}

export interface DecorPiece {
  id: number;
  kind: 'driftwood' | 'stone';
  /** 정규화 X 위치 (0~1) */
  u: number;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  variant: number;
  style?: AquascapeTheme;
  hiddenVisual?: boolean;
}

export interface AirPumpState {
  style: AirPumpStyle;
  u: number;
  x: number;
  y: number;
  width: number;
  height: number;
  /** 조개 열림 정도 (0: 닫힘 ~ 1: 완전히 열림) */
  openAmount: number;
  cycleTime: number;
  bubbleTimer: number;
}

export interface FountainDroplet {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  isSplash: boolean;
  alpha: number;
}

export interface FountainState {
  u: number;
  x: number;
  nozzleY: number;
  splashX: number;
  droplets: FountainDroplet[];
}

export interface RainDrop {
  x: number;
  y: number;
  vx: number;
  vy: number;
  length: number;
  alpha: number;
}

export interface RainTrail {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  age: number;
  maxAge: number;
}

export interface Snowflake {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  variant: number;
  phase: number;
  resting: boolean;
  restTimer: number;
  alpha: number;
  scale: number;
}

export interface SeasonPalette {
  id: ResolvedSeason;
  waterTop: string;
  waterMid: string;
  waterDeep: string;
  waterBottom: string;
  topGlowRgb: [number, number, number];
  rayRgb: [number, number, number];
  causticsRgb: [number, number, number];
  sandTop: string;
  sandMid: string;
  sandDeep: string;
  sandBottom: string;
  sandBack: string;
  sandRim: string;
  vallisDark: string;
  vallisLight: string;
  swordDark: string;
  swordLight: string;
  fernDark: string;
  fernLight: string;
  rotalaStem: string;
  rotalaLeaf: string;
  floatingLight: string;
  floatingDark: string;
  floatingRoot: string;
  blossomAccent: string | null;
  /** 픽셀화 모드 제한 팔레트 */
  pixelPalette: {
    waterBands: [string, string, string, string];
    sandBands: [string, string, string];
    plantColors: [string, string, string];
    floatingColors: [string, string];
    blossom: string | null;
  };
}

export interface LightingVisuals {
  airTopRgb: [number, number, number];
  airBotRgb: [number, number, number];
  tintRgb: [number, number, number];
  tintAlpha: number;
  rayAlpha: number;
  causticsAlpha: number;
  moonAlpha: number;
  nightFactor: number;
  creatureVeilAlpha: number;
  houseGlowAlpha: number;
  luminanceDimAlpha: number;
}

export type FishCounts = Record<FishSpecies, number>;

export type CleanerCounts = Record<CleanerKind, number>;

export interface AquariumSettings {
  artStyle: ArtStyle;
  aquascapeTheme: AquascapeTheme;
  density: FishDensity;
  fishCounts: FishCounts;
  cleanerCounts: CleanerCounts;
  airPumpStyle: AirPumpStyle;
  seasonMode: SeasonMode;
  lightingMode: LightingMode;
  weatherMode: WeatherMode;
  weatherPreview: WeatherPreviewMode;
  feedingMode: boolean;
  foodType: FoodType;
  fpsMode: FpsMode;
  soundMuted: boolean;
  volumeFountain: number;
  volumeBubbles: number;
  volumeRain: number;
  volumeTap: number;
  zoomScale: number;
  creatureScale: number;
  wallpaperChangeMode: WallpaperChangeMode;
  wallpaperChangeIntervalMin: WallpaperChangeIntervalMin;
  wallpaperQuality: WallpaperQuality;
  wallpaperShuffleTheme: boolean;
  wallpaperShuffleCreatures: boolean;
  randomDensity: FishDensity;
  excludedRandomThemes: AquascapeTheme[];
  nightNeonGlow: boolean;
  seasonalEventEnabled: boolean;
}

export interface EngineMetrics {
  fps: number;
  targetFps: FpsMode;
  artStyle: ArtStyle;
  aquascapeTheme: AquascapeTheme;
  width: number;
  height: number;
  waterSurfaceY: number;
  fishCount: number;
  fishIds: number[];
  cleanerCount: number;
  pelletCount: number;
  waferCount: number;
  rippleCount: number;
  bubbleCount: number;
  fountainDropCount: number;
  weatherParticleCount: number;
  rootedPlantCount: number;
  floatingPlantCount: number;
  resolvedSeason: ResolvedSeason;
  resolvedLighting: ResolvedLighting;
  effectiveWeather: EffectiveWeather;
  nightFactor: number;
  pixelShift: PixelShiftOffset;
  lastClampedDt: number;
  simTime: number;
}
