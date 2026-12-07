import { clamp, createSeededRng } from './math';
import {
  getSubstrateY,
  remapCoordinateX,
  remapWaterCoordinateY,
} from './layoutSystem';
import type { FluidSystem } from './fluidSystem';
import type { PelletFood, WaferFood, WorldBounds } from '../types/aquarium';

export const MAX_PELLETS = 50;
export const MAX_WAFERS = 5;
export const WAFER_CAPACITY_SCALE = 3.0;

/**
 * 알갱이 먹이(최대 50개, 2회분)와 벽면 태블릿 먹이(최대 5개, 3배 용량)의 생성, 침강 및 제한을 관리한다.
 */
export class FoodSystem {
  public readonly pellets: PelletFood[] = [];
  public readonly wafers: WaferFood[] = [];

  private nextId = 1;
  private readonly rng = createSeededRng(91823);

  /**
   * 수면선에서 알갱이 먹이를 투하한다. 50개 초과 시 가장 오래된 먹이를 제거한다.
   */
  public addPellet(x: number, bounds: WorldBounds, fluid: FluidSystem): PelletFood {
    const safeX = clamp(x + (this.rng() - 0.5) * 14, 16, Math.max(24, bounds.width - 16));
    const surfaceY = bounds.waterSurfaceY + fluid.getSurfaceOffset(safeX, bounds.width);

    if (this.pellets.length >= MAX_PELLETS) {
      this.pellets.shift();
    }

    const pellet: PelletFood = {
      id: this.nextId++,
      x: safeX,
      y: surfaceY + 2,
      vx: (this.rng() - 0.5) * 12,
      vy: 18 + this.rng() * 14,
      radius: 3.4 + this.rng() * 1.2,
      phase: this.rng() * Math.PI * 2,
      settled: false,
      age: 0,
      bitesLeft: 2,
      maxBites: 2,
    };

    this.pellets.push(pellet);
    fluid.addSurfaceImpulse(safeX, bounds.width, 9.5, 1);
    fluid.addGlassRipple(safeX, surfaceY + 4, bounds, true);
    return pellet;
  }

  /**
   * 탭한 지점의 유리벽에 둥근 태블릿 먹이를 부착한다. 5개 초과 시 가장 오래된 태블릿을 제거한다.
   */
  public addWafer(x: number, y: number, bounds: WorldBounds, fluid: FluidSystem): WaferFood {
    const safeX = clamp(x, 26, Math.max(32, bounds.width - 26));
    const groundY = getSubstrateY(safeX, bounds);
    const safeY = clamp(y, bounds.waterSurfaceY + 22, Math.max(bounds.waterSurfaceY + 30, groundY - 14));

    if (this.wafers.length >= MAX_WAFERS) {
      this.wafers.shift();
    }

    const wafer: WaferFood = {
      id: this.nextId++,
      x: safeX,
      y: safeY,
      amount: 1.0,
      maxRadius: 13.0,
      nibblers: 0,
      age: 0,
      crumbPhase: this.rng() * Math.PI * 2,
    };

    this.wafers.push(wafer);
    fluid.addGlassRipple(safeX, safeY, bounds, true);
    return wafer;
  }

  public removePelletById(id: number): void {
    const idx = this.pellets.findIndex((p) => p.id === id);
    if (idx !== -1) {
      this.pellets.splice(idx, 1);
    }
  }

  /** 알갱이 먹이를 한 입씩 소비하고, 모두 먹히면 목록에서 제거한다. */
  public eatPelletBite(id: number): boolean {
    const idx = this.pellets.findIndex((p) => p.id === id);
    if (idx === -1) return false;
    const p = this.pellets[idx];
    p.bitesLeft -= 1;
    if (p.bitesLeft <= 0) {
      this.pellets.splice(idx, 1);
    } else {
      p.radius = Math.max(2.3, p.radius * 0.78);
    }
    return true;
  }

  public nibbleWafer(waferId: number, amount: number): void {
    const idx = this.wafers.findIndex((w) => w.id === waferId);
    if (idx === -1) return;
    this.wafers[idx].amount -= amount / WAFER_CAPACITY_SCALE;
    this.wafers[idx].nibblers += 1;
    if (this.wafers[idx].amount <= 0.03) {
      this.wafers.splice(idx, 1);
    }
  }

  public update(dt: number, time: number, bounds: WorldBounds, fluid: FluidSystem): void {
    for (let i = this.pellets.length - 1; i >= 0; i--) {
      const p = this.pellets[i];
      p.age += dt;
      const groundY = getSubstrateY(p.x, bounds) - p.radius;

      if (!p.settled) {
        const current = fluid.getCurrentAt(p.x, p.y, time, bounds);
        const sway = Math.sin(time * 2.2 + p.phase) * 8;
        p.vx = p.vx * (1 - clamp(dt * 2.5, 0, 1)) + (current.vx * 0.45 + sway) * clamp(dt * 2.5, 0, 1);
        p.vy = clamp(p.vy + 14 * dt, 10, 34);
        p.x = clamp(p.x + p.vx * dt, 14, bounds.width - 14);
        p.y += p.vy * dt;

        if (p.y >= groundY) {
          p.y = groundY;
          p.vx = 0;
          p.vy = 0;
          p.settled = true;
        }
      } else {
        p.y = groundY;
      }

      // 바닥에 오래 남아 물에 녹아 자연스럽게 사라지도록 처리 (최대 90초)
      if (p.age > 90) {
        this.pellets.splice(i, 1);
      }
    }

    for (let i = this.wafers.length - 1; i >= 0; i--) {
      const w = this.wafers[i];
      w.age += dt;
      w.nibblers = 0;
      if (w.amount <= 0.03) {
        this.wafers.splice(i, 1);
      }
    }
  }

  public clampToBounds(bounds: WorldBounds): void {
    for (const p of this.pellets) {
      p.x = clamp(p.x, 14, Math.max(20, bounds.width - 14));
      const groundY = getSubstrateY(p.x, bounds) - p.radius;
      p.y = clamp(p.y, bounds.waterSurfaceY + 2, groundY);
    }

    for (const w of this.wafers) {
      w.x = clamp(w.x, 26, Math.max(32, bounds.width - 26));
      const groundY = getSubstrateY(w.x, bounds) - 14;
      w.y = clamp(w.y, bounds.waterSurfaceY + 22, Math.max(bounds.waterSurfaceY + 30, groundY));
    }
  }

  public rescaleToBounds(prevBounds: WorldBounds, nextBounds: WorldBounds): void {
    for (const p of this.pellets) {
      p.x = remapCoordinateX(p.x, prevBounds, nextBounds, 14);
      const groundY = getSubstrateY(p.x, nextBounds) - p.radius;
      if (p.settled) {
        p.y = groundY;
      } else {
        p.y = remapWaterCoordinateY(p.y, p.x, prevBounds, nextBounds, 2, p.radius);
      }
    }

    for (const w of this.wafers) {
      w.x = remapCoordinateX(w.x, prevBounds, nextBounds, 26);
      w.y = remapWaterCoordinateY(w.y, w.x, prevBounds, nextBounds, 22, 14);
    }
  }
}
