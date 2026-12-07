import { clamp, createSeededRng, distance, lerp } from './math';
import {
  getAquascapeStage,
  getSubstrateY,
  remapCoordinateX,
  remapWaterCoordinateY,
} from './layoutSystem';
import type { FoodSystem } from './foodSystem';
import type {
  CleanerCounts,
  CleanerEntity,
  CleanerKind,
  DecorPiece,
  FishDensity,
  RootedPlant,
  WorldBounds,
} from '../types/aquarium';

export const DEFAULT_CLEANER_COUNTS: CleanerCounts = {
  pleco: 3,
  corydoras: 3,
  shrimp: 6,
  snail: 3,
};

export const CLEANER_MAX_COUNTS: CleanerCounts = {
  pleco: 9,
  corydoras: 9,
  shrimp: 18,
  snail: 9,
};

export const DENSITY_CLEANER_PRESETS: Record<FishDensity, CleanerCounts> = {
  low: { pleco: 2, corydoras: 2, shrimp: 3, snail: 2 },
  normal: { ...DEFAULT_CLEANER_COUNTS },
  high: { pleco: 5, corydoras: 5, shrimp: 12, snail: 5 },
};

const MEAL_WINDOW_SEC = 120;
const MAX_MEALS_PER_WINDOW = 3;

/**
 * 구역이 분리된 청소 생물(코리도라스, 안시 플레코, 달팽이, 새우 3색)의 생성·개체수 조절·움직임 및 포만감을 관리한다.
 */
export class CleanerSystem {
  public readonly cleaners: CleanerEntity[] = [];
  public creatureScale = 1.0;

  private nextId = 1;
  private readonly rng = createSeededRng(55109);

  public init(
    bounds: WorldBounds,
    plants: RootedPlant[],
    decor: DecorPiece[],
    counts: CleanerCounts = DEFAULT_CLEANER_COUNTS
  ): void {
    this.cleaners.length = 0;
    this.applyCounts(counts, bounds, plants, decor);
  }

  public setCreatureScale(
    scale: number,
    bounds: WorldBounds,
    decor: DecorPiece[] = [],
    plants: RootedPlant[] = []
  ): void {
    const clamped = clamp(scale, 0.4, 2.5);
    this.creatureScale = clamped;
    for (const c of this.cleaners) {
      c.size = c.baseSize * clamped;
    }
    this.clampToBounds(bounds, decor, plants);
  }

  private pruneExpiredMeals(mealTimes: number[], time: number): void {
    while (mealTimes.length > 0 && time - mealTimes[0] >= MEAL_WINDOW_SEC) {
      mealTimes.shift();
    }
  }

  private canEatNow(mealTimes: number[], time: number): boolean {
    this.pruneExpiredMeals(mealTimes, time);
    return mealTimes.length < MAX_MEALS_PER_WINDOW;
  }

  private recordMeal(mealTimes: number[], time: number): void {
    this.pruneExpiredMeals(mealTimes, time);
    mealTimes.push(time);
  }

  public applyCounts(
    counts: CleanerCounts,
    bounds: WorldBounds,
    plants: RootedPlant[],
    decor: DecorPiece[]
  ): void {
    const kinds: CleanerKind[] = ['corydoras', 'pleco', 'snail', 'shrimp'];

    for (const kind of kinds) {
      const target = clamp(
        Math.round(counts[kind] ?? 0),
        0,
        CLEANER_MAX_COUNTS[kind]
      );
      const existing = this.cleaners.filter((c) => c.kind === kind);

      if (existing.length < target) {
        const needed = target - existing.length;
        for (let i = 0; i < needed; i++) {
          const seqIndex = existing.length + i;
          if (kind === 'corydoras') {
            this.cleaners.push(this.createCorydoras(seqIndex, bounds));
          } else if (kind === 'pleco') {
            this.cleaners.push(this.createPleco(seqIndex, bounds, decor));
          } else if (kind === 'snail') {
            this.cleaners.push(this.createSnail(seqIndex, bounds, decor));
          } else {
            this.cleaners.push(this.createShrimp(bounds, plants));
          }
        }
      } else if (existing.length > target) {
        let toRemove = existing.length - target;
        for (let idx = this.cleaners.length - 1; idx >= 0 && toRemove > 0; idx--) {
          if (this.cleaners[idx].kind === kind) {
            this.cleaners.splice(idx, 1);
            toRemove--;
          }
        }
      }
    }
  }

