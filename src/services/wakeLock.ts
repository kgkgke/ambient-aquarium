/**
 * Screen Wake Lock API 관리 클래스.
 * 시작 시, 첫 사용자 제스처 시, 그리고 visibilitychange 복귀 시 화면 꺼짐 방지를 재요청한다.
 * 미지원 환경이거나 권한이 거부된 경우 오류 없이 조용히 무시하고 상태만 갱신한다.
 */
export class WakeLockManager {
  private sentinel: WakeLockSentinel | null = null;
  private active = false;
  private readonly onChange?: (active: boolean) => void;

  constructor(onChange?: (active: boolean) => void) {
    this.onChange = onChange;
  }

  public isActive(): boolean {
    return this.active;
  }

  public async request(): Promise<boolean> {
    if (
      typeof document === 'undefined' ||
      document.visibilityState !== 'visible' ||
      typeof navigator === 'undefined' ||
      !('wakeLock' in navigator) ||
      !navigator.wakeLock
    ) {
      this.setActive(false);
      return false;
    }

    if (this.sentinel && !this.sentinel.released) {
      this.setActive(true);
      return true;
    }

    try {
      const sentinel = await navigator.wakeLock.request('screen');
      this.sentinel = sentinel;
      this.setActive(true);
      sentinel.addEventListener('release', () => {
        if (this.sentinel === sentinel) {
          this.sentinel = null;
          this.setActive(false);
        }
      });
      return true;
    } catch {
      this.sentinel = null;
      this.setActive(false);
      return false;
    }
  }

  public async release(): Promise<void> {
    if (this.sentinel) {
      try {
        await this.sentinel.release();
      } catch {
        // 조용히 무시
      }
      this.sentinel = null;
    }
    this.setActive(false);
  }

  private setActive(next: boolean): void {
    if (this.active !== next) {
      this.active = next;
      this.onChange?.(next);
    }
  }
}
