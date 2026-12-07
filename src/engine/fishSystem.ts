import {
  angleDiff,
  clamp,
  createSeededRng,
  distance,
  lerp,
  normalizeAngle,
} from './math';
import { getSubstrateY } from './layoutSystem';
import type { FluidSystem } from './fluidSystem';
import type { FoodSystem } from './foodSystem';
import type {
  FishCounts,
  FishDensity,
  FishEntity,
  FishPersonality,
  FishSpecies,
  SpineSegment,
  WorldBounds,
} from '../types/aquarium';

interface SpeciesSpec {
  segmentCount: number;
  length: number;
  bodyHeight: number;
  baseSpeed: number;
  minSpeed: number;
  maxSpeed: number;
  turnSpeed: number;
  depthMin: number;
  depthMax: number;
  curiousChance: number;
  schoolRadius: number;
  separationRadius: number;
  alignWeight: number;
  cohesionWeight: number;
  separationWeight: number;
}

const SPECIES_SPECS: Record<FishSpecies, SpeciesSpec> = {
  neonTetra: {
    segmentCount: 5,
    length: 29,
    bodyHeight: 7.5,
    baseSpeed: 54,
    minSpeed: 34,
    maxSpeed: 105,
    turnSpeed: 3.4,
    depthMin: 0.3,
    depthMax: 0.72,
    curiousChance: 0.28,
    schoolRadius: 125,
    separationRadius: 28,
    alignWeight: 1.5,
    cohesionWeight: 1.15,
    separationWeight: 1.9,
  },
  guppy: {
    segmentCount: 6,
    length: 39,
    bodyHeight: 9.5,
    baseSpeed: 45,
    minSpeed: 26,
    maxSpeed: 88,
    turnSpeed: 2.9,
    depthMin: 0.14,
    depthMax: 0.56,
    curiousChance: 0.76,
    schoolRadius: 110,
    separationRadius: 34,
    alignWeight: 0.75,
    cohesionWeight: 0.65,
    separationWeight: 1.6,
  },
  angelfish: {
    segmentCount: 6,
    length: 62,
    bodyHeight: 26,
    baseSpeed: 30,
    minSpeed: 16,
    maxSpeed: 64,
    turnSpeed: 2.0,
    depthMin: 0.22,
    depthMax: 0.72,
    curiousChance: 0.52,
    schoolRadius: 150,
    separationRadius: 56,
    alignWeight: 0.45,
    cohesionWeight: 0.38,
    separationWeight: 1.75,
  },
  betta: {
    segmentCount: 8,
    length: 56,
    bodyHeight: 14,
    baseSpeed: 26,
    minSpeed: 13,
    maxSpeed: 56,
    turnSpeed: 2.2,
    depthMin: 0.15,
    depthMax: 0.64,
    curiousChance: 0.82,
    schoolRadius: 140,
    separationRadius: 110,
    alignWeight: 0.0,
    cohesionWeight: 0.0,
    separationWeight: 2.4,
  },
  hastatus: {
    segmentCount: 5,
    length: 25,
    bodyHeight: 9,
    baseSpeed: 40,
    minSpeed: 18,
    maxSpeed: 82,
    turnSpeed: 3.3,
    depthMin: 0.44,
    depthMax: 0.85,
    curiousChance: 0.68,
    schoolRadius: 120,
    separationRadius: 26,
    alignWeight: 1.55,
    cohesionWeight: 1.25,
    separationWeight: 1.85,
  },
  glowTetra: {
    segmentCount: 5,
    length: 34,
    bodyHeight: 16,
    baseSpeed: 44,
    minSpeed: 24,
    maxSpeed: 86,
    turnSpeed: 3.1,
    depthMin: 0.22,
    depthMax: 0.68,
    curiousChance: 0.62,
    schoolRadius: 120,
    separationRadius: 34,
    alignWeight: 1.05,
    cohesionWeight: 0.85,
    separationWeight: 1.7,
  },
  discus: {
    segmentCount: 6,
    length: 64,
    bodyHeight: 34,
    baseSpeed: 24,
    minSpeed: 12,
    maxSpeed: 54,
    turnSpeed: 1.85,
    depthMin: 0.24,
    depthMax: 0.72,
    curiousChance: 0.65,
    schoolRadius: 145,
    separationRadius: 58,
    alignWeight: 0.7,
    cohesionWeight: 0.65,
    separationWeight: 1.85,
  },
  rasbora: {
    segmentCount: 5,
    length: 28,
    bodyHeight: 8.5,
    baseSpeed: 52,
    minSpeed: 32,
    maxSpeed: 100,
    turnSpeed: 3.4,
    depthMin: 0.24,
    depthMax: 0.64,
    curiousChance: 0.35,
    schoolRadius: 125,
    separationRadius: 27,
    alignWeight: 1.55,
    cohesionWeight: 1.2,
    separationWeight: 1.9,
  },
  rummyNose: {
    segmentCount: 5,
    length: 32,
    bodyHeight: 8.5,
    baseSpeed: 58,
    minSpeed: 36,
    maxSpeed: 112,
    turnSpeed: 3.5,
    depthMin: 0.32,
    depthMax: 0.74,
    curiousChance: 0.3,
    schoolRadius: 130,
    separationRadius: 26,
    alignWeight: 1.75,
    cohesionWeight: 1.35,
    separationWeight: 1.95,
  },
  rainbowfish: {
    segmentCount: 6,
    length: 44,
    bodyHeight: 13.5,
    baseSpeed: 48,
    minSpeed: 28,
    maxSpeed: 94,
    turnSpeed: 2.8,
    depthMin: 0.18,
    depthMax: 0.62,
    curiousChance: 0.58,
    schoolRadius: 125,
    separationRadius: 38,
    alignWeight: 1.1,
    cohesionWeight: 0.85,
    separationWeight: 1.75,
  },
  clownfish: {
    segmentCount: 6,
    length: 40,
    bodyHeight: 15,
    baseSpeed: 38,
    minSpeed: 20,
    maxSpeed: 76,
    turnSpeed: 2.8,
    depthMin: 0.38,
    depthMax: 0.82,
    curiousChance: 0.82,
    schoolRadius: 105,
    separationRadius: 36,
    alignWeight: 0.8,
    cohesionWeight: 0.9,
    separationWeight: 1.7,
  },
  blueTang: {
    segmentCount: 6,
    length: 56,
    bodyHeight: 24,
    baseSpeed: 46,
    minSpeed: 24,
    maxSpeed: 92,
    turnSpeed: 2.5,
    depthMin: 0.2,
    depthMax: 0.7,
    curiousChance: 0.66,
    schoolRadius: 130,
    separationRadius: 48,
    alignWeight: 0.65,
    cohesionWeight: 0.5,
    separationWeight: 1.8,
  },
  yellowTang: {
    segmentCount: 6,
    length: 50,
    bodyHeight: 26,
    baseSpeed: 42,
    minSpeed: 22,
    maxSpeed: 84,
    turnSpeed: 2.6,
    depthMin: 0.22,
    depthMax: 0.72,
    curiousChance: 0.62,
    schoolRadius: 125,
    separationRadius: 46,
    alignWeight: 0.6,
    cohesionWeight: 0.45,
    separationWeight: 1.8,
  },
  butterflyfish: {
    segmentCount: 6,
    length: 48,
    bodyHeight: 24,
    baseSpeed: 36,
    minSpeed: 18,
    maxSpeed: 74,
    turnSpeed: 2.4,
    depthMin: 0.24,
    depthMax: 0.72,
    curiousChance: 0.54,
    schoolRadius: 120,
    separationRadius: 44,
    alignWeight: 0.65,
    cohesionWeight: 0.55,
    separationWeight: 1.75,
  },
  miniTurtle: {
    segmentCount: 5,
    length: 46,
    bodyHeight: 24,
    baseSpeed: 24,
    minSpeed: 12,
    maxSpeed: 48,
    turnSpeed: 1.65,
    depthMin: 0.22,
    depthMax: 0.78,
    curiousChance: 0.78,
    schoolRadius: 110,
    separationRadius: 56,
    alignWeight: 0.2,
    cohesionWeight: 0.15,
    separationWeight: 2.0,
  },
};

