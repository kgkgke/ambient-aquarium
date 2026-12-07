import { clamp, createSeededRng } from './math';
import {
  getAquascapeStage,
  getSubstrateY,
  remapCoordinateX,
  remapWaterCoordinateY,
} from './layoutSystem';
import type { FluidSystem } from './fluidSystem';
import type {
  EffectiveWeather,
  RainDrop,
  RainTrail,
  RootedPlant,
  Snowflake,
  WeatherMode,
  WeatherPreviewMode,
  WorldBounds,
} from '../types/aquarium';

const MAX_RAIN_DROPS = 95;
const MAX_RAIN_TRAILS = 45;
const MAX_SNOWFLAKES = 90;

/**
 * 수조 내부 비(수면 파문 + 수중 확산 흔적)와 스노우볼 스타일 눈(가라앉음 + 안착 후 녹아내림)을 시뮬레이션한다.
 */
export class WeatherSystem {
  public mode: WeatherMode = 'auto';
  public forecastWeather: EffectiveWeather = 'clear';
  public previewMode: WeatherPreviewMode = 'none';

  public readonly rainDrops: RainDrop[] = [];
  public readonly rainTrails: RainTrail[] = [];
  public readonly snowflakes: Snowflake[] = [];

  private rainRippleCooldown = 0;
  private readonly rng = createSeededRng(33019);

  public setMode(mode: WeatherMode): void {
    this.mode = mode;
  }

  public setForecastWeather(weather: EffectiveWeather): void {
    this.forecastWeather = weather;
  }

  public setPreviewMode(preview: WeatherPreviewMode): void {
    this.previewMode = preview;
  }

  public getEffectiveWeather(): EffectiveWeather {
    if (this.previewMode !== 'none') return this.previewMode;
    if (this.mode === 'auto') return this.forecastWeather;
    return this.mode;
  }

  public getParticleCount(): number {
    return this.rainDrops.length + this.rainTrails.length + this.snowflakes.length;
  }

  public clampToBounds(bounds: WorldBounds): void {
    for (const d of this.rainDrops) {
      d.x = clamp(d.x, 0, bounds.width);
      d.y = clamp(d.y, -20, bounds.waterSurfaceY + 8);
    }
    for (const t of this.rainTrails) {
      t.x = clamp(t.x, 4, bounds.width - 4);
      t.y = clamp(t.y, bounds.waterSurfaceY, bounds.height);
    }
    for (const s of this.snowflakes) {
      s.x = clamp(s.x, 6, bounds.width - 6);
      const bottom = getSubstrateY(s.x, bounds) - 2;
      s.y = clamp(s.y, -12, bottom);
    }
  }

  public rescaleToBounds(prevBounds: WorldBounds, nextBounds: WorldBounds): void {
    for (const d of this.rainDrops) {
      d.x = remapCoordinateX(d.x, prevBounds, nextBounds, 0);
      const surfRatio = clamp(
        (d.y + 20) / Math.max(1, prevBounds.waterSurfaceY + 28),
        0,
        1
      );
      d.y = clamp(
        -20 + surfRatio * (nextBounds.waterSurfaceY + 28),
        -20,
        nextBounds.waterSurfaceY + 8
      );
    }
    for (const t of this.rainTrails) {
      t.x = remapCoordinateX(t.x, prevBounds, nextBounds, 4);
      t.y = remapWaterCoordinateY(t.y, t.x, prevBounds, nextBounds, 0, 4);
    }
    for (const s of this.snowflakes) {
      s.x = remapCoordinateX(s.x, prevBounds, nextBounds, 6);
      const bottom = getSubstrateY(s.x, nextBounds) - 2;
      if (s.resting) {
        s.y = bottom;
      } else {
        const yRatio = clamp(
          (s.y + 12) / Math.max(1, prevBounds.substrateBaseY + 10),
          0,
          1
        );
        s.y = clamp(
          -12 + yRatio * (nextBounds.substrateBaseY + 10),
          -12,
          bottom
        );
      }
    }
  }

