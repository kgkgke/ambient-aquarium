import { clamp } from './math';
import type { AquascapeTheme, DecorPiece, WorldBounds } from '../types/aquarium';

/**
 * 화면 크기에 따라 수조의 수면선, 바닥 기준선 및 장식 배치를 계산한다.
 * 상단 약 9%는 공기층으로 비워 두고 그 아래를 수면선으로 사용한다.
 */
export function computeWorldBounds(width: number, height: number, dpr: number): WorldBounds {
  const safeW = Math.max(120, width);
  const safeH = Math.max(120, height);
  const waterSurfaceY = Math.round(clamp(safeH * 0.09, 16, safeH * 0.14));
  const substrateBaseY = Math.round(safeH * 0.875);

  return {
    width: safeW,
    height: safeH,
    waterSurfaceY,
    substrateBaseY,
    dpr: clamp(dpr, 0.25, 12),
  };
}

/**
 * 정규화 X 좌표 기반으로 부드러운 모래/자갈 바닥 높이(Y)를 반환한다.
 * 화면 크기나 가로/세로 비율이 바뀌어도 지형 형태가 일관되게 유지된다.
 */
export function getSubstrateY(x: number, bounds: WorldBounds): number {
  const u = clamp(x / Math.max(1, bounds.width), 0, 1);
  const amplitude = clamp(bounds.height * 0.022, 8, 26);

  const wave1 = Math.sin(u * Math.PI * 2.1 + 0.4) * amplitude * 0.65;
  const wave2 = Math.sin(u * Math.PI * 5.2 - 0.8) * amplitude * 0.25;
  const sideRise = Math.pow((u - 0.5) * 2, 2) * amplitude * 0.45;

  const y = bounds.substrateBaseY + wave1 + wave2 - sideRise;
  return clamp(y, bounds.waterSurfaceY + 80, bounds.height - 14);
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
 * 화면 리사이즈 시 기존 장식 객체의 좌표와 크기를 새 경계에 맞게 재계산한다.
 */
export function updateDecorLayout(pieces: DecorPiece[], bounds: WorldBounds): void {
  const minDim = Math.min(bounds.width, bounds.height);
  const scale = clamp(minDim / 780, 0.55, 1.35);

  for (const piece of pieces) {
    piece.x = piece.u * bounds.width;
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
