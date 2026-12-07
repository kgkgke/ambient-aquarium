import { clamp, createSeededRng, lerp } from './math';
import {
  getSubstrateY,
  remapCoordinateX,
  remapWaterCoordinateY,
} from './layoutSystem';
import type {
  AmbientBubble,
  DecorPiece,
  GlassRipple,
  WorldBounds,
} from '../types/aquarium';

const WAVE_NODE_COUNT = 72;

/**
 * 수면 파동, 완만한 수류 벡터, 유리 파문 및 자연 기포를 관리하는 유체 시스템.
 */
export class FluidSystem {
  public readonly surfaceHeights = new Float32Array(WAVE_NODE_COUNT);
  private readonly surfaceVelocities = new Float32Array(WAVE_NODE_COUNT);

  public readonly ripples: GlassRipple[] = [];
  public readonly bubbles: AmbientBubble[] = [];

  private nextId = 1;
  private bubbleSpawnTimer = 0.6;
  private ambientWaveTimer = 0;
  private onBubbleSurfacePop: ((radius: number) => void) | null = null;
  private readonly rng = createSeededRng(20260401);

  public setOnBubbleSurfacePop(cb: ((radius: number) => void) | null): void {
    this.onBubbleSurfacePop = cb;
  }

  public addSurfaceImpulse(x: number, width: number, impulse: number, spread = 2): void {
    if (width <= 0) return;
    const centerIdx = Math.round(clamp(x / width, 0, 1) * (WAVE_NODE_COUNT - 1));
    for (let offset = -spread; offset <= spread; offset++) {
      const idx = centerIdx + offset;
      if (idx >= 0 && idx < WAVE_NODE_COUNT) {
        const weight = Math.cos((offset / (spread + 1)) * (Math.PI * 0.5));
        this.surfaceVelocities[idx] += impulse * weight;
      }
    }
  }

  public getSurfaceOffset(x: number, width: number): number {
    if (width <= 0) return 0;
    const norm = clamp(x / width, 0, 1) * (WAVE_NODE_COUNT - 1);
    const i0 = Math.floor(norm);
    const i1 = Math.min(WAVE_NODE_COUNT - 1, i0 + 1);
    const frac = norm - i0;
    return lerp(this.surfaceHeights[i0], this.surfaceHeights[i1], frac);
  }

  /**
   * 수조 내부 임의 위치 (x, y)에서의 완만한 물흐름 벡터를 반환한다.
   */
  public getCurrentAt(
    x: number,
    y: number,
    time: number,
    bounds: WorldBounds
  ): { vx: number; vy: number } {
    const nx = x / Math.max(1, bounds.width);
    const ny = (y - bounds.waterSurfaceY) / Math.max(1, bounds.height - bounds.waterSurfaceY);

    const horizontal =
      Math.sin(time * 0.35 + ny * 3.1) * 9.5 +
      Math.cos(time * 0.21 + nx * 4.2) * 4.5;
    const vertical = Math.sin(time * 0.42 + nx * 5.0 + ny * 2.0) * 2.5;

    return { vx: horizontal, vy: vertical };
  }

  public addGlassRipple(x: number, y: number, bounds: WorldBounds, isFoodImpact = false): void {
    const minDim = Math.min(bounds.width, bounds.height);
    const maxRadius = isFoodImpact
      ? clamp(minDim * 0.08, 32, 68)
      : clamp(minDim * 0.22, 95, 190);

    this.ripples.push({
      id: this.nextId++,
      x: clamp(x, 0, bounds.width),
      y: clamp(y, bounds.waterSurfaceY, bounds.height),
      radius: isFoodImpact ? 4 : 8,
      maxRadius,
      alpha: isFoodImpact ? 0.52 : 0.72,
      rings: isFoodImpact ? 2 : 3,
      isFoodImpact,
    });
  }

  public spawnBubble(x: number, y: number, radius?: number, silent = false): void {
    const r = radius ?? 1.8 + this.rng() * 3.4;
    this.bubbles.push({
      id: this.nextId++,
      x,
      y,
      vy: -(28 + r * 9 + this.rng() * 14),
      radius: r,
      wobblePhase: this.rng() * Math.PI * 2,
      wobbleAmp: 6 + this.rng() * 10,
      silent,
    });
  }

  public update(dt: number, time: number, bounds: WorldBounds, decor: DecorPiece[]): void {
    this.updateSurfaceWaves(dt, time, bounds);
    this.updateRipples(dt);
    this.updateBubbles(dt, bounds, decor);
  }

