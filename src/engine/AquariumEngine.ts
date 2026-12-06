import { CleanerSystem } from './cleanerSystem';
import { FishSystem } from './fishSystem';
import { FluidSystem } from './fluidSystem';
import { FoodSystem } from './foodSystem';
import {
  computeWorldBounds,
  createInitialDecor,
  updateDecorLayout,
} from './layoutSystem';
import { PlantSystem } from './plantSystem';
import type {
  AquariumSettings,
  DecorPiece,
  EngineMetrics,
  FishDensity,
  WorldBounds,
} from '../types/aquarium';

/**
 * 아쿠아리움의 모든 물리, 생물 AI, 먹이, 수초 및 유체 상태를 소유하는 핵심 시뮬레이션 엔진.
 * 렌더러와 완전히 분리되어 아트 스타일 전환이나 리사이즈 시에도 상태가 보존된다.
 */
export class AquariumEngine {
  public bounds: WorldBounds;
  public readonly decor: DecorPiece[];
  public readonly fluid = new FluidSystem();
  public readonly plants = new PlantSystem();
  public readonly fish = new FishSystem();
  public readonly cleaners = new CleanerSystem();
  public readonly food = new FoodSystem();

  public simTime = 0;
  public lastClampedDt = 0;

  constructor(
    width: number,
    height: number,
    dpr: number,
    initialDensity: FishDensity = 'normal'
  ) {
    this.bounds = computeWorldBounds(width, height, dpr);
    this.decor = createInitialDecor(this.bounds);
    this.plants.init(this.bounds);
    this.fish.init(this.bounds, initialDensity);
    this.cleaners.init(this.bounds, this.plants.rootedPlants);
  }

  /**
   * 프레임 경과 시간(초)을 최대 0.1초로 제한해 백그라운드 복귀 후 급격한 점프를 방지한다.
   */
  public update(rawDt: number): void {
    const dt = Math.min(Math.max(rawDt, 0), 0.1);
    this.lastClampedDt = dt;
    this.simTime += dt;

    this.fluid.update(dt, this.simTime, this.bounds, this.decor);
    this.food.update(dt, this.simTime, this.bounds, this.fluid);
    this.plants.update(dt, this.simTime, this.bounds, this.fluid, this.fish.fishes);
    this.fish.update(dt, this.simTime, this.bounds, this.fluid, this.food);
    this.cleaners.update(
      dt,
      this.simTime,
      this.bounds,
      this.decor,
      this.plants.rootedPlants,
      this.food
    );
  }

  /**
   * 화면 회전 및 분할 화면 리사이즈 시 개체를 리셋하지 않고 새 경계 내로 부드럽게 클램프한다.
   */
  public resize(width: number, height: number, dpr: number): void {
    this.bounds = computeWorldBounds(width, height, dpr);
    updateDecorLayout(this.decor, this.bounds);
    this.plants.syncLayout(this.bounds);
    this.fluid.clampToBounds(this.bounds);
    this.food.clampToBounds(this.bounds);
    this.fish.clampToBounds(this.bounds);
    this.cleaners.clampToBounds(this.bounds);
  }

  public setDensity(density: FishDensity): void {
    this.fish.applyDensity(density, this.bounds);
  }

  public handleGlassTap(x: number, y: number): void {
    this.fluid.addGlassRipple(x, y, this.bounds, false);
    if (y <= this.bounds.waterSurfaceY + 24) {
      this.fluid.addSurfaceImpulse(x, this.bounds.width, 14, 2);
    }
    this.fish.reactToGlassTap(x, y, this.bounds);
  }

  public dropPellet(x: number): void {
    this.food.addPellet(x, this.bounds, this.fluid);
  }

  public placeWafer(x: number, y: number): void {
    this.food.addWafer(x, y, this.bounds, this.fluid);
  }

  public getMetrics(fps: number, settings: AquariumSettings): EngineMetrics {
    const activeFishes = this.fish.fishes.filter((f) => !f.leaving);
    return {
      fps,
      targetFps: settings.fpsMode,
      width: this.bounds.width,
      height: this.bounds.height,
      waterSurfaceY: this.bounds.waterSurfaceY,
      fishCount: activeFishes.length,
      fishIds: activeFishes.map((f) => f.id),
      cleanerCount: this.cleaners.cleaners.length,
      pelletCount: this.food.pellets.length,
      waferCount: this.food.wafers.length,
      rippleCount: this.fluid.ripples.length,
      rootedPlantCount: this.plants.rootedPlants.length,
      floatingPlantCount: this.plants.floatingPlants.length,
      lastClampedDt: this.lastClampedDt,
      simTime: this.simTime,
    };
  }
}