  public update(
    dt: number,
    time: number,
    bounds: WorldBounds,
    fluid: FluidSystem,
    plants: RootedPlant[]
  ): void {
    this.rainRippleCooldown = Math.max(0, this.rainRippleCooldown - dt);
    const activeWeather = this.getEffectiveWeather();

    // 1. 빗방울 생성 및 수면 충돌 처리
    if (activeWeather === 'rain') {
      const targetDrops = clamp(Math.round(bounds.width / 14), 48, MAX_RAIN_DROPS);
      let spawns = 0;
      while (this.rainDrops.length < targetDrops && spawns < 5) {
        this.rainDrops.push({
          x: this.rng() * (bounds.width + 60) - 20,
          y: -12 - this.rng() * 40,
          vx: -32 - this.rng() * 18,
          vy: 420 + this.rng() * 160,
          length: 12 + this.rng() * 12,
          alpha: 0.38 + this.rng() * 0.34,
        });
        spawns++;
      }
    }

    for (let i = this.rainDrops.length - 1; i >= 0; i--) {
      const d = this.rainDrops[i];
      d.x += d.vx * dt;
      d.y += d.vy * dt;

      const surfaceY = bounds.waterSurfaceY + fluid.getSurfaceOffset(d.x, bounds.width);
      if (d.y >= surfaceY) {
        fluid.addSurfaceImpulse(d.x, bounds.width, 5.5, 1);

        if (this.rainRippleCooldown <= 0 && fluid.ripples.length < 14) {
          this.rainRippleCooldown = 0.055;
          fluid.addGlassRipple(d.x, surfaceY + 1, bounds, true);
        }

        if (this.rainTrails.length < MAX_RAIN_TRAILS && this.rng() < 0.65) {
          this.rainTrails.push({
            x: clamp(d.x, 4, bounds.width - 4),
            y: surfaceY + 3,
            vx: d.vx * 0.14 + (this.rng() - 0.5) * 14,
            vy: 36 + this.rng() * 34,
            radius: 1.5 + this.rng() * 1.4,
            alpha: 0.36 + this.rng() * 0.18,
            age: 0,
            maxAge: 0.55 + this.rng() * 0.45,
          });
        }

        this.rainDrops.splice(i, 1);
      } else if (d.x < -30 || d.x > bounds.width + 40) {
        this.rainDrops.splice(i, 1);
      }
    }

    // 수중으로 퍼지는 빗방울 흔적 업데이트
    for (let i = this.rainTrails.length - 1; i >= 0; i--) {
      const t = this.rainTrails[i];
      t.age += dt;
      t.x += t.vx * dt;
      t.y += t.vy * dt;
      t.vy *= 1 - clamp(dt * 2.2, 0, 0.4);
      t.radius += dt * 4.5;
      t.alpha = Math.max(0, 0.42 * (1 - t.age / t.maxAge));

      if (t.age >= t.maxAge) {
        this.rainTrails.splice(i, 1);
      }
    }

    // 2. 눈송이(스노우볼 스타일) 생성 및 가라앉기/안착/녹기 처리
    if (activeWeather === 'snow') {
      const targetFlakes = clamp(Math.round(bounds.width / 15), 45, MAX_SNOWFLAKES);
      let spawns = 0;
      while (this.snowflakes.length < targetFlakes && spawns < 2) {
        this.snowflakes.push({
          x: 12 + this.rng() * Math.max(40, bounds.width - 24),
          y: -8 - this.rng() * 24,
          vx: 0,
          vy: 20 + this.rng() * 20,
          radius: 2.2 + this.rng() * 2.6,
          variant: Math.floor(this.rng() * 3),
          phase: this.rng() * Math.PI * 2,
          resting: false,
          restTimer: 2.4 + this.rng() * 2.2,
          alpha: 0.72 + this.rng() * 0.24,
          scale: 0.8 + this.rng() * 0.4,
        });
        spawns++;
      }
    }

    const waterDepth = Math.max(120, bounds.substrateBaseY - bounds.waterSurfaceY);
    for (let i = this.snowflakes.length - 1; i >= 0; i--) {
      const s = this.snowflakes[i];

      if (s.resting) {
        s.restTimer -= dt;
        if (s.restTimer < 1.1) {
          const fade = clamp(s.restTimer / 1.1, 0, 1);
          s.alpha = fade * 0.78;
          s.scale = 0.35 + fade * 0.65;
        }
        if (s.restTimer <= 0) {
          this.snowflakes.splice(i, 1);
        }
        continue;
      }

      const inWater = s.y > bounds.waterSurfaceY;
      const sway = Math.sin(time * (inWater ? 1.4 : 2.1) + s.phase) * (inWater ? 15 : 22);
      const current = inWater
        ? fluid.getCurrentAt(s.x, s.y, time, bounds)
        : { vx: 0, vy: 0 };

      const sinkSpeed = inWater ? s.vy : s.vy * 1.45;
      s.x = clamp(s.x + (sway + current.vx * 0.35) * dt, 8, Math.max(16, bounds.width - 8));
      s.y += sinkSpeed * dt;

      // 바닥 모래 도달 시 잠시 안착
      const groundY = getSubstrateY(s.x, bounds) - 2;
      if (s.y >= groundY) {
        s.y = groundY;
        s.resting = true;
        continue;
      }

      // 수초 잎 상단 부근에 가끔 잠시 걸렸다가 녹아 사라짐
      if (inWater && s.y > bounds.substrateBaseY - waterDepth * 0.5) {
        const plantDepth = getAquascapeStage(bounds).depth;
        for (const p of plants) {
          if (Math.abs(s.x - p.x) < 16) {
            const topY = p.baseY - plantDepth * p.heightRatio * 0.78;
            if (Math.abs(s.y - topY) < 4 && this.rng() < 0.14) {
              s.resting = true;
              break;
            }
          }
        }
      }
    }
  }
}
