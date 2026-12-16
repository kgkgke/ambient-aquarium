import { clamp } from './math';
import type {
  AquascapeTheme,
  DecorPiece,
  PortraitFrame,
  RootedPlant,
  WorldBounds,
} from '../types/aquarium';

export const AQUASCAPE_REF_WIDTH = 1280;
export const AQUASCAPE_REF_HEIGHT = 800;
export const AQUASCAPE_REF_SURFACE_Y = 72;
export const AQUASCAPE_REF_SUBSTRATE_Y = 700;
export const AQUASCAPE_REF_DEPTH = AQUASCAPE_REF_SUBSTRATE_Y - AQUASCAPE_REF_SURFACE_Y;

export interface AquascapeStage {
  scale: number;
  offsetX: number;
  offsetY: number;
  width: number;
  depth: number;
  canonicalTopY: number;
  portraitFrame?: PortraitFrame;
}

/**
 * 화면 크기에 따라 수조의 수면선, 바닥 기준선 및 뷰포트·확대 배율 정보를 계산한다.
 * 상단 약 9%는 공기층으로 비워 두고 그 아래를 수면선으로 사용한다.
 */
export function computeWorldBounds(
  width: number,
  height: number,
  dpr: number,
  zoomScale = 1,
  viewportWidth?: number,
  viewportHeight?: number
): WorldBounds {
  const safeW = Math.max(120, width);
  const safeH = Math.max(120, height);
  const safeZoom = clamp(zoomScale || 1, 0.4, 2.5);
  const vpW = Math.max(120, Math.round(viewportWidth ?? safeW * safeZoom));
  const vpH = Math.max(120, Math.round(viewportHeight ?? safeH * safeZoom));
  const waterSurfaceY = Math.round(clamp(safeH * 0.09, 16, safeH * 0.14));
  const substrateBaseY = Math.round(safeH * 0.875);

  return {
    width: safeW,
    height: safeH,
    waterSurfaceY,
    substrateBaseY,
    dpr: clamp(dpr, 0.25, 12),
    zoomScale: safeZoom,
    viewportWidth: vpW,
    viewportHeight: vpH,
  };
}

/**
 * 어항 배경·장식·수초가 1:1 동일 비율로 확대/축소되고 태블릿 세로 회전 시에도
 * 가로/세로 찌그러짐 없이 자연스럽게 배치되도록 정준(1280×800) 조경 스테이지를 계산한다.
 * 기준 배율은 줌 전 실제 CSS 뷰포트 크기만으로 결정되므로,
 * zoomScale 변경 시 배경과 모든 객체가 동일한 비율로 함께 커지거나 작아진다.
 */
export function getAquascapeStage(bounds: WorldBounds): AquascapeStage {
  const zoom = clamp(bounds.zoomScale || 1, 0.4, 2.5);
  const cssW = Math.max(120, bounds.viewportWidth || bounds.width * zoom);
  const cssH = Math.max(120, bounds.viewportHeight || bounds.height * zoom);
  const cssSurf = Math.round(clamp(cssH * 0.09, 16, cssH * 0.14));
  const cssSub = Math.round(cssH * 0.875);
  const cssDepth = Math.max(120, cssSub - cssSurf);

  const fitW = cssW / AQUASCAPE_REF_WIDTH;
  const fitH = cssDepth / AQUASCAPE_REF_DEPTH;
  const scale = fitW <= fitH ? Math.sqrt(fitW * fitH) : Math.min(fitW, fitH * 1.18);

  const width = AQUASCAPE_REF_WIDTH * scale;
  const depth = AQUASCAPE_REF_DEPTH * scale;
  const offsetX = (bounds.width - width) * 0.5;
  const offsetY = bounds.substrateBaseY - AQUASCAPE_REF_SUBSTRATE_Y * scale;
  const canonicalTopY = Math.min(
    AQUASCAPE_REF_SURFACE_Y,
    (bounds.waterSurfaceY - offsetY) / Math.max(0.001, scale)
  );

  const baseTopY = AQUASCAPE_REF_SUBSTRATE_Y - cssDepth / Math.max(0.001, scale);
  const extraHeight = AQUASCAPE_REF_SURFACE_Y - baseTopY;
  const isPortrait = cssW <= cssH * 1.02 && extraHeight >= 90;
  let portraitFrame: PortraitFrame | undefined;
  if (isPortrait) {
    const safeScale = Math.max(0.001, scale);
    const visW = Math.min(AQUASCAPE_REF_WIDTH, cssW / safeScale);
    const fullVisW = bounds.width / safeScale;
    const centerX = AQUASCAPE_REF_WIDTH * 0.5;
    portraitFrame = {
      leftX: Math.min(centerX - visW * 0.5, centerX - fullVisW * 0.5),
      rightX: Math.max(centerX + visW * 0.5, centerX + fullVisW * 0.5),
      width: visW,
      centerX,
      topY: baseTopY,
      ceilingY: Math.min(baseTopY, canonicalTopY),
      extraHeight,
      seamY: AQUASCAPE_REF_SURFACE_Y,
    };
  }

  return {
    scale,
    offsetX,
    offsetY,
    width,
    depth,
    canonicalTopY,
    portraitFrame,
  };
}