export const DEFAULT_FISH_COUNTS: FishCounts = {
  neonTetra: 21,
  guppy: 12,
  angelfish: 9,
  betta: 6,
  hastatus: 12,
  glowTetra: 9,
  discus: 0,
  rasbora: 8,
  rummyNose: 8,
  rainbowfish: 4,
  clownfish: 0,
  blueTang: 0,
  yellowTang: 0,
  butterflyfish: 0,
  miniTurtle: 1,
};

export const FISH_MAX_COUNTS: FishCounts = {
  neonTetra: 63,
  guppy: 36,
  angelfish: 27,
  betta: 18,
  hastatus: 36,
  glowTetra: 27,
  discus: 12,
  rasbora: 24,
  rummyNose: 24,
  rainbowfish: 12,
  clownfish: 12,
  blueTang: 9,
  yellowTang: 9,
  butterflyfish: 9,
  miniTurtle: 6,
};

export const DENSITY_FISH_PRESETS: Record<FishDensity, FishCounts> = {
  low: {
    neonTetra: 12,
    guppy: 6,
    angelfish: 6,
    betta: 3,
    hastatus: 6,
    glowTetra: 5,
    discus: 0,
    rasbora: 4,
    rummyNose: 4,
    rainbowfish: 2,
    clownfish: 0,
    blueTang: 0,
    yellowTang: 0,
    butterflyfish: 0,
    miniTurtle: 1,
  },
  normal: { ...DEFAULT_FISH_COUNTS },
  high: {
    neonTetra: 36,
    guppy: 18,
    angelfish: 15,
    betta: 6,
    hastatus: 20,
    glowTetra: 15,
    discus: 4,
    rasbora: 14,
    rummyNose: 14,
    rainbowfish: 8,
    clownfish: 0,
    blueTang: 0,
    yellowTang: 0,
    butterflyfish: 0,
    miniTurtle: 2,
  },
};

