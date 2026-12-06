import { clamp } from './math';
import type { DecorPiece, WorldBounds } from '../types/aquarium';

/**
 * 화면 크기에 따라 수조의 수면선, 바닥 기준선 및 장식 배치를 계산한다.
 * 상단 약 9%는 공기층으로 비워 두고 그 아래를 수면선으로 사용한다.
 */
export function computeWorldBounds(width: number, height: number, dpr: number): WorldBounds {
  const safeW = Math.max(240, width);
  const safeH = Math.max(240, height);
  const waterSurfaceY = Math.round(clamp(safeH * 0.09, 28, safeH * 0.14));
  const substrateBaseY = Math.round(safeH * 0.875);

  return {
    width: safeW,
    height: safeH,
    waterSurfaceY,
    substrateBaseY,
    dpr: clamp(dpr, 1, 3),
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
 * 유목 2점과 강돌 4점의 초기 배치를 생성한다.
 */
export function createInitialDecor(bounds: WorldBounds): DecorPiece[] {
  const pieces: DecorPiece[] = [
    {
      id: 1,
      kind: 'driftwood',
      u: 0.24,
      x: 0,
      y: 0,
      width: 0,
      height: 0,
      rotation: -0.14,
      variant: 0,
    },
    {
      id: 2,
      kind: 'driftwood',
      u: 0.74,
      x: 0,
      y: 0,
      width: 0,
      height: 0,
      rotation: 0.18,
      variant: 1,
    },
    {
      id: 3,
      kind: 'stone',
      u: 0.17,
      x: 0,
      y: 0,
      width: 0,
      height: 0,
      rotation: -0.08,
      variant: 0,
    },
    {
      id: 4,
      kind: 'stone',
      u: 0.34,
      x: 0,
      y: 0,
      width: 0,
      height: 0,
      rotation: 0.06,
      variant: 1,
    },
    {
      id: 5,
      kind: 'stone',
      u: 0.65,
      x: 0,
      y: 0,
      width: 0,
      height: 0,
      rotation: -0.05,
      variant: 2,
    },
    {
      id: 6,
      kind: 'stone',
      u: 0.83,
      x: 0,
      y: 0,
      width: 0,
      height: 0,
      rotation: 0.1,
      variant: 3,
    },
  ];

  updateDecorLayout(pieces, bounds);
  return pieces;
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
      const sizeTable = [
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