  private createCorydoras(index: number, bounds: WorldBounds): CleanerEntity {
    const x = clamp(
      (0.16 + ((index * 0.24) % 0.72) + (this.rng() - 0.5) * 0.08) * bounds.width,
      28,
      Math.max(36, bounds.width - 28)
    );
    const y = getSubstrateY(x, bounds) - 9;
    const baseSize = 27 + this.rng() * 4;
    return {
      id: this.nextId++,
      kind: 'corydoras',
      x,
      y,
      vx: (this.rng() < 0.5 ? -1 : 1) * (18 + this.rng() * 8),
      vy: 0,
      heading: 0,
      facing: this.rng() < 0.5 ? 1 : -1,
      size: baseSize * this.creatureScale,
      baseSize,
      variant: index % 2,
      zone: 'bottom',
      stateTimer: 2 + this.rng() * 3,
      resting: false,
      hopVy: 0,
      isHopping: false,
      anchorIndex: 0,
      anchorRatio: 0,
      phase: this.rng() * Math.PI * 2,
      mealTimes: [],
      waferNibbleAccum: 0,
    };
  }

  private createPleco(
    index: number,
    bounds: WorldBounds,
    decor: DecorPiece[]
  ): CleanerEntity {
    const allWood = decor.filter((d) => d.kind === 'driftwood');
    const inWood = allWood.filter((d) => d.x >= 24 && d.x <= bounds.width - 24);
    const driftwood = inWood.length > 0 ? inWood : allWood;
    const onGlass = index % 2 === 0 || driftwood.length === 0;
    const anchorIndex = driftwood.length > 0 ? Math.floor(index / 2) % driftwood.length : 0;
    const anchorRatio = 0.24 + ((index * 0.23) % 0.54);
    const waterDepth = Math.max(120, bounds.substrateBaseY - bounds.waterSurfaceY);

    let x = onGlass ? (index % 4 === 0 ? 24 : bounds.width - 24) : 0.25 * bounds.width;
    let y = bounds.waterSurfaceY + waterDepth * (0.34 + ((index * 0.19) % 0.48));
    let heading = -Math.PI * 0.5;

    if (!onGlass && driftwood[anchorIndex]) {
      const wood = driftwood[anchorIndex];
      const realIdx = Math.max(0, allWood.indexOf(wood));
      x = wood.x + (anchorRatio - 0.5) * wood.width * 0.55;
      y = wood.y - wood.height * (0.28 + Math.sin(anchorRatio * Math.PI) * 0.25);
      heading = wood.rotation - Math.PI * 0.15;
      const baseSize = 40 + this.rng() * 6;
      return {
        id: this.nextId++,
        kind: 'pleco',
        x: clamp(x, 22, Math.max(30, bounds.width - 22)),
        y: clamp(y, bounds.waterSurfaceY + 34, getSubstrateY(x, bounds) - 18),
        vx: 0,
        vy: -8,
        heading,
        facing: 1,
        size: baseSize * this.creatureScale,
        baseSize,
        variant: index % 3,
        zone: 'decor',
        stateTimer: 2.5 + this.rng() * 3.5,
        resting: index % 2 === 1,
        hopVy: 0,
        isHopping: false,
        anchorIndex: realIdx,
        anchorRatio,
        phase: this.rng() * Math.PI * 2,
        mealTimes: [],
        waferNibbleAccum: 0,
      };
    }

    const baseSize = 40 + this.rng() * 6;
    return {
      id: this.nextId++,
      kind: 'pleco',
      x: clamp(x, 22, Math.max(30, bounds.width - 22)),
      y: clamp(y, bounds.waterSurfaceY + 34, getSubstrateY(x, bounds) - 18),
      vx: 0,
      vy: -8,
      heading,
      facing: 1,
      size: baseSize * this.creatureScale,
      baseSize,
      // 0, 1: 골든 L144 노랑 안시, 2: 브라운 스팟 안시
      variant: index % 3,
      zone: onGlass ? 'glass' : 'decor',
      stateTimer: 2.5 + this.rng() * 3.5,
      resting: index % 2 === 1,
      hopVy: 0,
      isHopping: false,
      anchorIndex,
      anchorRatio,
      phase: this.rng() * Math.PI * 2,
      mealTimes: [],
      waferNibbleAccum: 0,
    };
  }

