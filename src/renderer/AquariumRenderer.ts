import type { AquariumEngine } from '../engine/AquariumEngine';

/**
 * 아쿠아리움 렌더러 공통 인터페이스.
 */
export interface AquariumRenderer {
  readonly id: 'realistic' | 'pixel';
  rebuildCaches(engine: AquariumEngine): void;
  getCacheRebuildCount(): number;
  render(ctx: CanvasRenderingContext2D, engine: AquariumEngine, time: number): void;
  dispose(): void;
}