const GUPPY_PALETTES = [
  { primary: '#e99660', secondary: '#2f6f83', fin: '#f5b064' },
  { primary: '#56c4cc', secondary: '#1c4f6e', fin: '#7be0d6' },
  { primary: '#ea757f', secondary: '#345874', fin: '#f7a59e' },
];

const ANGEL_PALETTES = [
  { primary: '#d9e3e6', secondary: '#26343e', fin: '#b4c5cc' },
  { primary: '#e6d3a7', secondary: '#4d4132', fin: '#ccb684' },
];

const BETTA_PALETTES = [
  { primary: '#2d7298', secondary: '#16354d', fin: '#4fa9c9' },
  { primary: '#c85a62', secondary: '#4e1f2d', fin: '#e87e7a' },
];

const GLOW_TETRA_PALETTES = [
  { primary: '#ff5eb8', secondary: '#ffd1ec', fin: '#ff96d3' },
  { primary: '#4df57a', secondary: '#d8ffe3', fin: '#8cffaa' },
  { primary: '#ff8a33', secondary: '#ffe2c2', fin: '#ffb070' },
  { primary: '#32d9ff', secondary: '#d4f8ff', fin: '#7eeaff' },
  { primary: '#b56bff', secondary: '#ecd4ff', fin: '#d19eff' },
];

const DISCUS_PALETTES = [
  { primary: '#2ca9cc', secondary: '#e47c44', fin: '#5cd2eb' },
  { primary: '#e45c42', secondary: '#f2ce78', fin: '#f58868' },
  { primary: '#3a8ebc', secondary: '#243a50', fin: '#6ebee0' },
];

const RAINBOW_PALETTES = [
  { primary: '#3b83c6', secondary: '#f08f3c', fin: '#f6b352' },
  { primary: '#e85d4c', secondary: '#76c5d4', fin: '#f2826e' },
];

const BUTTERFLY_PALETTES = [
  { primary: '#f8f0df', secondary: '#eab338', fin: '#f2c54a' },
  { primary: '#f5db56', secondary: '#26303c', fin: '#fae678' },
];

const SPATIAL_CELL_SIZE = 155;
const MEAL_WINDOW_SEC = 120;
const MAX_MEALS_PER_WINDOW = 3;

/**
 * 관상어 14종 및 미니 거북이의 척추 물리, 공간 격자 기반 군영(Boids), 먹이 포만감 및 부상 호흡을 담당한다.
 */
export class FishSystem {
  public readonly fishes: FishEntity[] = [];
  public creatureScale = 1.0;

  private nextId = 1;
  private glowColorCursor = 0;
  private readonly spatialCells: FishEntity[][] = [];
  private readonly rng = createSeededRng(73319);

  public init(
    bounds: WorldBounds,
    countsOrDensity: FishCounts | FishDensity = DEFAULT_FISH_COUNTS
  ): void {
    this.fishes.length = 0;
    this.glowColorCursor = 0;
    const targets =
      typeof countsOrDensity === 'string'
        ? DENSITY_FISH_PRESETS[countsOrDensity]
        : countsOrDensity;

    (Object.keys(DEFAULT_FISH_COUNTS) as FishSpecies[]).forEach((species) => {
      const count = clamp(
        Math.round(targets[species] ?? 0),
        0,
        FISH_MAX_COUNTS[species]
      );
      for (let i = 0; i < count; i++) {
        this.fishes.push(this.createFish(species, bounds, false));
      }
    });
  }

  /**
   * 물고기 밀도 프리셋 변경 시 기존 물고기를 리셋하지 않고 자연스럽게 추가/퇴장시킨다.
   */
  public applyDensity(density: FishDensity, bounds: WorldBounds): void {
    this.applyCounts(DENSITY_FISH_PRESETS[density], bounds);
  }