  private createSnail(
    index: number,
    bounds: WorldBounds,
    decor: DecorPiece[]
  ): CleanerEntity {
    const allStones = decor.filter((d) => d.kind === 'stone');
    const inStones = allStones.filter((d) => d.x >= 24 && d.x <= bounds.width - 24);
    const stones = inStones.length > 0 ? inStones : allStones;
    const baseSize = 13 + this.rng() * 3;
    const size = baseSize * this.creatureScale;
    const useStone = index % 3 === 1 && stones.length > 0;
    const pickedStone = useStone
      ? stones[(2 + Math.floor(index / 3)) % stones.length]
      : null;
    const anchorIndex = pickedStone ? Math.max(0, allStones.indexOf(pickedStone)) : 0;
    const anchorRatio = 0.32 + ((index * 0.17) % 0.44);
    const bottomXs = [0.28, 0.5, 0.76, 0.18, 0.62, 0.84];
    let x = clamp(
      (bottomXs[index % bottomXs.length] + (this.rng() - 0.5) * 0.08) * bounds.width,
      24,
      Math.max(30, bounds.width - 24)
    );
    let y = getSubstrateY(x, bounds) - size * 0.28;

    if (useStone && pickedStone) {
      const pos = this.getSnailStonePosition(pickedStone, anchorRatio, size, bounds);
      x = pos.x;
      y = pos.y;
    }

    return {
      id: this.nextId++,
      kind: 'snail',
      x,
      y,
      vx: 5,
      vy: 0,
      heading: 0,
      facing: index % 2 === 0 ? 1 : -1,
      size,
      baseSize,
      variant: index,
      zone: useStone ? 'decor' : 'bottom',
      stateTimer: 4 + this.rng() * 6,
      resting: false,
      hopVy: 0,
      isHopping: false,
      anchorIndex,
      anchorRatio,
      phase: this.rng() * Math.PI * 2,
      mealTimes: [],
      waferNibbleAccum: 0,
    };
  }

  private createShrimp(bounds: WorldBounds, plants: RootedPlant[]): CleanerEntity {
    // 레드(0) / 노랑(1) / 블루(2) 3종 색상이 항상 고르게 유지되도록 최소 분포 색상 우선 선택
    const colorCounts = [0, 0, 0];
    for (const c of this.cleaners) {
      if (c.kind === 'shrimp') {
        colorCounts[c.variant % 3] += 1;
      }
    }
    let chosenVariant = 0;
    if (colorCounts[1] < colorCounts[chosenVariant]) chosenVariant = 1;
    if (colorCounts[2] < colorCounts[chosenVariant]) chosenVariant = 2;

    const totalExisting = colorCounts[0] + colorCounts[1] + colorCounts[2];
    const inBoundsPlantIndices: number[] = [];
    for (let i = 0; i < plants.length; i++) {
      if (plants[i].x >= 22 && plants[i].x <= bounds.width - 22) {
        inBoundsPlantIndices.push(i);
      }
    }
    const candidateIndices =
      inBoundsPlantIndices.length > 0
        ? inBoundsPlantIndices
        : plants.map((_, i) => i);
    const onPlant = totalExisting % 2 === 1 && candidateIndices.length > 0;
    const plantIdx =
      candidateIndices.length > 0
        ? candidateIndices[(totalExisting * 2) % candidateIndices.length]
        : 0;
    const x = onPlant
      ? clamp(plants[plantIdx].x, 22, Math.max(28, bounds.width - 22))
      : clamp(
          (0.14 + ((totalExisting * 0.13) % 0.72) + (this.rng() - 0.5) * 0.06) * bounds.width,
          22,
          Math.max(28, bounds.width - 22)
        );
    const baseSize = 19.2 + this.rng() * 3.6;
    const size = baseSize * this.creatureScale;
    const anchorRatio = 0.25 + this.rng() * 0.4;
    const groundY = getSubstrateY(x, bounds) - size * 0.3;
    let y = groundY;
    if (onPlant && plants[plantIdx]) {
      const plant = plants[plantIdx];
      const climbHeight = getAquascapeStage(bounds).depth * plant.heightRatio * anchorRatio;
      y = clamp(plant.baseY - climbHeight, bounds.waterSurfaceY + 28, groundY);
    }

    return {
      id: this.nextId++,
      kind: 'shrimp',
      x,
      y,
      vx: (this.rng() < 0.5 ? -1 : 1) * 14,
      vy: 0,
      heading: 0,
      facing: this.rng() < 0.5 ? 1 : -1,
      size,
      baseSize,
      variant: chosenVariant,
      zone: onPlant ? 'plant' : 'bottom',
      stateTimer: 1.5 + this.rng() * 2.5,
      resting: onPlant,
      hopVy: 0,
      isHopping: false,
      anchorIndex: plantIdx,
      anchorRatio,
      phase: this.rng() * Math.PI * 2,
      mealTimes: [],
      waferNibbleAccum: 0,
    };
  }

  public update(
    dt: number,
    time: number,
    bounds: WorldBounds,
    decor: DecorPiece[],
    plants: RootedPlant[],
    food: FoodSystem
  ): void {
    for (const c of this.cleaners) {
      c.phase += dt * 3.5;

      if (c.kind === 'corydoras') {
        this.updateCorydoras(c, dt, time, bounds, food);
      } else if (c.kind === 'pleco') {
        this.updatePleco(c, dt, time, bounds, decor, food);
      } else if (c.kind === 'snail') {
        this.updateSnail(c, dt, time, bounds, decor, food);
      } else {
        this.updateShrimp(c, dt, time, bounds, plants, food);
      }
    }
  }