  public clampToBounds(bounds: WorldBounds): void {
    for (const r of this.ripples) {
      r.x = clamp(r.x, 0, bounds.width);
      r.y = clamp(r.y, bounds.waterSurfaceY, bounds.height);
    }
    for (const b of this.bubbles) {
      b.x = clamp(b.x, 8, bounds.width - 8);
      const bottom = getSubstrateY(b.x, bounds);
      b.y = clamp(b.y, bounds.waterSurfaceY + 2, bottom);
    }
  }

  public rescaleToBounds(prevBounds: WorldBounds, nextBounds: WorldBounds): void {
    for (const r of this.ripples) {
      r.x = remapCoordinateX(r.x, prevBounds, nextBounds, 0);
      r.y = remapWaterCoordinateY(r.y, r.x, prevBounds, nextBounds, 0, 0);
    }
    for (const b of this.bubbles) {
      b.x = remapCoordinateX(b.x, prevBounds, nextBounds, 8);
      b.y = remapWaterCoordinateY(b.y, b.x, prevBounds, nextBounds, 2, 0);
    }
  }

  private updateSurfaceWaves(dt: number, time: number, bounds: WorldBounds): void {
    const stiffness = 65;
    const damping = 3.2;
    const spread = 14;

    // 은은한 자연 잔물결 유지
    this.ambientWaveTimer += dt;
    if (this.ambientWaveTimer > 0.45) {
      this.ambientWaveTimer = 0;
      const x = (0.12 + this.rng() * 0.76) * bounds.width;
      const dir = Math.sin(time * 0.7 + x * 0.01) >= 0 ? 1 : -1;
      this.addSurfaceImpulse(x, bounds.width, dir * (4 + this.rng() * 5), 2);
    }

    for (let i = 0; i < WAVE_NODE_COUNT; i++) {
      const target = Math.sin(time * 1.45 + i * 0.38) * 1.45;
      const displacement = this.surfaceHeights[i] - target;
      const accel = -stiffness * displacement - damping * this.surfaceVelocities[i];
      this.surfaceVelocities[i] += accel * dt;
      this.surfaceHeights[i] = clamp(this.surfaceHeights[i] + this.surfaceVelocities[i] * dt, -14, 14);
    }

    // 인접 노드 간 파동 전파
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < WAVE_NODE_COUNT; i++) {
        if (i > 0) {
          const dLeft = (this.surfaceHeights[i] - this.surfaceHeights[i - 1]) * spread;
          this.surfaceVelocities[i - 1] += dLeft * dt;
        }
        if (i < WAVE_NODE_COUNT - 1) {
          const dRight = (this.surfaceHeights[i] - this.surfaceHeights[i + 1]) * spread;
          this.surfaceVelocities[i + 1] += dRight * dt;
        }
      }
    }
  }

  private updateRipples(dt: number): void {
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const r = this.ripples[i];
      const expandSpeed = r.isFoodImpact ? 58 : 135;
      r.radius += expandSpeed * dt;
      const progress = clamp(r.radius / r.maxRadius, 0, 1);
      r.alpha = (r.isFoodImpact ? 0.5 : 0.72) * (1 - progress) * (1 - progress * 0.35);

      if (progress >= 1 || r.alpha <= 0.01) {
        this.ripples.splice(i, 1);
      }
    }
  }

  private updateBubbles(dt: number, bounds: WorldBounds, decor: DecorPiece[]): void {
    this.bubbleSpawnTimer -= dt;
    if (this.bubbleSpawnTimer <= 0 && this.bubbles.length < 14) {
      this.bubbleSpawnTimer = 2.6 + this.rng() * 2.2;
      const anchors = decor.filter((d) => d.kind === 'driftwood');
      const anchor = anchors.length > 0 ? anchors[Math.floor(this.rng() * anchors.length)] : null;
      const x = anchor
        ? clamp(anchor.x + (this.rng() - 0.5) * anchor.width * 0.55, 24, bounds.width - 24)
        : (0.18 + this.rng() * 0.64) * bounds.width;
      const y = getSubstrateY(x, bounds) - 8 - this.rng() * 18;
      this.spawnBubble(x, y, 1.5 + this.rng() * 1.8);
    }

    for (let i = this.bubbles.length - 1; i >= 0; i--) {
      const b = this.bubbles[i];
      b.wobblePhase += dt * (2.6 + (5 - clamp(b.radius, 1, 5)) * 0.35);
      b.x += Math.sin(b.wobblePhase) * b.wobbleAmp * dt;
      b.y += b.vy * dt;

      const surfaceY = bounds.waterSurfaceY + this.getSurfaceOffset(b.x, bounds.width);
      if (b.y <= surfaceY + 1) {
        this.addSurfaceImpulse(b.x, bounds.width, -7 - b.radius * 1.5, 1);
        if (!b.silent) {
          this.onBubbleSurfacePop?.(b.radius);
        }
        this.bubbles.splice(i, 1);
      }
    }
  }
}