/**
 * 세로 화면일 때 배경 상층부와 어울리도록 키 큰 줄기·리본 수초 높이를 자연스럽게 상향한다.
 */
export function getRootedPlantMaxHeight(
  plant: Pick<RootedPlant, 'kind' | 'heightRatio'>,
  bounds: WorldBounds
): number {
  const stage = getAquascapeStage(bounds);
  const baseHeight = stage.depth * plant.heightRatio;
  if (!stage.portraitFrame) {
    return baseHeight;
  }
  const isTallStem =
    plant.kind === 'vallisneria' ||
    plant.kind === 'rotala' ||
    plant.kind === 'redRotala';
  const boost = isTallStem ? 1.32 : 1.1;
  const maxWaterSpan = Math.max(120, (bounds.substrateBaseY - bounds.waterSurfaceY) * 0.88);
  return Math.min(baseHeight * boost, maxWaterSpan);
}

/**
 * 23종 아쿠아스케이프 드로잉 함수가 찌그러짐 없는 정준 1280×800(+확장 파노라마 윙) 좌표계에서
 * 그려지도록 가상 정준 WorldBounds를 생성한다.
 */
export function createCanonicalScapeBounds(
  stage: AquascapeStage,
  worldBounds?: WorldBounds
): WorldBounds {
  const safeScale = Math.max(0.001, stage.scale);
  const rawMinX = worldBounds ? -stage.offsetX / safeScale : 0;
  const rawMaxX = worldBounds
    ? (worldBounds.width - stage.offsetX) / safeScale
    : AQUASCAPE_REF_WIDTH;
  const canonicalMinX = rawMinX < -2 ? Math.floor(rawMinX) - 24 : 0;
  const canonicalMaxX =
    rawMaxX > AQUASCAPE_REF_WIDTH + 2
      ? Math.ceil(rawMaxX) + 24
      : AQUASCAPE_REF_WIDTH;

  return {
    width: AQUASCAPE_REF_WIDTH,
    height: AQUASCAPE_REF_HEIGHT,
    waterSurfaceY: AQUASCAPE_REF_SURFACE_Y,
    substrateBaseY: AQUASCAPE_REF_SUBSTRATE_Y,
    dpr: 1,
    zoomScale: 1,
    viewportWidth: AQUASCAPE_REF_WIDTH,
    viewportHeight: AQUASCAPE_REF_HEIGHT,
    canonicalTopY: stage.canonicalTopY,
    canonicalMinX,
    canonicalMaxX,
    portraitFrame: stage.portraitFrame,
  };
}

const SUBSTRATE_EDGE_LEFT =
  Math.sin(0.4) * 0.65 + Math.sin(-0.8) * 0.25 - 0.45;
const SUBSTRATE_EDGE_RIGHT =
  Math.sin(Math.PI * 2.1 + 0.4) * 0.65 +
  Math.sin(Math.PI * 5.2 - 0.8) * 0.25 -
  0.45;

/**
 * 정규화 정준 X 좌표 기반으로 부드러운 모래/자갈 바닥 높이(Y)를 반환한다.
 * 100% 기준 구간([0..1280])은 기존과 동일하며, 줌 아웃 시 좌우 영역도 대칭 복사 없이
 * 각각 고유한 비대칭 지형 곡선으로 이음매 없이 이어진다.
 */
