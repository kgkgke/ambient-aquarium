import type { AquariumEngine } from '../engine/AquariumEngine';

/**
 * 아쿠아리움 렌더러 공통 인터페이스.
 * 마일스톤 2에서 픽셀화 렌더러를 동일한 엔진 상태 위에 즉시 교체 연결할 수 있도록 추상화한다.
 */
export interface AquariumRenderer {
  readonly id: 'realistic' | 'pixel';
  rebuildCaches(engine: AquariumEngine): void;
  render(ctx: CanvasRenderingContext2D, engine: AquariumEngine, time: number): void;
  dispose(): void;
}