  /**
   * 생물 크기 배율 슬라이더 변경 시 기존 개체 크기를 즉시 비례 조정한다.
   */
  public setCreatureScale(scale: number): void {
    const clamped = clamp(scale, 0.4, 2.5);
    this.creatureScale = clamped;
    for (const fish of this.fishes) {
      fish.length = fish.baseLength * clamped;
      fish.bodyHeight = fish.baseBodyHeight * clamped;
      fish.segmentSpacing = fish.baseSegmentSpacing * clamped;
    }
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

  /**
   * 어종별 목표 개체 수 변경 시 기존 물고기를 유지한 채 가장자리에서 자연스럽게 추가/퇴장시킨다.
   */
  public applyCounts(counts: FishCounts, bounds: WorldBounds): void {
    (Object.keys(DEFAULT_FISH_COUNTS) as FishSpecies[]).forEach((species) => {
      const targetCount = clamp(
        Math.round(counts[species] ?? 0),
        0,
        FISH_MAX_COUNTS[species]
      );
      const sameSpecies = this.fishes.filter((f) => f.species === species);
      const active = sameSpecies.filter((f) => !f.leaving);
      const leaving = sameSpecies.filter((f) => f.leaving);

      if (active.length < targetCount) {
        let needed = targetCount - active.length;
        while (needed > 0 && leaving.length > 0) {
          const revived = leaving.pop()!;
          revived.leaving = false;
          needed--;
        }
        for (let i = 0; i < needed; i++) {
          this.fishes.push(this.createFish(species, bounds, true));
        }
      } else if (active.length > targetCount) {
        const excess = active.length - targetCount;
        for (let i = 0; i < excess; i++) {
          const fish = active[active.length - 1 - i];
          fish.leaving = true;
          fish.reactionMode = 'none';
          fish.leaveTargetX =
            fish.x < bounds.width * 0.5 ? -50 : bounds.width + 50;
        }
      }
    });
  }

  public reactToGlassTap(x: number, y: number, bounds: WorldBounds): void {
    const reactionRadius = clamp(
      Math.min(bounds.width, bounds.height) * 0.42,
      210,
      340
    );

    for (const fish of this.fishes) {
      if (fish.leaving) continue;
      const dist = distance(fish.x, fish.y, x, y);
      if (dist > reactionRadius) continue;

      if (fish.personality === 'curious') {
        fish.reactionMode = 'curiousApproach';
        fish.reactionTimer = 3.2 + this.rng() * 1.4;
        fish.reactionTargetX = clamp(
          x + (this.rng() - 0.5) * 44,
          34,
          bounds.width - 34
        );
        fish.reactionTargetY = clamp(
          y + (this.rng() - 0.5) * 36,
          bounds.waterSurfaceY + 28,
          getSubstrateY(fish.x, bounds) - 28
        );
      } else {
        fish.reactionMode = 'shyFlee';
        fish.reactionTimer = 1.6 + this.rng() * 0.9;
        fish.reactionTargetX = x;
        fish.reactionTargetY = y;
      }
    }
  }

  public update(
    dt: number,
    time: number,
    bounds: WorldBounds,
    fluid: FluidSystem,
    food: FoodSystem
  ): void {
    const waterTop = bounds.waterSurfaceY + 20;
    const waterHeight = Math.max(
      120,
      bounds.substrateBaseY - bounds.waterSurfaceY
    );

    // O(N) Boids 이웃 탐색용 균일 공간 격자 갱신
    const gridCols = Math.max(1, Math.ceil(bounds.width / SPATIAL_CELL_SIZE));
    const gridRows = Math.max(1, Math.ceil(bounds.height / SPATIAL_CELL_SIZE));
    const totalCells = gridCols * gridRows;
    while (this.spatialCells.length < totalCells) {
      this.spatialCells.push([]);
    }
    for (let i = 0; i < totalCells; i++) {
      this.spatialCells[i].length = 0;
    }
    for (const fish of this.fishes) {
      if (fish.leaving) continue;
      const cx = clamp(
        Math.floor(fish.x / SPATIAL_CELL_SIZE),
        0,
        gridCols - 1
      );
      const cy = clamp(
        Math.floor(fish.y / SPATIAL_CELL_SIZE),
        0,
        gridRows - 1
      );
      this.spatialCells[cy * gridCols + cx].push(fish);
    }

    for (let idx = this.fishes.length - 1; idx >= 0; idx--) {
      const fish = this.fishes[idx];
      const spec = SPECIES_SPECS[fish.species];

      // 퇴장 및 등장 투명도 보간
      if (fish.leaving) {
        fish.opacity = Math.max(0, fish.opacity - dt * 0.45);
        if (
          fish.opacity <= 0.01 ||
          fish.x < -36 ||
          fish.x > bounds.width + 36
        ) {
          this.fishes.splice(idx, 1);
          continue;
        }
      } else {
        fish.opacity = Math.min(1, fish.opacity + dt * 0.75);
      }

      let steerX = 0;
      let steerY = 0;
      let targetSpeed =
        fish.baseSpeed * (0.9 + 0.16 * Math.sin(time * 0.8 + fish.id * 1.7));

      // 1. 자유 배회(wander) 조향
      fish.wanderTimer -= dt;
      if (fish.wanderTimer <= 0) {
        fish.wanderTimer = 1.4 + this.rng() * 2.4;
        fish.wanderAngle = clamp(
          fish.wanderAngle + (this.rng() - 0.5) * 1.2,
          -0.75,
          0.75
        );
      }
      const wanderHeading = fish.heading + fish.wanderAngle * 0.45;
      steerX += Math.cos(wanderHeading) * 28;
      steerY += Math.sin(wanderHeading) * 16;

      if (fish.species === 'miniTurtle' && !fish.leaving) {
        fish.breathTimer -= dt;
        if (fish.breathTimer <= 0 && !fish.surfacingForAir) {
          fish.surfacingForAir = true;
        }
      }

      // 2. 선호 수심 유지 (미니 거북이 수면 호흡 중일 때는 하강 유도 생략)
      const turtleSurfacing =
        fish.species === 'miniTurtle' && fish.surfacingForAir;
      const minPrefY = waterTop + waterHeight * fish.preferredDepthMin;
      const maxPrefY = Math.min(
        getSubstrateY(fish.x, bounds) - 24,
        waterTop + waterHeight * fish.preferredDepthMax
      );
      if (!turtleSurfacing && fish.y < minPrefY) {
        steerY += (minPrefY - fish.y) * 0.75;
      } else if (fish.y > maxPrefY) {
        steerY -= (fish.y - maxPrefY) * 0.75;
      }

      // 3. 공간 격자 기반 종별 군영(Boids) 또는 영역 분리
      let sepX = 0;
      let sepY = 0;
      let alignX = 0;
      let alignY = 0;
      let cohX = 0;
      let cohY = 0;
      let neighborCount = 0;
      const maxCheckRadius = Math.max(spec.schoolRadius, spec.separationRadius);
      const maxCheckRadiusSq = maxCheckRadius * maxCheckRadius;

      const fcx = clamp(
        Math.floor(fish.x / SPATIAL_CELL_SIZE),
        0,
        gridCols - 1
      );
      const fcy = clamp(
        Math.floor(fish.y / SPATIAL_CELL_SIZE),
        0,
        gridRows - 1
      );
      const minRow = Math.max(0, fcy - 1);
      const maxRow = Math.min(gridRows - 1, fcy + 1);
      const minCol = Math.max(0, fcx - 1);
      const maxCol = Math.min(gridCols - 1, fcx + 1);

      for (let r = minRow; r <= maxRow; r++) {
        const rowOffset = r * gridCols;
        for (let c = minCol; c <= maxCol; c++) {
          const cell = this.spatialCells[rowOffset + c];
          for (let j = 0; j < cell.length; j++) {
            const other = cell[j];
            if (other.id === fish.id) continue;
            const dx = other.x - fish.x;
            const dy = other.y - fish.y;
            const dSq = dx * dx + dy * dy;
            if (dSq <= 0.0001 || dSq > maxCheckRadiusSq) continue;
            const d = Math.sqrt(dSq);

            const sameKind = other.species === fish.species;
            const minGap = sameKind
              ? spec.separationRadius
              : Math.min(spec.separationRadius * 0.78, 48);
            if (d < minGap) {
              const push = (minGap - d) / minGap;
              sepX -= (dx / d) * push * 85;
              sepY -= (dy / d) * push * 65;
            }

            if (sameKind && spec.schoolRadius > 0 && d < spec.schoolRadius) {
              alignX += Math.cos(other.heading);
              alignY += Math.sin(other.heading);
              cohX += other.x;
              cohY += other.y;
              neighborCount++;
            }
          }
        }
      }

      const sepMag = Math.hypot(sepX, sepY);
      if (sepMag > 165) {
        const scale = 165 / sepMag;
        sepX *= scale;
        sepY *= scale;
      }

      steerX += sepX * spec.separationWeight;
      steerY += sepY * spec.separationWeight;

      if (neighborCount > 0) {
        const inv = 1 / neighborCount;
        steerX += alignX * inv * 44 * spec.alignWeight;
        steerY += alignY * inv * 32 * spec.alignWeight;

        const cx = cohX * inv - fish.x;
        const cy = cohY * inv - fish.y;
        steerX += cx * 0.42 * spec.cohesionWeight;
        steerY += cy * 0.35 * spec.cohesionWeight;
      }

      // 4. 유리 두드리기 성격별 반응 / 거북이 호흡 / 먹이 탐색 / 퇴장 조향
      if (fish.leaving) {
        const dirX = fish.leaveTargetX - fish.x;
        steerX = Math.sign(dirX || 1) * 140;
        steerY = 0;
        targetSpeed = fish.baseSpeed * 1.35;
      } else if (fish.reactionMode === 'shyFlee') {
        fish.reactionTimer -= dt;
        const awayX = fish.x - fish.reactionTargetX;
        const awayY = fish.y - fish.reactionTargetY;
        const d = Math.max(1, Math.hypot(awayX, awayY));
        steerX += (awayX / d) * 240;
        steerY += (awayY / d) * 165;
        targetSpeed =
          spec.maxSpeed *
          (0.75 + 0.25 * clamp(fish.reactionTimer / 1.8, 0, 1));
        if (fish.reactionTimer <= 0) {
          fish.reactionMode = 'none';
        }
      } else if (turtleSurfacing) {
        const targetAirY = bounds.waterSurfaceY + 12;
        const dy = targetAirY - fish.y;
        steerX += Math.cos(fish.heading) * 26;
        steerY += clamp(dy * 2.6, -180, 60);
        targetSpeed = fish.baseSpeed * 1.25;
        if (fish.y <= bounds.waterSurfaceY + 18) {
          fish.surfacingForAir = false;
          fish.breathTimer = 24 + this.rng() * 18;
          fluid.addSurfaceImpulse(fish.x, bounds.width, 6.5, 1);
        }
      } else if (
        fish.reactionMode === 'curiousApproach' ||
        fish.reactionMode === 'curiousLinger'
      ) {
        fish.reactionTimer -= dt;
        const dx = fish.reactionTargetX - fish.x;
        const dy = fish.reactionTargetY - fish.y;
        const d = Math.hypot(dx, dy);

        if (fish.reactionMode === 'curiousApproach') {
          steerX += dx * 2.1;
          steerY += dy * 2.1;
          targetSpeed = fish.baseSpeed * 1.28;
          if (d < 54) {
            fish.reactionMode = 'curiousLinger';
            fish.reactionTimer = Math.min(fish.reactionTimer, 2.4);
          }
        } else {
          const orbitAngle = Math.atan2(dy, dx) + 1.15;
          steerX += Math.cos(orbitAngle) * 58 + dx * 0.55;
          steerY += Math.sin(orbitAngle) * 44 + dy * 0.55;
          targetSpeed = spec.minSpeed * 1.15;
        }

        if (fish.reactionTimer <= 0) {
          fish.reactionMode = 'none';
        }
      } else if (this.canEatNow(fish.mealTimes, time)) {
        const foodTarget = this.findNearestFoodTarget(fish, food);
        if (foodTarget) {
          const dx = foodTarget.x - fish.x;
          const dy = foodTarget.y - fish.y;
          const d = Math.hypot(dx, dy);

          if (foodTarget.kind === 'pellet') {
            steerX += dx * 2.6;
            steerY += dy * 2.6;
            targetSpeed = clamp(
              fish.baseSpeed * 1.45,
              spec.minSpeed,
              spec.maxSpeed * 0.92
            );
            if (d < fish.length * 0.34 + 6) {
              if (food.eatPelletBite(foodTarget.id)) {
                this.recordMeal(fish.mealTimes, time);
              }
            }
          } else {
            const stopDist = 26 + fish.length * 0.42;
            const orbitDir = fish.id % 2 === 0 ? 1 : -1;
            if (d > stopDist) {
              steerX += dx * 1.9;
              steerY += dy * 1.9;
              targetSpeed = fish.baseSpeed * 1.18;
            } else {
              const orbit = Math.atan2(dy, dx) + orbitDir * 1.08;
              steerX += Math.cos(orbit) * 44;
              steerY += Math.sin(orbit) * 44;
              targetSpeed = spec.minSpeed * 0.95;
              food.nibbleWafer(foodTarget.id, 0.085 * dt);
              fish.waferNibbleAccum += dt;
              if (fish.waferNibbleAccum >= 4.0) {
                fish.waferNibbleAccum = 0;
                this.recordMeal(fish.mealTimes, time);
              }
            }
          }
        }
      }

      // 5. 수조 유리벽 및 수면/바닥 부드러운 회피
      const marginX = clamp(
        bounds.width * 0.075,
        Math.min(36, bounds.width * 0.16),
        76
      );
      const localBottom = getSubstrateY(fish.x, bounds) - 24;
      const surfaceGuardY = turtleSurfacing
        ? bounds.waterSurfaceY + 11
        : waterTop + 8;
      if (!fish.leaving) {
        if (fish.x < marginX) {
          steerX += ((marginX - fish.x) / marginX) * 190;
        } else if (fish.x > bounds.width - marginX) {
          steerX -= ((fish.x - (bounds.width - marginX)) / marginX) * 190;
        }
      }
      if (fish.y < surfaceGuardY) {
        steerY += (surfaceGuardY - fish.y) * 5.2;
      } else if (fish.y > localBottom) {
        steerY -= (fish.y - localBottom) * 5.2;
      }

      // 6. 방향 및 속도 보간
      const desiredHeading = Math.atan2(steerY, steerX);
      const diff = angleDiff(fish.heading, desiredHeading);
      const maxTurn = spec.turnSpeed * dt;
      const appliedTurn = clamp(diff, -maxTurn, maxTurn);
      fish.turnRate = appliedTurn / Math.max(dt, 0.001);
      fish.heading = normalizeAngle(fish.heading + appliedTurn);

      const turnPenalty = 1 - clamp(Math.abs(diff) / Math.PI, 0, 0.45);
      const smoothedTargetSpeed = clamp(
        targetSpeed * turnPenalty,
        spec.minSpeed,
        spec.maxSpeed
      );
      fish.speed = lerp(
        fish.speed,
        smoothedTargetSpeed,
        clamp(dt * 2.8, 0, 1)
      );

      const current = fluid.getCurrentAt(fish.x, fish.y, time, bounds);
      fish.vx = Math.cos(fish.heading) * fish.speed + current.vx * 0.18;
      fish.vy = Math.sin(fish.heading) * fish.speed + current.vy * 0.14;

      fish.x += fish.vx * dt;
      fish.y += fish.vy * dt;

      if (!fish.leaving) {
        fish.x = clamp(fish.x, 12, Math.max(20, bounds.width - 12));
      }
      const clampedBottom =
        getSubstrateY(clamp(fish.x, 0, bounds.width), bounds) - 18;
      fish.y = clamp(
        fish.y,
        turtleSurfacing
          ? bounds.waterSurfaceY + 10
          : bounds.waterSurfaceY + 14,
        Math.max(bounds.waterSurfaceY + 24, clampedBottom)
      );

      // 7. 척추 체인 추적 및 유영 파동 업데이트
      this.updateSpine(fish, dt);
    }
  }

  public clampToBounds(bounds: WorldBounds): void {
    for (const fish of this.fishes) {
      if (fish.leaving) continue;
      const oldX = fish.x;
      const oldY = fish.y;
      const newX = clamp(fish.x, 16, Math.max(24, bounds.width - 16));
      const bottom = getSubstrateY(newX, bounds) - 20;
      const newY = clamp(
        fish.y,
        bounds.waterSurfaceY + 16,
        Math.max(bounds.waterSurfaceY + 26, bottom)
      );

      const dx = newX - oldX;
      const dy = newY - oldY;
      fish.x = newX;
      fish.y = newY;
      for (const seg of fish.segments) {
        seg.x += dx;
        seg.y += dy;
      }
    }
  }

  private updateSpine(fish: FishEntity, dt: number): void {
    const speedRatio = clamp(fish.speed / Math.max(1, fish.baseSpeed), 0.35, 2.2);
    const turnEffort = clamp(Math.abs(fish.turnRate) * 0.35, 0, 1.4);
    fish.swimPhase += dt * (2.6 + speedRatio * 3.8 + turnEffort * 2.2);

    const head = fish.segments[0];
    head.x = fish.x;
    head.y = fish.y;
    head.angle = fish.heading;

    const baseAmp =
      fish.species === 'miniTurtle'
        ? 0.018
        : fish.species === 'angelfish' || fish.species === 'discus'
          ? 0.055
          : fish.species === 'yellowTang' || fish.species === 'butterflyfish'
            ? 0.068
            : fish.species === 'betta'
              ? 0.12
              : fish.species === 'guppy'
                ? 0.11
                : fish.species === 'rainbowfish'
                  ? 0.092
                  : fish.species === 'hastatus'
                    ? 0.09
                    : fish.species === 'glowTetra' ||
                        fish.species === 'blueTang' ||
                        fish.species === 'clownfish'
                      ? 0.085
                      : 0.095;

    for (let i = 1; i < fish.segments.length; i++) {
      const prev = fish.segments[i - 1];
      const seg = fish.segments[i];

      const dx = seg.x - prev.x;
      const dy = seg.y - prev.y;
      let linkAngle = Math.atan2(dy, dx);

      const tailFactor = i / (fish.segments.length - 1);
      const wave =
        Math.sin(fish.swimPhase - i * 0.72) *
        baseAmp *
        (0.35 + tailFactor * 0.95) *
        (0.55 + speedRatio * 0.55);

      const targetBackAngle = normalizeAngle(prev.angle + Math.PI + wave);
      const diff = angleDiff(linkAngle, targetBackAngle);
      linkAngle = normalizeAngle(
        linkAngle + diff * clamp(dt * 18, 0.25, 0.85)
      );

      seg.x = prev.x + Math.cos(linkAngle) * fish.segmentSpacing;
      seg.y = prev.y + Math.sin(linkAngle) * fish.segmentSpacing;
      seg.angle = normalizeAngle(linkAngle + Math.PI);
    }
  }

  private findNearestFoodTarget(
    fish: FishEntity,
    food: FoodSystem
  ): { kind: 'pellet' | 'wafer'; id: number; x: number; y: number } | null {
    let bestDist = 330;
    let target: {
      kind: 'pellet' | 'wafer';
      id: number;
      x: number;
      y: number;
    } | null = null;

    for (const p of food.pellets) {
      const d = distance(fish.x, fish.y, p.x, p.y) + (p.settled ? 65 : 0);
      if (d < bestDist) {
        bestDist = d;
        target = { kind: 'pellet', id: p.id, x: p.x, y: p.y };
      }
    }

    let bestWaferDist = 250;
    for (const w of food.wafers) {
      const d = distance(fish.x, fish.y, w.x, w.y);
      if (d < bestWaferDist && d < bestDist) {
        bestWaferDist = d;
        bestDist = d;
        target = { kind: 'wafer', id: w.id, x: w.x, y: w.y };
      }
    }

    return target;
  }

  private createFish(
    species: FishSpecies,
    bounds: WorldBounds,
    spawnAtEdge: boolean
  ): FishEntity {
    const spec = SPECIES_SPECS[species];
    const fromLeft = this.rng() < 0.5;
    const x = spawnAtEdge
      ? fromLeft
        ? 18
        : bounds.width - 18
      : (0.14 + this.rng() * 0.72) * bounds.width;

    const waterTop = bounds.waterSurfaceY + 22;
    const waterDepth = Math.max(
      100,
      bounds.substrateBaseY - bounds.waterSurfaceY
    );
    const minY = waterTop + waterDepth * spec.depthMin;
    const maxY = Math.min(
      getSubstrateY(x, bounds) - 24,
      waterTop + waterDepth * spec.depthMax
    );
    const y = lerp(minY, Math.max(minY + 12, maxY), this.rng());

    const heading = spawnAtEdge
      ? fromLeft
        ? (this.rng() - 0.5) * 0.35
        : Math.PI + (this.rng() - 0.5) * 0.35
      : fromLeft
        ? (this.rng() - 0.5) * 0.7
        : Math.PI + (this.rng() - 0.5) * 0.7;

    const sizeScale = 0.92 + this.rng() * 0.16;
    const baseSegmentSpacing =
      (spec.length / Math.max(1, spec.segmentCount - 1)) * sizeScale;
    const baseLength = spec.length * sizeScale;
    const baseBodyHeight = spec.bodyHeight * sizeScale;
    const scale = this.creatureScale;

    const segments: SpineSegment[] = [];
    for (let i = 0; i < spec.segmentCount; i++) {
      segments.push({
        x: x - Math.cos(heading) * baseSegmentSpacing * scale * i,
        y: y - Math.sin(heading) * baseSegmentSpacing * scale * i,
        angle: heading,
      });
    }

    let variant = Math.floor(this.rng() * 3);
    let primaryColor = '#2e9ee6';
    let secondaryColor = '#e63a35';
    let finColor = '#93d8f2';

    if (species === 'guppy') {
      const p = GUPPY_PALETTES[variant % GUPPY_PALETTES.length];
      primaryColor = p.primary;
      secondaryColor = p.secondary;
      finColor = p.fin;
    } else if (species === 'angelfish') {
      const p = ANGEL_PALETTES[variant % ANGEL_PALETTES.length];
      primaryColor = p.primary;
      secondaryColor = p.secondary;
      finColor = p.fin;
    } else if (species === 'betta') {
      const p = BETTA_PALETTES[variant % BETTA_PALETTES.length];
      primaryColor = p.primary;
      secondaryColor = p.secondary;
      finColor = p.fin;
    } else if (species === 'hastatus') {
      primaryColor = '#cfd8d2';
      secondaryColor = '#182026';
      finColor = '#dfe8e2';
    } else if (species === 'glowTetra') {
      variant = this.glowColorCursor++ % GLOW_TETRA_PALETTES.length;
      const p = GLOW_TETRA_PALETTES[variant];
      primaryColor = p.primary;
      secondaryColor = p.secondary;
      finColor = p.fin;
    } else if (species === 'discus') {
      const p = DISCUS_PALETTES[variant % DISCUS_PALETTES.length];
      primaryColor = p.primary;
      secondaryColor = p.secondary;
      finColor = p.fin;
    } else if (species === 'rasbora') {
      primaryColor = '#e2885c';
      secondaryColor = '#1c2430';
      finColor = '#f4b078';
    } else if (species === 'rummyNose') {
      primaryColor = '#dce6e8';
      secondaryColor = '#e83d38';
      finColor = '#cddae0';
    } else if (species === 'rainbowfish') {
      const p = RAINBOW_PALETTES[variant % RAINBOW_PALETTES.length];
      primaryColor = p.primary;
      secondaryColor = p.secondary;
      finColor = p.fin;
    } else if (species === 'clownfish') {
      primaryColor = '#f56e28';
      secondaryColor = '#f8fafc';
      finColor = '#ff9648';
    } else if (species === 'blueTang') {
      primaryColor = '#2062d8';
      secondaryColor = '#161c28';
      finColor = '#f6d232';
    } else if (species === 'yellowTang') {
      primaryColor = '#f6d42e';
      secondaryColor = '#f0b818';
      finColor = '#ffe868';
    } else if (species === 'butterflyfish') {
      const p = BUTTERFLY_PALETTES[variant % BUTTERFLY_PALETTES.length];
      primaryColor = p.primary;
      secondaryColor = p.secondary;
      finColor = p.fin;
    } else if (species === 'miniTurtle') {
      primaryColor = '#567844';
      secondaryColor = '#c8b878';
      finColor = '#6f9256';
    }

    const personality: FishPersonality =
      this.rng() < spec.curiousChance ? 'curious' : 'shy';

    return {
      id: this.nextId++,
      species,
      personality,
      x,
      y,
      vx: Math.cos(heading) * spec.baseSpeed,
      vy: Math.sin(heading) * spec.baseSpeed,
      heading: normalizeAngle(heading),
      speed: spec.baseSpeed * (0.85 + this.rng() * 0.25),
      baseSpeed: spec.baseSpeed * (0.92 + this.rng() * 0.16),
      length: baseLength * scale,
      bodyHeight: baseBodyHeight * scale,
      segmentCount: spec.segmentCount,
      segmentSpacing: baseSegmentSpacing * scale,
      baseLength,
      baseBodyHeight,
      baseSegmentSpacing,
      segments,
      swimPhase: this.rng() * Math.PI * 2,
      turnRate: 0,
      wanderAngle: 0,
      wanderTimer: 0.8 + this.rng() * 2.0,
      preferredDepthMin: spec.depthMin,
      preferredDepthMax: spec.depthMax,
      variant,
      primaryColor,
      secondaryColor,
      finColor,
      reactionMode: 'none',
      reactionTimer: 0,
      reactionTargetX: x,
      reactionTargetY: y,
      opacity: spawnAtEdge ? 0.05 : 1.0,
      leaving: false,
      leaveTargetX: x,
      mealTimes: [],
      waferNibbleAccum: 0,
      breathTimer: species === 'miniTurtle' ? 16 + this.rng() * 20 : 9999,
      surfacingForAir: false,
    };
  }
}
