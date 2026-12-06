import type { PixelShiftOffset } from '../types/aquarium';

/**
 * OLED 번인 방지를 위해 몇 분 간격으로 정적 요소(수면선, 바닥, 장식, HTML UI)에
 * 1~2px의 미세한 픽셀 시프트 궤적을 적용하는 컨트롤러.
 */
const SHIFT_ORBIT: PixelShiftOffset[] = [
  { x: 0, y: 0 },
  { x: 1, y: 0 },
  { x: 2, y: 1 },
  { x: 1, y: 2 },
  { x: 0, y: 1 },
  { x: -1, y: 2 },
  { x: -2, y: 1 },
  { x: -1, y: 0 },
];

/** 이동 주기: 3분(180초) */
export const PIXEL_SHIFT_INTERVAL_SEC = 180;

export class PixelShiftController {
  private elapsedSec = 0;
  private stepIndex = 0;

  public update(dt: number): boolean {
    this.elapsedSec += dt;
    if (this.elapsedSec >= PIXEL_SHIFT_INTERVAL_SEC) {
      this.elapsedSec %= PIXEL_SHIFT_INTERVAL_SEC;
      this.stepIndex = (this.stepIndex + 1) % SHIFT_ORBIT.length;
      return true;
    }
    return false;
  }

  public advance(): PixelShiftOffset {
    this.stepIndex = (this.stepIndex + 1) % SHIFT_ORBIT.length;
    return this.getOffset();
  }

  public getOffset(): PixelShiftOffset {
    const o = SHIFT_ORBIT[this.stepIndex];
    return { x: o.x, y: o.y };
  }
}