export function getSubstrateY(x: number, bounds: WorldBounds): number {
  const stage = getAquascapeStage(bounds);
  const rawCx = (x - stage.offsetX) / Math.max(0.001, stage.scale);
  const refAmplitude = AQUASCAPE_REF_HEIGHT * 0.022;

  let offsetRef: number;
  if (rawCx < 0) {
    const d = -rawCx / AQUASCAPE_REF_WIDTH;
    offsetRef =
      (SUBSTRATE_EDGE_LEFT +
        Math.sin(d * 3.7) * 0.42 +
        (1 - Math.cos(d * 2.1)) * 0.18 +
        Math.sin(d * 7.3) * 0.14) *
      refAmplitude;
  } else if (rawCx > AQUASCAPE_REF_WIDTH) {
    const d = (rawCx - AQUASCAPE_REF_WIDTH) / AQUASCAPE_REF_WIDTH;
    offsetRef =
      (SUBSTRATE_EDGE_RIGHT +
        Math.sin(d * 4.3) * 0.38 -
        (1 - Math.cos(d * 2.6)) * 0.16 +
        Math.sin(d * 6.5) * 0.14) *
      refAmplitude;
  } else {
    const u = rawCx / AQUASCAPE_REF_WIDTH;
    const wave1 = Math.sin(u * Math.PI * 2.1 + 0.4) * refAmplitude * 0.65;
    const wave2 = Math.sin(u * Math.PI * 5.2 - 0.8) * refAmplitude * 0.25;
    const sideRise = Math.pow((u - 0.5) * 2, 2) * refAmplitude * 0.45;
    offsetRef = wave1 + wave2 - sideRise;
  }

  const y = bounds.substrateBaseY + offsetRef * stage.scale;
  return clamp(y, bounds.waterSurfaceY + 60, bounds.height - 10);
}

/**
 * 화면 리사이즈·줌 변경 시 X 좌표를 이전 월드에서 새 월드로 비례 이동시킨다.
 */
export function remapCoordinateX(
  x: number,
  prevBounds: WorldBounds,
  nextBounds: WorldBounds,
  margin: number
): number {
  const minX = margin;
  const maxX = Math.max(minX + 4, nextBounds.width - margin);
  const prevMin = margin;
  const prevMax = Math.max(prevMin + 4, prevBounds.width - margin);
  const prevSpan = prevMax - prevMin;
  const ratio = prevSpan > 1 ? clamp((x - prevMin) / prevSpan, 0, 1) : 0.5;
  return clamp(minX + ratio * (maxX - minX), minX, maxX);
}

/**
 * 화면 리사이즈·줌 변경 시 수중 Y 좌표를 이전 수면~바닥 비율 그대로 새 경계에 매핑한다.
 */
export function remapWaterCoordinateY(
  y: number,
  newX: number,
  prevBounds: WorldBounds,
  nextBounds: WorldBounds,
  topMargin: number,
  bottomMargin: number
): number {
  const prevTop = prevBounds.waterSurfaceY + topMargin;
  const prevBot = Math.max(prevTop + 12, prevBounds.substrateBaseY - bottomMargin);
  const ratio = clamp((y - prevTop) / Math.max(1, prevBot - prevTop), 0, 1);

  const nextTop = nextBounds.waterSurfaceY + topMargin;
  const nextBottomLimit = Math.max(
    nextTop + 12,
    getSubstrateY(newX, nextBounds) - bottomMargin
  );
  const nextSubSpan = Math.max(nextTop + 12, nextBounds.substrateBaseY - bottomMargin);
  const mapped = nextTop + ratio * (nextSubSpan - nextTop);
  return clamp(mapped, nextTop, nextBottomLimit);
}

/**
 * 선택한 어항 디자인(AquascapeTheme)에 맞는 유목·바위·앵커 장식 배치를 생성한다.
 */