  public clampToBounds(
    bounds: WorldBounds,
    decor: DecorPiece[] = [],
    plants: RootedPlant[] = []
  ): void {
    const stones = decor.filter((d) => d.kind === 'stone');
    const wood = decor.filter((d) => d.kind === 'driftwood');
    for (const c of this.cleaners) {
      c.x = clamp(c.x, 14, Math.max(22, bounds.width - 14));
      if (c.kind === 'pleco' && c.zone === 'decor') {
        if (wood.length === 0) {
          c.zone = 'glass';
        } else {
          c.anchorIndex = c.anchorIndex % wood.length;
        }
      } else if (c.kind === 'shrimp' && c.zone === 'plant') {
        if (plants.length === 0) {
          c.zone = 'bottom';
        } else {
          c.anchorIndex = c.anchorIndex % plants.length;
        }
      }
      if (c.kind === 'snail') {
        if (c.zone === 'decor' && stones.length > 0) {
          const stone = stones[c.anchorIndex % stones.length];
          const pos = this.getSnailStonePosition(stone, c.anchorRatio, c.size, bounds);
          c.x = pos.x;
          c.y = pos.y;
        } else {
          c.zone = 'bottom';
          c.y = getSubstrateY(c.x, bounds) - c.size * 0.28;
        }
        continue;
      }
      const bottom = getSubstrateY(c.x, bounds) - (c.kind === 'shrimp' ? c.size * 0.3 : 6);
      c.y = clamp(
        c.y,
        bounds.waterSurfaceY + 18,
        Math.max(bounds.waterSurfaceY + 26, bottom)
      );
    }
  }

  public rescaleToBounds(
    prevBounds: WorldBounds,
    nextBounds: WorldBounds,
    decor: DecorPiece[] = [],
    plants: RootedPlant[] = []
  ): void {
    const stage = getAquascapeStage(nextBounds);
    const allStones = decor.filter((d) => d.kind === 'stone');
    const inStones = allStones.filter((d) => d.x >= 24 && d.x <= nextBounds.width - 24);
    const allWood = decor.filter((d) => d.kind === 'driftwood');
    const inWood = allWood.filter((d) => d.x >= 24 && d.x <= nextBounds.width - 24);

    for (const c of this.cleaners) {
      if (c.kind === 'corydoras') {
        c.x = remapCoordinateX(c.x, prevBounds, nextBounds, 22);
        c.y = getSubstrateY(c.x, nextBounds) - c.size * 0.32;
        continue;
      }

      if (c.kind === 'pleco') {
        if (c.zone === 'decor') {
          const pool = inWood.length > 0 ? inWood : allWood;
          if (pool.length > 0) {
            const picked =
              allWood[c.anchorIndex % allWood.length] &&
              allWood[c.anchorIndex % allWood.length].x >= 24 &&
              allWood[c.anchorIndex % allWood.length].x <= nextBounds.width - 24
                ? allWood[c.anchorIndex % allWood.length]
                : pool[c.anchorIndex % pool.length];
            c.anchorIndex = Math.max(0, allWood.indexOf(picked));
            c.x = clamp(
              picked.x + (c.anchorRatio - 0.5) * picked.width * 0.55,
              22,
              Math.max(30, nextBounds.width - 22)
            );
            const rawY =
              picked.y - picked.height * (0.28 + Math.sin(c.anchorRatio * Math.PI) * 0.25);
            c.y = clamp(
              rawY,
              nextBounds.waterSurfaceY + 34,
              Math.max(nextBounds.waterSurfaceY + 40, getSubstrateY(c.x, nextBounds) - 18)
            );
            continue;
          }
          c.zone = 'glass';
        }
        c.x = c.x > prevBounds.width * 0.5 ? Math.max(24, nextBounds.width - 24) : 24;
        c.y = remapWaterCoordinateY(c.y, c.x, prevBounds, nextBounds, 30, 24);
        continue;
      }

      if (c.kind === 'snail') {
        if (c.zone === 'decor' && inStones.length > 0) {
          const orig = allStones[c.anchorIndex % Math.max(1, allStones.length)];
          const stone =
            orig && orig.x >= 24 && orig.x <= nextBounds.width - 24
              ? orig
              : inStones[c.anchorIndex % inStones.length];
          c.anchorIndex = Math.max(0, allStones.indexOf(stone));
          const pos = this.getSnailStonePosition(stone, c.anchorRatio, c.size, nextBounds);
          c.x = pos.x;
          c.y = pos.y;
        } else {
          c.zone = 'bottom';
          c.x = remapCoordinateX(c.x, prevBounds, nextBounds, 24);
          c.y = getSubstrateY(c.x, nextBounds) - c.size * 0.28;
        }
        continue;
      }

      // shrimp
      const bottomOffset = c.size * 0.3;
      if (
        c.zone === 'plant' &&
        plants[c.anchorIndex] &&
        plants[c.anchorIndex].x >= 20 &&
        plants[c.anchorIndex].x <= nextBounds.width - 20
      ) {
        const plant = plants[c.anchorIndex];
        const climbHeight = stage.depth * plant.heightRatio * c.anchorRatio;
        c.x = clamp(plant.x, 20, Math.max(26, nextBounds.width - 20));
        c.y = clamp(
          plant.baseY - climbHeight,
          nextBounds.waterSurfaceY + 28,
          Math.max(nextBounds.waterSurfaceY + 34, getSubstrateY(c.x, nextBounds) - bottomOffset)
        );
      } else {
        if (c.zone === 'plant') {
          c.zone = 'bottom';
          c.resting = false;
        }
        c.x = remapCoordinateX(c.x, prevBounds, nextBounds, 20);
        if (c.isHopping) {
          c.y = remapWaterCoordinateY(c.y, c.x, prevBounds, nextBounds, 28, bottomOffset);
        } else {
          c.y = getSubstrateY(c.x, nextBounds) - bottomOffset;
        }
      }
    }
  }

