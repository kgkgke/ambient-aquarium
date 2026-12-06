import type { AquariumEngine } from '../engine/AquariumEngine';
import type { AquariumRenderer } from '../renderer/AquariumRenderer';
import type { FpsMode } from '../types/aquarium';

/**
 * 디스플레이 주사율(60Hz / 120Hz 등)과 무관하게
 * 목표 프레임 속도(60fps 또는 30fps 절전)를 유지하는 독립 프레임 루프.
 */
export class FrameLoop {
  private rafId: number | null = null;
  private lastTickTime = 0;
  private lastRenderTime = 0;
  private accumulatorMs = 0;
  private fpsMode: FpsMode;
  private readonly renderTimestamps: number[] = [];
  private readonly rafTimestamps: number[] = [];
  private readonly frameCostsMs: number[] = [];

  private readonly engine: AquariumEngine;
  private renderer: AquariumRenderer;
  private readonly ctx: CanvasRenderingContext2D;

  constructor(
    engine: AquariumEngine,
    renderer: AquariumRenderer,
    ctx: CanvasRenderingContext2D,
    initialFpsMode: FpsMode = 60
  ) {
    this.engine = engine;
    this.renderer = renderer;
    this.ctx = ctx;
    this.fpsMode = initialFpsMode;
  }

  public setFpsMode(mode: FpsMode): void {
    this.fpsMode = mode;
    this.accumulatorMs = 0;
  }

  public getFpsMode(): FpsMode {
    return this.fpsMode;
  }

  public setRenderer(renderer: AquariumRenderer): void {
    this.renderer = renderer;
    this.renderer.rebuildCaches(this.engine);
  }

  public start(): void {
    if (this.rafId !== null) return;
    const now = performance.now();
    this.lastTickTime = now;
    this.lastRenderTime = now;
    this.accumulatorMs = 0;

    // 첫 프레임 즉시 그려 빈 화면 노출 방지
    const t0 = performance.now();
    this.renderer.render(this.ctx, this.engine, this.engine.simTime);
    this.recordFrameCost(performance.now() - t0);
    this.recordTimestamp(this.renderTimestamps, now);

    const tick = (timestamp: number) => {
      this.rafId = window.requestAnimationFrame(tick);
      this.recordTimestamp(this.rafTimestamps, timestamp);

      const rawTickDeltaMs = Math.max(0, timestamp - this.lastTickTime);
      this.lastTickTime = timestamp;

      // 백그라운드 복귀 후 급격한 시간 점프를 막기 위해 최대 100ms(0.1초)로 제한
      const clampedTickMs = Math.min(rawTickDeltaMs, 100);
      this.accumulatorMs += clampedTickMs;

      const targetIntervalMs = this.fpsMode === 60 ? 1000 / 60 : 1000 / 30;
      const thresholdMs = targetIntervalMs - 1.2;

      if (this.accumulatorMs < thresholdMs) {
        return;
      }

      const elapsedSinceRenderSec = Math.min(
        Math.max((timestamp - this.lastRenderTime) / 1000, 0),
        0.1
      );
      this.lastRenderTime = timestamp;

      this.accumulatorMs =
        this.accumulatorMs > targetIntervalMs * 2
          ? 0
          : Math.max(0, this.accumulatorMs - targetIntervalMs);

      const workStart = performance.now();
      this.engine.update(elapsedSinceRenderSec);
      this.renderer.render(this.ctx, this.engine, this.engine.simTime);
      this.recordFrameCost(performance.now() - workStart);
      this.recordTimestamp(this.renderTimestamps, timestamp);
    };

    this.rafId = window.requestAnimationFrame(tick);
  }

  public stop(): void {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  /**
   * 최근 2초간의 실제 렌더 타임스탬프를 바탕으로 실측 FPS를 계산한다.
   */
  public getMeasuredFps(): number {
    return this.computeRate(this.renderTimestamps);
  }

  /**
   * 브라우저 requestAnimationFrame 호출 빈도(디스플레이 주사율/환경 상한)를 반환한다.
   */
  public getMeasuredRafFps(): number {
    return this.computeRate(this.rafTimestamps);
  }

  /**
   * 최근 프레임들의 평균 시뮬레이션+렌더 소요 시간(ms)을 반환한다.
   */
  public getAverageFrameCostMs(): number {
    if (this.frameCostsMs.length === 0) return 0;
    let sum = 0;
    for (const c of this.frameCostsMs) sum += c;
    return Math.round((sum / this.frameCostsMs.length) * 100) / 100;
  }

  private computeRate(list: number[]): number {
    const len = list.length;
    if (len < 2) return 0;
    const spanMs = list[len - 1] - list[0];
    if (spanMs <= 0) return 0;
    return Math.round(((len - 1) * 1000) / spanMs);
  }

  private recordTimestamp(list: number[], timestamp: number): void {
    list.push(timestamp);
    const cutoff = timestamp - 2000;
    while (list.length > 2 && list[0] < cutoff) {
      list.shift();
    }
  }

  private recordFrameCost(costMs: number): void {
    this.frameCostsMs.push(costMs);
    if (this.frameCostsMs.length > 60) {
      this.frameCostsMs.shift();
    }
  }
}