export function createDecorForTheme(
  theme: AquascapeTheme,
  bounds: WorldBounds
): DecorPiece[] {
  let pieces: DecorPiece[];

  if (theme === 'wood') {
    pieces = [
      { id: 1, kind: 'driftwood', u: 0.38, x: 0, y: 0, width: 0, height: 0, rotation: -0.16, variant: 0, style: 'wood', hiddenVisual: true },
      { id: 2, kind: 'driftwood', u: 0.62, x: 0, y: 0, width: 0, height: 0, rotation: 0.14, variant: 1, style: 'wood', hiddenVisual: true },
      { id: 3, kind: 'stone', u: 0.22, x: 0, y: 0, width: 0, height: 0, rotation: -0.06, variant: 0, style: 'wood', hiddenVisual: false },
      { id: 4, kind: 'stone', u: 0.48, x: 0, y: 0, width: 0, height: 0, rotation: 0.05, variant: 1, style: 'wood', hiddenVisual: false },
      { id: 5, kind: 'stone', u: 0.80, x: 0, y: 0, width: 0, height: 0, rotation: 0.08, variant: 2, style: 'wood', hiddenVisual: false },
    ];
  } else if (theme === 'rock') {
    pieces = [
      { id: 1, kind: 'driftwood', u: 0.20, x: 0, y: 0, width: 0, height: 0, rotation: -0.12, variant: 0, style: 'rock', hiddenVisual: true },
      { id: 2, kind: 'stone', u: 0.14, x: 0, y: 0, width: 0, height: 0, rotation: -0.09, variant: 0, style: 'rock', hiddenVisual: false },
      { id: 3, kind: 'stone', u: 0.28, x: 0, y: 0, width: 0, height: 0, rotation: 0.07, variant: 1, style: 'rock', hiddenVisual: false },
      { id: 4, kind: 'stone', u: 0.56, x: 0, y: 0, width: 0, height: 0, rotation: -0.05, variant: 2, style: 'rock', hiddenVisual: false },
      { id: 5, kind: 'stone', u: 0.76, x: 0, y: 0, width: 0, height: 0, rotation: 0.08, variant: 3, style: 'rock', hiddenVisual: false },
      { id: 6, kind: 'stone', u: 0.90, x: 0, y: 0, width: 0, height: 0, rotation: 0.04, variant: 0, style: 'rock', hiddenVisual: false },
    ];
  } else if (theme === 'planted') {
    pieces = [
      { id: 1, kind: 'driftwood', u: 0.36, x: 0, y: 0, width: 0, height: 0, rotation: -0.14, variant: 0, style: 'planted', hiddenVisual: true },
      { id: 2, kind: 'driftwood', u: 0.74, x: 0, y: 0, width: 0, height: 0, rotation: 0.16, variant: 1, style: 'planted', hiddenVisual: true },
      { id: 3, kind: 'stone', u: 0.16, x: 0, y: 0, width: 0, height: 0, rotation: -0.07, variant: 0, style: 'planted', hiddenVisual: false },
      { id: 4, kind: 'stone', u: 0.50, x: 0, y: 0, width: 0, height: 0, rotation: 0.04, variant: 2, style: 'planted', hiddenVisual: false },
      { id: 5, kind: 'stone', u: 0.86, x: 0, y: 0, width: 0, height: 0, rotation: 0.09, variant: 3, style: 'planted', hiddenVisual: false },
    ];
  } else if (theme === 'coral') {
    pieces = [
      { id: 1, kind: 'stone', u: 0.22, x: 0, y: 0, width: 0, height: 0, rotation: -0.05, variant: 0, style: 'coral', hiddenVisual: false },
      { id: 2, kind: 'stone', u: 0.56, x: 0, y: 0, width: 0, height: 0, rotation: 0.04, variant: 2, style: 'coral', hiddenVisual: false },
      { id: 3, kind: 'stone', u: 0.84, x: 0, y: 0, width: 0, height: 0, rotation: 0.08, variant: 3, style: 'coral', hiddenVisual: false },
    ];
  } else if (theme === 'dutch') {
    pieces = [
      { id: 1, kind: 'stone', u: 0.14, x: 0, y: 0, width: 0, height: 0, rotation: -0.04, variant: 0, style: 'dutch', hiddenVisual: true },
      { id: 2, kind: 'stone', u: 0.52, x: 0, y: 0, width: 0, height: 0, rotation: 0.04, variant: 1, style: 'dutch', hiddenVisual: true },
      { id: 3, kind: 'stone', u: 0.78, x: 0, y: 0, width: 0, height: 0, rotation: 0.06, variant: 2, style: 'dutch', hiddenVisual: true },
    ];
  } else if (theme === 'moonStone') {
    pieces = [
      { id: 1, kind: 'driftwood', u: 0.44, x: 0, y: 0, width: 0, height: 0, rotation: -0.1, variant: 0, style: 'moonStone', hiddenVisual: true },
      { id: 2, kind: 'stone', u: 0.5, x: 0, y: 0, width: 0, height: 0, rotation: 0, variant: 2, style: 'moonStone', hiddenVisual: true },
      { id: 3, kind: 'stone', u: 0.34, x: 0, y: 0, width: 0, height: 0, rotation: -0.05, variant: 1, style: 'moonStone', hiddenVisual: true },
    ];
  } else if (theme === 'forest') {
    pieces = [
      { id: 1, kind: 'driftwood', u: 0.28, x: 0, y: 0, width: 0, height: 0, rotation: 0, variant: 0, style: 'forest', hiddenVisual: true },
      { id: 2, kind: 'driftwood', u: 0.74, x: 0, y: 0, width: 0, height: 0, rotation: 0, variant: 1, style: 'forest', hiddenVisual: true },
      { id: 3, kind: 'stone', u: 0.35, x: 0, y: 0, width: 0, height: 0, rotation: -0.06, variant: 2, style: 'forest', hiddenVisual: true },
      { id: 4, kind: 'stone', u: 0.58, x: 0, y: 0, width: 0, height: 0, rotation: 0.14, variant: 3, style: 'forest', hiddenVisual: true },
    ];
  } else if (theme === 'meadow') {
    pieces = [
      { id: 1, kind: 'driftwood', u: 0.61, x: 0, y: 0, width: 0, height: 0, rotation: 0, variant: 1, style: 'meadow', hiddenVisual: true },
      { id: 2, kind: 'stone', u: 0.25, x: 0, y: 0, width: 0, height: 0, rotation: 0, variant: 1, style: 'meadow', hiddenVisual: true },
      { id: 3, kind: 'stone', u: 0.78, x: 0, y: 0, width: 0, height: 0, rotation: 0, variant: 1, style: 'meadow', hiddenVisual: true },
    ];
  } else if (theme === 'neonCoral') {
    pieces = [
      { id: 1, kind: 'stone', u: 0.24, x: 0, y: 0, width: 0, height: 0, rotation: -0.05, variant: 0, style: 'neonCoral', hiddenVisual: true },
      { id: 2, kind: 'stone', u: 0.52, x: 0, y: 0, width: 0, height: 0, rotation: 0.04, variant: 2, style: 'neonCoral', hiddenVisual: true },
      { id: 3, kind: 'stone', u: 0.74, x: 0, y: 0, width: 0, height: 0, rotation: 0.06, variant: 3, style: 'neonCoral', hiddenVisual: true },
    ];
  } else if (theme === 'deepReef') {
    pieces = [
      { id: 1, kind: 'stone', u: 0.28, x: 0, y: 0, width: 0, height: 0, rotation: -0.05, variant: 0, style: 'deepReef', hiddenVisual: true },
      { id: 2, kind: 'stone', u: 0.52, x: 0, y: 0, width: 0, height: 0, rotation: 0.04, variant: 2, style: 'deepReef', hiddenVisual: true },
      { id: 3, kind: 'stone', u: 0.78, x: 0, y: 0, width: 0, height: 0, rotation: 0.08, variant: 3, style: 'deepReef', hiddenVisual: true },
    ];
  } else if (theme === 'neonRock') {
    pieces = [
      { id: 1, kind: 'stone', u: 0.34, x: 0, y: 0, width: 0, height: 0, rotation: -0.04, variant: 0, style: 'neonRock', hiddenVisual: true },
      { id: 2, kind: 'stone', u: 0.56, x: 0, y: 0, width: 0, height: 0, rotation: 0.04, variant: 2, style: 'neonRock', hiddenVisual: true },
      { id: 3, kind: 'stone', u: 0.87, x: 0, y: 0, width: 0, height: 0, rotation: 0.06, variant: 1, style: 'neonRock', hiddenVisual: true },
    ];
  } else if (theme === 'iwagumi') {
    pieces = [
      { id: 1, kind: 'stone', u: 0.22, x: 0, y: 0, width: 0, height: 0, rotation: 0.14, variant: 0, style: 'iwagumi', hiddenVisual: true },
      { id: 2, kind: 'stone', u: 0.72, x: 0, y: 0, width: 0, height: 0, rotation: 0.2, variant: 2, style: 'iwagumi', hiddenVisual: true },
      { id: 3, kind: 'stone', u: 0.44, x: 0, y: 0, width: 0, height: 0, rotation: -0.1, variant: 1, style: 'iwagumi', hiddenVisual: true },
    ];
  } else if (theme === 'reedStream') {
    pieces = [
      { id: 1, kind: 'stone', u: 0.36, x: 0, y: 0, width: 0, height: 0, rotation: -0.06, variant: 2, style: 'reedStream', hiddenVisual: true },
      { id: 2, kind: 'stone', u: 0.74, x: 0, y: 0, width: 0, height: 0, rotation: 0.08, variant: 1, style: 'reedStream', hiddenVisual: true },
    ];
  } else if (theme === 'paludarium') {
    pieces = [
      { id: 1, kind: 'driftwood', u: 0.3, x: 0, y: 0, width: 0, height: 0, rotation: -0.16, variant: 0, style: 'paludarium', hiddenVisual: true },
      { id: 2, kind: 'driftwood', u: 0.68, x: 0, y: 0, width: 0, height: 0, rotation: 0.16, variant: 1, style: 'paludarium', hiddenVisual: true },
      { id: 3, kind: 'stone', u: 0.14, x: 0, y: 0, width: 0, height: 0, rotation: -0.04, variant: 0, style: 'paludarium', hiddenVisual: true },
      { id: 4, kind: 'stone', u: 0.66, x: 0, y: 0, width: 0, height: 0, rotation: 0.06, variant: 2, style: 'paludarium', hiddenVisual: true },
    ];
  } else if (
    theme === 'springBlossom' ||
    theme === 'springButterfly' ||
    theme === 'summerBeach' ||
    theme === 'summerResort' ||
    theme === 'autumnMaple' ||
    theme === 'autumnHalloween' ||
    theme === 'winterTree' ||
    theme === 'winterVillage'
  ) {
    pieces = [
      { id: 1, kind: 'stone', u: 0.22, x: 0, y: 0, width: 0, height: 0, rotation: -0.05, variant: 0, style: theme, hiddenVisual: true },
      { id: 2, kind: 'stone', u: 0.5, x: 0, y: 0, width: 0, height: 0, rotation: 0.03, variant: 2, style: theme, hiddenVisual: true },
      { id: 3, kind: 'stone', u: 0.78, x: 0, y: 0, width: 0, height: 0, rotation: 0.06, variant: 1, style: theme, hiddenVisual: true },
    ];
  } else {
    pieces = [
      { id: 1, kind: 'driftwood', u: 0.24, x: 0, y: 0, width: 0, height: 0, rotation: -0.14, variant: 0, style: 'classic', hiddenVisual: false },
      { id: 2, kind: 'driftwood', u: 0.74, x: 0, y: 0, width: 0, height: 0, rotation: 0.18, variant: 1, style: 'classic', hiddenVisual: false },
      { id: 3, kind: 'stone', u: 0.17, x: 0, y: 0, width: 0, height: 0, rotation: -0.08, variant: 0, style: 'classic', hiddenVisual: false },
      { id: 4, kind: 'stone', u: 0.34, x: 0, y: 0, width: 0, height: 0, rotation: 0.06, variant: 1, style: 'classic', hiddenVisual: false },
      { id: 5, kind: 'stone', u: 0.65, x: 0, y: 0, width: 0, height: 0, rotation: -0.05, variant: 2, style: 'classic', hiddenVisual: false },
      { id: 6, kind: 'stone', u: 0.83, x: 0, y: 0, width: 0, height: 0, rotation: 0.1, variant: 3, style: 'classic', hiddenVisual: false },
    ];
  }

  updateDecorLayout(pieces, bounds);
  return pieces;
}