  private updateCorydoras(
    c: CleanerEntity,
    dt: number,
    time: number,
    bounds: WorldBounds,
    food: FoodSystem
  ): void {
    let targetX: number | null = null;
    let targetY: number | null = null;
    let eatPelletId: number | null = null;
    let nibbleWaferId: number | null = null;

    if (this.canEatNow(c.mealTimes, time)) {
      let bestDist = 260;
      for (const p of food.pellets) {
        if (!p.settled && p.y < bounds.substrateBaseY - 90) continue;
        const d = distance(c.x, c.y, p.x, p.y);
        if (d < bestDist) {
          bestDist = d;
          targetX = p.x;
          targetY = p.y;
          if (d < 16) eatPelletId = p.id;
        }
      }

      for (const w of food.wafers) {
        if (w.y < bounds.substrateBaseY - 120) continue;
        const d = distance(c.x, c.y, w.x, w.y);
        if (d < bestDist) {
          bestDist = d;
          targetX = w.x;
          targetY = w.y;
          if (d < 22) nibbleWaferId = w.id;
        }
      }
    }

    if (eatPelletId !== null) {
      if (food.eatPelletBite(eatPelletId)) {
        this.recordMeal(c.mealTimes, time);
      }
    }
    if (nibbleWaferId !== null) {
      food.nibbleWafer(nibbleWaferId, 0.095 * dt);
      c.waferNibbleAccum += dt;
      if (c.waferNibbleAccum >= 4.5) {
        c.waferNibbleAccum = 0;
        this.recordMeal(c.mealTimes, time);
      }
      c.resting = true;
      c.vx = 0;
      return;
    }

    if (targetX !== null && targetY !== null) {
      c.resting = false;
      const dx = targetX - c.x;
      const dy = targetY - c.y;
      const d = Math.max(1, Math.hypot(dx, dy));
      c.vx = lerp(c.vx, (dx / d) * 34, clamp(dt * 4, 0, 1));
      c.vy = lerp(c.vy, (dy / d) * 24, clamp(dt * 4, 0, 1));
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      if (Math.abs(c.vx) > 2) c.facing = c.vx >= 0 ? 1 : -1;
    } else {
      c.stateTimer -= dt;
      if (c.stateTimer <= 0) {
        c.resting = !c.resting;
        c.stateTimer = c.resting ? 1.4 + this.rng() * 2.2 : 2.5 + this.rng() * 4.0;
        if (!c.resting) {
          if (c.x < 60) c.facing = 1;
          else if (c.x > bounds.width - 60) c.facing = -1;
          else if (this.rng() < 0.35) c.facing = c.facing === 1 ? -1 : 1;
        }
      }

      if (!c.resting) {
        const speed = 21 + Math.sin(c.phase * 0.6) * 5;
        c.vx = c.facing * speed;
        c.x += c.vx * dt;
        if (c.x < 34) {
          c.x = 34;
          c.facing = 1;
        } else if (c.x > bounds.width - 34) {
          c.x = bounds.width - 34;
          c.facing = -1;
        }
      } else {
        c.vx = lerp(c.vx, 0, clamp(dt * 4, 0, 1));
      }

      const groundY = getSubstrateY(c.x, bounds) - 9;
      c.y = lerp(c.y, groundY, clamp(dt * 5, 0, 1));
    }

    const maxGround = getSubstrateY(c.x, bounds) - 8;
    c.y = clamp(c.y, bounds.waterSurfaceY + 40, maxGround);
    c.heading = c.facing === 1 ? 0 : Math.PI;
  }

