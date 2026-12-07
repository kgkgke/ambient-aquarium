import { clamp, createSeededRng } from './math';
import type { FluidSystem } from './fluidSystem';
import type { FountainState, WorldBounds } from '../types/aquarium';

const MAX_FOUNTAIN_DROPLETS = 75;

/**
 * 상단 공기층으로 물을 쏘아 올려 수면 물방울과 잔물결을 만드는 상단 소형 분수 시스템.
 */
export class FountainSystem {
  public readonly state: FountainState = {
    u: 0.16,
    x: 160,
    nozzleY: 72,
    splashX: 210,
    droplets: [],
  };

  private nextId = 1;
  private emitTimer = 0;
  private rippleThrottle = 0;
  private readonly rng = createSeededRng(84215);

  public init(bounds: WorldBounds): void {
    this.state.droplets.length = 0;
    this.syncLayout(bounds);
  }

  public syncLayout(bounds: WorldBounds, prevBounds?: WorldBounds): void {
    const oldX = this.state.x;
    const oldY = this.state.nozzleY;
    this.state.x = Math.round(clamp(bounds.width * this.state.u, 48, bounds.width * 0.3));
    this.state.nozzleY = bounds.waterSurfaceY + 2;
    const arcReach = clamp(bounds.width * 0.055, 34, 68);
    this.state.splashX = this.state.x + arcReach;

    const dx = prevBounds ? this.state.x - oldX : 0;
    const dy = prevBounds ? this.state.nozzleY - oldY : 0;
    for (const d of this.state.droplets) {
      d.x = clamp(d.x + dx, 8, Math.max(14, bounds.width - 8));
      d.y = clamp(d.y + dy, 4, bounds.waterSurfaceY + 10);
    }
  }

  public update(dt: number, bounds: WorldBounds, fluid: FluidSystem): void {
    const surfaceBaseY = bounds.waterSurfaceY;
    const gravity = clamp(surfaceBaseY * 6.2, 240, 520);
    const targetArcHeight = clamp(surfaceBaseY * 0.68, 22, surfaceBaseY - 8);
    const baseUpVy = -Math.sqrt(2 * gravity * targetArcHeight);
    const arcReach = clamp(bounds.width * 0.055, 34, 68);
    const flightTime = (2 * Math.abs(baseUpVy)) / Math.max(1, gravity);
    const baseVx = arcReach / Math.max(0.15, flightTime);

    this.state.nozzleY = surfaceBaseY + fluid.getSurfaceOffset(this.state.x, bounds.width) * 0.5;
    this.state.splashX = this.state.x + arcReach;

    // 분수 물방울 주기적 분사
    this.emitTimer -= dt;
    if (this.emitTimer <= 0 && this.state.droplets.length < MAX_FOUNTAIN_DROPLETS) {
      this.emitTimer = 0.036 + this.rng() * 0.025;
      const spreadVx = baseVx * (0.82 + this.rng() * 0.36);
      const spreadVy = baseUpVy * (0.9 + this.rng() * 0.18);
      this.state.droplets.push({
        id: this.nextId++,
        x: this.state.x + (this.rng() - 0.5) * 3,
        y: this.state.nozzleY - 3,
        vx: spreadVx,
        vy: spreadVy,
        radius: 1.5 + this.rng() * 1.4,
        isSplash: false,
        alpha: 0.78 + this.rng() * 0.2,
      });
    }

    this.rippleThrottle = Math.max(0, this.rippleThrottle - dt);

    for (let i = this.state.droplets.length - 1; i >= 0; i--) {
      const d = this.state.droplets[i];
      d.vy += gravity * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;

      if (d.y < 3) {
        d.y = 3;
        d.vy = Math.abs(d.vy) * 0.25;
      }

      const localSurfaceY = surfaceBaseY + fluid.getSurfaceOffset(d.x, bounds.width);
      if (d.vy > 0 && d.y >= localSurfaceY) {
        if (!d.isSplash) {
          fluid.addSurfaceImpulse(d.x, bounds.width, 4.2, 1);

          if (this.rippleThrottle <= 0 && fluid.ripples.length < 10) {
            this.rippleThrottle = 0.18;
            fluid.addGlassRipple(d.x, localSurfaceY + 1, bounds, true);
          }

          // 수면 충돌 시 작은 물보라 입자 1개 생성
          if (this.rng() < 0.45 && this.state.droplets.length < MAX_FOUNTAIN_DROPLETS) {
            this.state.droplets.push({
              id: this.nextId++,
              x: d.x,
              y: localSurfaceY - 1,
              vx: (this.rng() - 0.35) * 34,
              vy: -(24 + this.rng() * 30),
              radius: 1.0 + this.rng() * 0.8,
              isSplash: true,
              alpha: 0.65,
            });
          }

          // 가끔 수면 바로 아래로 작은 미세 기포 유입
          if (this.rng() < 0.14 && fluid.bubbles.length < 36) {
            fluid.spawnBubble(
              d.x + (this.rng() - 0.5) * 10,
              localSurfaceY + 8,
              1.5 + this.rng() * 1.3,
              true
            );
          }
        }
        this.state.droplets.splice(i, 1);
      }
    }
  }
}
