// 아쿠아리움 엔진, 렌더러 및 UI에서 공용으로 사용하는 핵심 타입 정의

export type FishSpecies = 'neonTetra' | 'guppy' | 'angelfish' | 'betta';

export type FishPersonality = 'curious' | 'shy';

export type FishDensity = 'low' | 'normal' | 'high';

export type FoodType = 'pellet' | 'wafer';

export type FpsMode = 60 | 30;

export type CleanerKind = 'corydoras' | 'pleco' | 'snail' | 'shrimp';

export type PlantKind = 'vallisneria' | 'sword' | 'rotala' | 'javaFern';

export interface WorldBounds {
  width: number;
  height: number;
  waterSurfaceY: number;
  substrateBaseY: number;
  dpr: number;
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
  segments: SpineSegment[];
  swimPhase: number;
  turnRate: number;
  wanderAngle: number;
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
}

export interface AquariumSettings {
  density: FishDensity;
  feedingMode: boolean;
  foodType: FoodType;
  fpsMode: FpsMode;
}

export interface EngineMetrics {
  fps: number;
  targetFps: FpsMode;
  width: number;
  height: number;
  waterSurfaceY: number;
  fishCount: number;
  fishIds: number[];
  cleanerCount: number;
  pelletCount: number;
  waferCount: number;
  rippleCount: number;
  rootedPlantCount: number;
  floatingPlantCount: number;
  lastClampedDt: number;
  simTime: number;
}