  private updatePleco(
    c: CleanerEntity,
    dt: number,
    time: number,
    bounds: WorldBounds,
    decor: DecorPiece[],
    food: FoodSystem
  ): void {
    if (food.wafers.length > 0 && this.canEatNow(c.mealTimes, time)) {
      let nearest = food.wafers[0];
      let bestDist = distance(c.x, c.y, nearest.x, nearest.y);
      for (const w of food.wafers) {
        const d = distance(c.x, c.y, w.x, w.y);
        if (d < bestDist) {
          bestDist = d;
          nearest = w;
        }
      }

      const dx = nearest.x - c.x;
      const dy = nearest.y - c.y;
      if (bestDist > 20) {
        c.resting = false;
        const speed = 26;
        c.vx = (dx / bestDist) * speed;
        c.vy = (dy / bestDist) * speed;
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        c.heading = Math.atan2(c.vy, c.vx);
      } else {
        c.resting = true;
        c.vx = 0;
        c.vy = 0;
        c.heading = Math.atan2(dy, dx);
        food.nibbleWafer(nearest.id, 0.12 * dt);
        c.waferNibbleAccum += dt;
        if (c.waferNibbleAccum >= 4.5) {
          c.waferNibbleAccum = 0;
          this.recordMeal(c.mealTimes, time);
        }
      }
      return;
    }

    c.stateTimer -= dt;
    if (c.stateTimer <= 0) {
      c.resting = !c.resting;
      c.stateTimer = c.resting ? 2.5 + this.rng() * 4.5 : 2.8 + this.rng() * 3.8;
      if (!c.resting) {
        if (c.zone === 'decor' && decor.length > 0) {
          c.anchorRatio = clamp(c.anchorRatio + (this.rng() - 0.5) * 0.4, 0.15, 0.85);
        } else {
          const angle = c.heading + (this.rng() - 0.5) * 1.4;
          c.vx = Math.cos(angle) * (10 + this.rng() * 8);
          c.vy = Math.sin(angle) * (10 + this.rng() * 8);
          c.heading = Math.atan2(c.vy, c.vx);
        }
      }
    }

    if (c.zone === 'decor') {
      const woodList = decor.filter((d) => d.kind === 'driftwood');
      const targetWood = woodList[c.anchorIndex % Math.max(1, woodList.length)];
      if (targetWood) {
        const targetX = targetWood.x + (c.anchorRatio - 0.5) * targetWood.width * 0.55;
        const targetY =
          targetWood.y - targetWood.height * (0.28 + Math.sin(c.anchorRatio * Math.PI) * 0.25);
        if (!c.resting) {
          c.x = lerp(c.x, targetX, clamp(dt * 1.2, 0, 1));
          c.y = lerp(c.y, targetY, clamp(dt * 1.2, 0, 1));
        } else {
          c.x = lerp(c.x, targetX, clamp(dt * 2, 0, 1));
          c.y = lerp(c.y, targetY, clamp(dt * 2, 0, 1));
        }
        c.heading = targetWood.rotation - Math.PI * 0.15;
        return;
      }
    }

    if (!c.resting) {
      c.x += c.vx * dt;
      c.y += c.vy * dt;

      const minY = bounds.waterSurfaceY + 34;
      const maxY = getSubstrateY(c.x, bounds) - 18;
      if (c.x < 22 || c.x > bounds.width - 22) {
        c.vx = -c.vx;
        c.x = clamp(c.x, 22, bounds.width - 22);
      }
      if (c.y < minY || c.y > maxY) {
        c.vy = -c.vy;
        c.y = clamp(c.y, minY, maxY);
      }
      c.heading = Math.atan2(c.vy, c.vx + Math.sin(time * 0.2) * 0.01);
    }
  }

  private updateSnail(
    c: CleanerEntity,
    dt: number,
    time: number,
    bounds: WorldBounds,
    decor: DecorPiece[],
    food: FoodSystem
  ): void {
    const slowSpeed = 6.5;
    const footOffset = c.size * 0.28;

    if (c.zone === 'decor') {
      const stones = decor.filter((d) => d.kind === 'stone');
      const stone = stones[c.anchorIndex % Math.max(1, stones.length)];
      if (stone) {
        c.anchorRatio += c.facing * 0.04 * dt;
        if (c.anchorRatio > 0.78 || c.anchorRatio < 0.22) {
          c.facing = c.facing === 1 ? -1 : 1;
          c.anchorRatio = clamp(c.anchorRatio, 0.22, 0.78);
        }
        const pos = this.getSnailStonePosition(stone, c.anchorRatio, c.size, bounds);
        c.x = pos.x;
        c.y = pos.y;
        return;
      }
      c.zone = 'bottom';
    }

    if (c.zone === 'bottom' && food.wafers.length > 0 && this.canEatNow(c.mealTimes, time)) {
      let nearestBottomWafer: (typeof food.wafers)[number] | null = null;
      let bestDist = 220;
      for (const w of food.wafers) {
        const groundAtWafer = getSubstrateY(w.x, bounds);
        if (w.y < groundAtWafer - 36) continue;
        const d = Math.abs(w.x - c.x);
        if (d < bestDist) {
          bestDist = d;
          nearestBottomWafer = w;
        }
      }

      if (nearestBottomWafer) {
        const dx = nearestBottomWafer.x - c.x;
        if (Math.abs(dx) > 12) {
          c.facing = dx >= 0 ? 1 : -1;
          c.x = clamp(
            c.x + c.facing * slowSpeed * dt,
            24,
            Math.max(30, bounds.width - 24)
          );
        } else {
          food.nibbleWafer(nearestBottomWafer.id, 0.04 * dt);
          c.waferNibbleAccum += dt;
          if (c.waferNibbleAccum >= 4.5) {
            c.waferNibbleAccum = 0;
            this.recordMeal(c.mealTimes, time);
          }
        }
        c.y = getSubstrateY(c.x, bounds) - footOffset;
        return;
      }
    }

    c.zone = 'bottom';
    c.x += c.facing * slowSpeed * dt;
    if (c.x < 24) {
      c.x = 24;
      c.facing = 1;
    } else if (c.x > bounds.width - 24) {
      c.x = bounds.width - 24;
      c.facing = -1;
    }
    c.y = getSubstrateY(c.x, bounds) - footOffset;
  }

