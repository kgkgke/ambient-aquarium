import { clamp, createSeededRng } from './math';
import { getAquascapeStage, getSubstrateY } from './layoutSystem';
import type { FluidSystem } from './fluidSystem';
import type { AirPumpState, AirPumpStyle, WorldBounds } from '../types/aquarium';

/**
 * 선택 가능한 기포기 장식(미니어처 조개 / 미니어처 집)의 동작 및 기포 방출을 관리한다.
 */
export class AirPumpSystem {
  public readonly state: AirPumpState = {
    style: 'shell',
    u: 0.48,
    x: 0,
    y: 0,
    width: 68,
    height: 46,
    openAmount: 0.4,
    cycleTime: 1.2,
    bubbleTimer: 0.4,
  };

  private readonly rng = createSeededRng(66231);

  public init(bounds: WorldBounds, style: AirPumpStyle): void {
    this.state.style = style;
    this.syncLayout(bounds);
  }

  public setStyle(style: AirPumpStyle): void {
    this.state.style = style;
    this.state.bubbleTimer = 0.18;
  }

  public syncLayout(bounds: WorldBounds): void {
    const stage = getAquascapeStage(bounds);
    const scale = stage.scale;
    this.state.x = Math.round(
      clamp(stage.offsetX + stage.width * this.state.u, 36, Math.max(40, bounds.width - 36))
    );
    this.state.y = getSubstrateY(this.state.x, bounds) + 5 * scale;
    this.state.width = 74 * scale;
    this.state.height = 54 * scale;
  }

  public update(dt: number, fluid: FluidSystem): void {
    this.state.cycleTime += dt;

    if (this.state.style === 'shell') {
      // 약 6.4초 주기로 조개가 천천히 열리고 닫힘
      const cycle = (this.state.cycleTime % 6.4) / 6.4;
      const openWave = 0.5 - 0.5 * Math.cos(cycle * Math.PI * 2);
      this.state.openAmount = clamp(Math.pow(openWave, 1.15), 0, 1);

      if (this.state.openAmount > 0.36) {
        this.state.bubbleTimer -= dt;
        if (this.state.bubbleTimer <= 0 && fluid.bubbles.length < 36) {
          this.state.bubbleTimer = 0.34 + this.rng() * 0.34;
          const burst = this.rng() < 0.32 ? 2 : 1;
          for (let i = 0; i < burst; i++) {
            const bx = this.state.x + (this.rng() - 0.5) * this.state.width * 0.24;
            const by = this.state.y - this.state.height * 0.28 - this.rng() * 4;
            fluid.spawnBubble(bx, by, 1.9 + this.rng() * 2.9);
          }
        }
      } else {
        this.state.bubbleTimer = Math.min(this.state.bubbleTimer, 0.16);
      }
    } else {
      // 미니어처 집 굴뚝에서 주기적으로 크기 다른 기포 피어오름
      this.state.openAmount = 0;
      this.state.bubbleTimer -= dt;
      if (this.state.bubbleTimer <= 0 && fluid.bubbles.length < 36) {
        this.state.bubbleTimer = 0.38 + this.rng() * 0.4;
        const chimneyX = this.state.x + this.state.width * 0.22;
        const chimneyY = this.state.y - this.state.height * 0.96;
        fluid.spawnBubble(
          chimneyX + (this.rng() - 0.5) * 4,
          chimneyY,
          1.8 + this.rng() * 2.7
        );
      }
    }
  }
}
