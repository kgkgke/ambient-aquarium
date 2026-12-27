import { clamp } from './math';
import { getRootedPlantMaxHeight } from './layoutSystem';
import type {
  FishEntity,
  FishSpecies,
  RootedPlant,
  WorldBounds,
} from '../types/aquarium';

/**
 * 종별 고유 행동 정의 모음. 수치 조정은 이 파일에서만 하면 된다.
 * 상태 전이와 이동 적용은 FishSystem이 담당한다.
 */

/** 수면에서 공기를 마시는 종: 호흡 간격(초)과 수면 파문 세기 */
export const AIR_BREATHERS: Partial<
  Record<FishSpecies, { minSec: number; rangeSec: number; impulse: number }>
> = {
  miniTurtle: { minSec: 24, rangeSec: 18, impulse: 6.5 },
  betta: { minSec: 35, rangeSec: 35, impulse: 3 },
  pearlGourami: { minSec: 30, rangeSec: 35, impulse: 3 },
  vacationDolphin: { minSec: 28, rangeSec: 24, impulse: 8 },
  snorkelWhale: { minSec: 26, rangeSec: 24, impulse: 7 },
};

/** 보금자리 주변에 머무는 종: 벗어나면 되돌아오기 시작하는 반경(px) */
export const HOME_RADIUS: Partial<Record<FishSpecies, number>> = {
  clownfish: 105,
  ramirezi: 190,
  mandarinFish: 165,
};

/** 같은 종이 가까이 오면 잠깐 쫓아내는 영역성 종: 감지 거리(px) */
export const TERRITORY_RADIUS: Partial<Record<FishSpecies, number>> = {
  ramirezi: 80,
  blueTang: 95,
  yellowTang: 95,
};

/** 멈춰 떠 있다가 재빨리 이동하기를 반복하는 종 (초) */
export const HOVER_DART: Partial<
  Record<FishSpecies, { hoverSec: number; dartSec: number; dartSpeed: number }>
> = {
  honeyBee: { hoverSec: 2.0, dartSec: 1.8, dartSpeed: 1.55 },
  springLadybug: { hoverSec: 2.6, dartSec: 3.0, dartSpeed: 1.25 },
  mandarinFish: { hoverSec: 2.2, dartSec: 2.8, dartSpeed: 1.25 },
};

/** 위아래 흔들림(px/s, rad/s)과 속도 완급(0~1, rad/s) */
export const GAITS: Partial<
  Record<
    FishSpecies,
    { bob: number; bobFreq: number; surge: number; surgeFreq: number }
  >
> = {
  seahorse: { bob: 7.5, bobFreq: 1.55, surge: 0, surgeFreq: 0 },
  zebraDanio: { bob: 0, bobFreq: 0, surge: 0.22, surgeFreq: 2.6 },
  honeyBee: { bob: 9, bobFreq: 5.2, surge: 0, surgeFreq: 0 },
  springButterfly: { bob: 24, bobFreq: 3.6, surge: 0.25, surgeFreq: 1.8 },
  halloweenBat: { bob: 26, bobFreq: 2.8, surge: 0.35, surgeFreq: 1.4 },
  halloweenGhost: { bob: 10, bobFreq: 1.0, surge: 0.5, surgeFreq: 0.6 },
  pumpkinLantern: { bob: 9, bobFreq: 1.3, surge: 0, surgeFreq: 0 },
  summerDuck: { bob: 5, bobFreq: 1.9, surge: 0.2, surgeFreq: 0.7 },
  tulipFairy: { bob: 9, bobFreq: 1.6, surge: 0, surgeFreq: 0 },
  autumnSquirrel: { bob: 16, bobFreq: 3.2, surge: 0.35, surgeFreq: 3.2 },
  gingerbreadMan: { bob: 11, bobFreq: 3.0, surge: 0.2, surgeFreq: 3.0 },
  christmasPenguin: { bob: 0, bobFreq: 0, surge: 0.6, surgeFreq: 1.3 },
};

/** 수면에 떠서 지내는 종 */
export function isSurfaceFloater(species: FishSpecies): boolean {
  return species === 'summerDuck';
}

export function initialBreathTimer(
  species: FishSpecies,
  rng: () => number
): number {
  const spec = AIR_BREATHERS[species];
  // 첫 호흡이 동시에 몰리지 않도록 절반~전체 간격에서 시작한다.
  return spec ? spec.minSec * 0.5 + rng() * (spec.minSec * 0.5 + spec.rangeSec) : 9999;
}

function isInView(plant: RootedPlant, bounds: WorldBounds): boolean {
  return plant.x >= 40 && plant.x <= bounds.width - 40;
}

/** 가장 가까운 보금자리 수초. 크라운피시는 말미잘을 우선한다. */
export function findHomePlant(
  fish: FishEntity,
  plants: RootedPlant[],
  bounds: WorldBounds
): RootedPlant | null {
  const inView = plants.filter(
    (p) => isInView(p, bounds) && p.kind !== 'hairgrass'
  );
  const anemones =
    fish.species === 'clownfish'
      ? inView.filter((p) => p.kind === 'anemone')
      : [];
  const pool = anemones.length > 0 ? anemones : inView;
  let best: RootedPlant | null = null;
  for (const p of pool) {
    if (!best || Math.abs(p.x - fish.x) < Math.abs(best.x - fish.x)) best = p;
  }
  return best;
}

/** 보금자리 중심 좌표 (수초 상단부) */
export function getHomePoint(
  plant: RootedPlant,
  bounds: WorldBounds
): { x: number; y: number } {
  return {
    x: plant.x,
    y: plant.baseY - getRootedPlantMaxHeight(plant, bounds) * 0.85,
  };
}

/** 해마가 꼬리로 붙잡을 지점. 줄기 흔들림을 따라간다. */
export function getPerchPoint(
  plant: RootedPlant,
  ratio: number,
  bounds: WorldBounds
): { x: number; y: number } {
  const h = getRootedPlantMaxHeight(plant, bounds) * ratio;
  const sway = Math.sin(plant.blades[0]?.angles[0] ?? 0) * h * 0.7;
  return {
    x: clamp(plant.x + sway, 24, Math.max(30, bounds.width - 24)),
    y: plant.baseY - h,
  };
}

/** 선호 수심 안에 닿고 다른 해마가 쓰지 않는 가까운 수초를 고른다. */
export function findPerchPlant(
  fish: FishEntity,
  plants: RootedPlant[],
  bounds: WorldBounds,
  minY: number,
  maxY: number,
  occupied: Set<number>,
  rng: () => number
): { plant: RootedPlant; ratio: number } | null {
  const options: { plant: RootedPlant; ratio: number; d: number }[] = [];
  for (const plant of plants) {
    if (
      !isInView(plant, bounds) ||
      plant.kind === 'anemone' ||
      plant.kind === 'hairgrass' ||
      occupied.has(plant.id)
    ) {
      continue;
    }
    const ratio = 0.45 + rng() * 0.35;
    const p = getPerchPoint(plant, ratio, bounds);
    if (p.y < minY || p.y > maxY) continue;
    options.push({ plant, ratio, d: Math.hypot(p.x - fish.x, p.y - fish.y) });
  }
  options.sort((a, b) => a.d - b.d);
  // 매번 같은 자리만 쓰지 않도록 가까운 세 곳 중 하나를 고른다.
  return options[Math.floor(rng() * Math.min(3, options.length))] ?? null;
}
