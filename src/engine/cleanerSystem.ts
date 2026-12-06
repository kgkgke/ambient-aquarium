import { clamp, createSeededRng, distance, lerp } from './math';
import { getSubstrateY } from './layoutSystem';
import type { FoodSystem } from './foodSystem';
import type {
  CleanerEntity,
  DecorPiece,
  RootedPlant,
  WorldBounds,
} from '../types/aquarium';

/**
 * 구역이 분리된 청소 생물(코리도라스, 안시 플레코, 달팽이, 새우)의 움직임을 관리한다.
 */
export class CleanerSystem {
  public readonly cleaners: CleanerEntity[] = [];

  private nextId = 1;
  private readonly rng = createSeededRng(55109);

  public init(bounds: WorldBounds, plants: RootedPlant[], decor: DecorPiece[]): void {
    this.cleaners.length = 0;

    // 1. 코리도라스 3마리 — 모래 바닥 구역
    for (let i = 0; i < 3; i++) {
      const x = (0.2 + i * 0.28 + (this.rng() - 0.5) * 0.08) * bounds.width;
      const y = getSubstrateY(x, bounds) - 9;
      this.cleaners.push({
        id: this.nextId++,
        kind: 'corydoras',
        x,
        y,
        vx: (this.rng() < 0.5 ? -1 : 1) * (18 + this.rng() * 8),
        vy: 0,
        heading: 0,
        facing: this.rng() < 0.5 ? 1 : -1,
        size: 27 + this.rng() * 4,
        variant: i % 2,
        zone: 'bottom',
        stateTimer: 2 + this.rng() * 3,
        resting: false,
        hopVy: 0,
        isHopping: false,
        anchorIndex: 0,
        anchorRatio: 0,
        phase: this.rng() * Math.PI * 2,
      });
    }

    // 2. 안시 플레코 2마리 — 유리벽 / 유목 구역
    for (let i = 0; i < 2; i++) {
      const onGlass = i === 0;
      const x = onGlass ? (this.rng() < 0.5 ? 24 : bounds.width - 24) : 0.25 * bounds.width;
      const y = bounds.waterSurfaceY + (bounds.substrateBaseY - bounds.waterSurfaceY) * (0.45 + i * 0.22);
      this.cleaners.push({
        id: this.nextId++,
        kind: 'pleco',
        x,
        y,
        vx: 0,
        vy: -8,
        heading: -Math.PI * 0.5,
        facing: 1,
        size: 40 + this.rng() * 6,
        variant: i,
        zone: onGlass ? 'glass' : 'decor',
        stateTimer: 2.5 + this.rng() * 3.5,
        resting: i === 1,
        hopVy: 0,
        isHopping: false,
        anchorIndex: i,
        anchorRatio: 0.5,
        phase: this.rng() * Math.PI * 2,
      });
    }

    // 3. 달팽이(다슬기) 3마리 — 바닥 모래 / 강돌 표면에만 밀착해 천천히 이동
    const stones = decor.filter((d) => d.kind === 'stone');
    const snailZones: Array<'bottom' | 'decor'> = ['bottom', 'decor', 'bottom'];
    const bottomXs = [0.28 * bounds.width, 0.5 * bounds.width, 0.76 * bounds.width];
    for (let i = 0; i < 3; i++) {
      const requestedZone = snailZones[i];
      const size = 13 + this.rng() * 3;
      const anchorIndex = stones.length > 0 ? 2 % stones.length : 0;
      const anchorRatio = 0.35 + i * 0.15;
      const hasStone = requestedZone === 'decor' && Boolean(stones[anchorIndex]);
      const zone: 'bottom' | 'decor' = hasStone ? 'decor' : 'bottom';
      let x = bottomXs[i];
      let y = getSubstrateY(x, bounds) - size * 0.28;

      if (hasStone) {
        const pos = this.getSnailStonePosition(stones[anchorIndex], anchorRatio, size, bounds);
        x = pos.x;
        y = pos.y;
      }

      this.cleaners.push({
        id: this.nextId++,
        kind: 'snail',
        x,
        y,
        vx: 5,
        vy: 0,
        heading: 0,
        facing: i % 2 === 0 ? 1 : -1,
        size,
        variant: i,
        zone,
        stateTimer: 4 + this.rng() * 6,
        resting: false,
        hopVy: 0,
        isHopping: false,
        anchorIndex,
        anchorRatio,
        phase: this.rng() * Math.PI * 2,
      });
    }

    // 4. 새우 5마리 — 바닥과 수초 사이를 기어다니며 가볍게 폴짝 뛰어오름
    for (let i = 0; i < 5; i++) {
      const onPlant = i % 2 === 1 && plants.length > 0;
      const plantIdx = plants.length > 0 ? (i * 2) % plants.length : 0;
      const x = onPlant
        ? plants[plantIdx].x
        : (0.18 + i * 0.16) * bounds.width;
      const y = getSubstrateY(x, bounds) - 6;
      this.cleaners.push({
        id: this.nextId++,
        kind: 'shrimp',
        x,
        y,
        vx: (this.rng() < 0.5 ? -1 : 1) * 14,
        vy: 0,
        heading: 0,
        facing: this.rng() < 0.5 ? 1 : -1,
        size: 16 + this.rng() * 3,
        variant: i % 3,
        zone: onPlant ? 'plant' : 'bottom',
        stateTimer: 1.5 + this.rng() * 2.5,
        resting: false,
        hopVy: 0,
        isHopping: false,
        anchorIndex: plantIdx,
        anchorRatio: 0.25 + this.rng() * 0.4,
        phase: this.rng() * Math.PI * 2,
      });
    }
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
        this.updateCorydoras(c, dt, bounds, food);
      } else if (c.kind === 'pleco') {
        this.updatePleco(c, dt, time, bounds, decor, food);
      } else if (c.kind === 'snail') {
        this.updateSnail(c, dt, bounds, decor, food);
      } else {
        this.updateShrimp(c, dt, bounds, plants, food);
      }
    }
  }

  public clampToBounds(bounds: WorldBounds, decor: DecorPiece[] = []): void {
    const stones = decor.filter((d) => d.kind === 'stone');
    for (const c of this.cleaners) {
      c.x = clamp(c.x, 14, Math.max(22, bounds.width - 14));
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
      const bottom = getSubstrateY(c.x, bounds) - 6;
      c.y = clamp(c.y, bounds.waterSurfaceY + 18, Math.max(bounds.waterSurfaceY + 26, bottom));
    }
  }

  private updateCorydoras(
    c: CleanerEntity,
    dt: number,
    bounds: WorldBounds,
    food: FoodSystem
  ): void {
    // 바닥 근처 먹이 또는 태블릿 탐색
    let targetX: number | null = null;
    let targetY: number | null = null;
    let eatPelletId: number | null = null;
    let nibbleWaferId: number | null = null;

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

    if (eatPelletId !== null) {
      food.removePelletById(eatPelletId);
    }
    if (nibbleWaferId !== null) {
      food.nibbleWafer(nibbleWaferId, 0.095 * dt);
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
    // 벽면 태블릿 먹이가 있으면 적극 이동
    if (food.wafers.length > 0) {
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
        const targetY = targetWood.y - targetWood.height * (0.28 + Math.sin(c.anchorRatio * Math.PI) * 0.25);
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

    // 유리벽 부착 천천히 이동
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
    bounds: WorldBounds,
    decor: DecorPiece[],
    food: FoodSystem
  ): void {
    // 달팽이는 매우 느린 속도(6.5px/s)로 바닥 모래 또는 강돌 표면에 밀착해 이동 (공중 부유 금지)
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

    // 바닥 근처에 놓인 태블릿 먹이에만 바닥을 따라 수평 접근
    if (c.zone === 'bottom' && food.wafers.length > 0) {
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
        }
        c.y = getSubstrateY(c.x, bounds) - footOffset;
        return;
      }
    }

    // 바닥 이동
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
    bounds: WorldBounds,
    plants: RootedPlant[],
    food: FoodSystem
  ): void {
    // 1. 도약(hop) 중일 때 중력 적용
    if (c.isHopping) {
      c.hopVy += 92 * dt;
      c.x += c.vx * dt;
      c.y += c.hopVy * dt;
      c.x = clamp(c.x, 18, bounds.width - 18);

      const minWaterY = bounds.waterSurfaceY + 28;
      if (c.y < minWaterY) {
        c.y = minWaterY;
        c.hopVy = Math.max(0, c.hopVy);
      }

      const groundY = getSubstrateY(c.x, bounds) - 5;
      if (c.y >= groundY) {
        c.y = groundY;
        c.isHopping = false;
        c.hopVy = 0;
        c.zone = 'bottom';
      }
      return;
    }

    // 2. 가까운 먹이(알갱이 / 태블릿) 탐색
    let targetX: number | null = null;
    let targetY: number | null = null;
    let bestDist = 200;

    for (const p of food.pellets) {
      const d = distance(c.x, c.y, p.x, p.y);
      if (d < bestDist && p.y > bounds.substrateBaseY - 120) {
        bestDist = d;
        targetX = p.x;
        targetY = p.y;
        if (d < 13) {
          food.removePelletById(p.id);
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
          c.vx = 0;
          return;
        }
      }
    }

    if (targetX !== null && targetY !== null) {
      c.zone = 'bottom';
      const dx = targetX - c.x;
      const dy = targetY - c.y;
      const d = Math.max(1, Math.hypot(dx, dy));
      c.vx = (dx / d) * 24;
      c.vy = (dy / d) * 20;
      c.x += c.vx * dt;
      c.y = clamp(c.y + c.vy * dt, bounds.waterSurfaceY + 40, getSubstrateY(c.x, bounds) - 5);
      if (Math.abs(c.vx) > 1) c.facing = c.vx >= 0 ? 1 : -1;
      return;
    }

    // 3. 가끔 가볍게 폴짝 뛰어오르기
    c.stateTimer -= dt;
    if (c.stateTimer <= 0) {
      c.stateTimer = 2.2 + this.rng() * 4.0;
      const roll = this.rng();
      if (roll < 0.34) {
        c.isHopping = true;
        c.hopVy = -(40 + this.rng() * 28);
        c.facing = this.rng() < 0.5 ? 1 : -1;
        c.vx = c.facing * (18 + this.rng() * 14);
        return;
      } else if (roll < 0.65 && plants.length > 0) {
        c.zone = 'plant';
        c.anchorIndex = Math.floor(this.rng() * plants.length);
        c.anchorRatio = 0.25 + this.rng() * 0.45;
      } else {
        c.zone = 'bottom';
        c.facing = this.rng() < 0.5 ? 1 : -1;
      }
    }

    // 4. 수초 줄기 또는 모래 바닥 위 기어다니기
    if (c.zone === 'plant' && plants[c.anchorIndex]) {
      const plant = plants[c.anchorIndex];
      const waterDepth = Math.max(120, bounds.substrateBaseY - bounds.waterSurfaceY);
      const climbHeight = waterDepth * plant.heightRatio * c.anchorRatio;
      const blade = plant.blades[0];
      const swayX = blade ? Math.sin(blade.angles[0] || 0) * climbHeight * 0.7 : 0;
      c.x = clamp(
        lerp(c.x, plant.x + swayX, clamp(dt * 2.5, 0, 1)),
        18,
        Math.max(24, bounds.width - 18)
      );
      const targetY = clamp(
        plant.baseY - climbHeight,
        bounds.waterSurfaceY + 28,
        getSubstrateY(c.x, bounds) - 5
      );
      c.y = lerp(c.y, targetY, clamp(dt * 2.5, 0, 1));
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
      c.y = getSubstrateY(c.x, bounds) - 5;
    }
  }
}