/**
 * 유목 2점과 강돌 4점의 기본(일반 어항) 초기 배치를 생성한다.
 */
export function createInitialDecor(bounds: WorldBounds): DecorPiece[] {
  return createDecorForTheme('classic', bounds);
}

/**
 * 화면 리사이즈·줌 변경 시 기존 장식 객체의 좌표와 크기를 조경 스테이지와 동일 배율로 재계산한다.
 */
export function updateDecorLayout(pieces: DecorPiece[], bounds: WorldBounds): void {
  const stage = getAquascapeStage(bounds);
  const scale = stage.scale;

  for (const piece of pieces) {
    piece.x = stage.offsetX + piece.u * stage.width;
    const groundY = getSubstrateY(piece.x, bounds);

    if (piece.kind === 'driftwood') {
      if (piece.variant === 0) {
        piece.width = 210 * scale;
        piece.height = 128 * scale;
      } else {
        piece.width = 175 * scale;
        piece.height = 104 * scale;
      }
      piece.y = groundY + 8 * scale;
    } else {
      const sizeTable =
        piece.style === 'rock'
          ? [
              [86, 46],
              [64, 34],
              [94, 50],
              [68, 38],
            ]
          : piece.style === 'coral' || piece.style === 'planted' || piece.style === 'wood'
            ? [
                [68, 34],
                [50, 26],
                [78, 38],
                [56, 28],
              ]
            : [
                [72, 36],
                [52, 27],
                [82, 40],
                [58, 30],
              ];
      const [baseW, baseH] = sizeTable[piece.variant % sizeTable.length];
      piece.width = baseW * scale;
      piece.height = baseH * scale;
      piece.y = groundY + 6 * scale;
    }
  }
}