  private getSnailStonePosition(
    stone: DecorPiece,
    anchorRatio: number,
    size: number,
    bounds: WorldBounds
  ): { x: number; y: number } {
    const ratio = clamp(anchorRatio, 0.22, 0.78);
    const angle = lerp(-Math.PI * 0.72, -Math.PI * 0.28, ratio);
    const rx = stone.width * 0.5;
    const ry = stone.height * 0.5;
    const localX = Math.cos(angle) * rx;
    const localY = -ry * 0.35 + Math.sin(angle) * ry;
    const cosR = Math.cos(stone.rotation);
    const sinR = Math.sin(stone.rotation);
    const footOffset = size * 0.28;

    const wx = stone.x + localX * cosR - localY * sinR;
    const wy = stone.y + localX * sinR + localY * cosR - footOffset;
    const safeX = clamp(wx, 18, Math.max(26, bounds.width - 18));
    const groundY = getSubstrateY(safeX, bounds) - footOffset;
    const safeY = clamp(
      wy,
      bounds.waterSurfaceY + 38,
      Math.max(bounds.waterSurfaceY + 42, groundY)
    );
    return { x: safeX, y: safeY };
  }

  private updateShrimp(
    c: CleanerEntity,
    dt: number,
    time: number,
    bounds: WorldBounds,
    plants: RootedPlant[],
    food: FoodSystem
  ): void {
    const bottomOffset = c.size * 0.3;

    if (c.isHopping) {
      c.resting = false;
      c.phase += dt * 1.2;
      c.hopVy += 92 * dt;
      c.x += c.vx * dt;
      c.y += c.hopVy * dt;
      c.x = clamp(c.x, 18, bounds.width - 18);

      const minWaterY = bounds.waterSurfaceY + 28;
      if (c.y < minWaterY) {
        c.y = minWaterY;
        c.hopVy = Math.max(0, c.hopVy);
      }

      const groundY = getSubstrateY(c.x, bounds) - bottomOffset;
      if (c.y >= groundY) {
        c.y = groundY;
        c.isHopping = false;
        c.hopVy = 0;
        c.zone = 'bottom';
      }
      return;
    }

    let targetX: number | null = null;
    let targetY: number | null = null;
    let bestDist = 200;

    if (this.canEatNow(c.mealTimes, time)) {
      for (const p of food.pellets) {
        const d = distance(c.x, c.y, p.x, p.y);
        if (d < bestDist && p.y > bounds.substrateBaseY - 120) {
          bestDist = d;
          targetX = p.x;
          targetY = p.y;
          if (d < 13) {
            if (food.eatPelletBite(p.id)) {
              this.recordMeal(c.mealTimes, time);
            }
            return;
          }
        }
      }

      for (const w of food.wafers) {
        const d = distance(c.x, c.y, w.x, w.y);
        if (d < bestDist && w.y > bounds.substrateBaseY - 140) {
          bestDist = d;
          targetX = w.x;
          targetY = w.y;
          if (d < 18) {
            food.nibbleWafer(w.id, 0.065 * dt);
            c.waferNibbleAccum += dt;
            if (c.waferNibbleAccum >= 4.5) {
              c.waferNibbleAccum = 0;
              this.recordMeal(c.mealTimes, time);
            }
            c.resting = true;
            c.vx = 0;
            c.phase += dt * 1.1;
            return;
          }
        }
      }
    }

    if (targetX !== null && targetY !== null) {
      c.resting = false;
      c.zone = 'bottom';
      const dx = targetX - c.x;
      const dy = targetY - c.y;
      const d = Math.max(1, Math.hypot(dx, dy));
      c.vx = (dx / d) * 24;
      c.vy = (dy / d) * 20;
      c.x += c.vx * dt;
      c.y = clamp(
        c.y + c.vy * dt,
        bounds.waterSurfaceY + 40,
        getSubstrateY(c.x, bounds) - bottomOffset
      );
      if (Math.abs(c.vx) > 1) c.facing = c.vx >= 0 ? 1 : -1;
      return;
    }

    c.stateTimer -= dt;
    if (c.stateTimer <= 0) {
      c.stateTimer = 2.2 + this.rng() * 4.0;
      const roll = this.rng();
      if (roll < 0.28) {
        c.isHopping = true;
        c.resting = false;
        c.hopVy = -(40 + this.rng() * 28);
        c.facing = this.rng() < 0.5 ? 1 : -1;
        c.vx = c.facing * (18 + this.rng() * 14);
        return;
      } else if (roll < 0.58 && plants.length > 0) {
        const maxPlantReachX = Math.max(200, bounds.width * 0.3);
        const nearbyIndices: number[] = [];
        for (let i = 0; i < plants.length; i++) {
          if (
            plants[i].x >= 20 &&
            plants[i].x <= bounds.width - 20 &&
            Math.abs(plants[i].x - c.x) <= maxPlantReachX
          ) {
            nearbyIndices.push(i);
          }
        }
        if (nearbyIndices.length > 0) {
          c.zone = 'plant';
          c.resting = false;
          c.anchorIndex =
            nearbyIndices[Math.floor(this.rng() * nearbyIndices.length)];
          c.anchorRatio = 0.25 + this.rng() * 0.45;
        } else {
          c.zone = 'bottom';
          c.resting = false;
          c.facing = this.rng() < 0.5 ? 1 : -1;
        }
      } else if (roll < 0.80) {
        c.zone = 'bottom';
        c.resting = true;
        c.vx = 0;
        c.stateTimer = 1.8 + this.rng() * 2.0;
      } else {
        c.zone = 'bottom';
        c.resting = false;
        c.facing = this.rng() < 0.5 ? 1 : -1;
      }
    }

    if (c.zone === 'plant' && plants[c.anchorIndex]) {
      const plant = plants[c.anchorIndex];
      const climbHeight = getAquascapeStage(bounds).depth * plant.heightRatio * c.anchorRatio;
      const blade = plant.blades[0];
      const swayX = blade ? Math.sin(blade.angles[0] || 0) * climbHeight * 0.7 : 0;
      const targetX = clamp(
        plant.x + swayX,
        18,
        Math.max(24, bounds.width - 18)
      );
      const targetY = clamp(
        plant.baseY - climbHeight,
        bounds.waterSurfaceY + 28,
        getSubstrateY(targetX, bounds) - bottomOffset
      );
      const dx = targetX - c.x;
      const dy = targetY - c.y;
      const dist = Math.hypot(dx, dy);

      if (dist > 4) {
        c.resting = false;
        const swimSpeed = 36;
        const step = Math.min(dist, swimSpeed * dt);
        c.vx = (dx / dist) * swimSpeed;
        c.vy = (dy / dist) * swimSpeed;
        c.x = clamp(
          c.x + (dx / dist) * step,
          18,
          Math.max(24, bounds.width - 18)
        );
        c.y = clamp(
          c.y + (dy / dist) * step,
          bounds.waterSurfaceY + 28,
          getSubstrateY(c.x, bounds) - bottomOffset
        );
        if (Math.abs(dx) > 1) {
          c.facing = dx >= 0 ? 1 : -1;
        }
      } else {
        c.resting = true;
        c.vx = 0;
        c.phase += dt * 0.9;
        const followStep = Math.min(dist, 28 * dt);
        if (dist > 0.01) {
          c.x += (dx / dist) * followStep;
          c.y += (dy / dist) * followStep;
        }
      }
    } else if (c.resting) {
      c.vx = 0;
      c.phase += dt * 0.9;
      const groundY = getSubstrateY(c.x, bounds) - bottomOffset;
      if (c.y < groundY - 1.5) {
        c.y = Math.min(groundY, c.y + 38 * dt);
      } else {
        c.y = groundY;
      }
    } else {
      c.vx = c.facing * 14;
      c.x += c.vx * dt;
      if (c.x < 22) {
        c.x = 22;
        c.facing = 1;
      } else if (c.x > bounds.width - 22) {
        c.x = bounds.width - 22;
        c.facing = -1;
      }
      const groundY = getSubstrateY(c.x, bounds) - bottomOffset;
      if (c.y < groundY - 1.5) {
        c.y = Math.min(groundY, c.y + 38 * dt);
      } else {
        c.y = groundY;
      }
    }
  }
}
