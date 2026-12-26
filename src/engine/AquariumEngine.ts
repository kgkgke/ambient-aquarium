import { AirPumpSystem } from './airPumpSystem';
import { AmbienceSystem } from './ambienceSystem';
import {
  CleanerSystem,
  DENSITY_CLEANER_PRESETS,
} from './cleanerSystem';
import {
  DENSITY_FISH_PRESETS,
  FishSystem,
} from './fishSystem';
import { FluidSystem } from './fluidSystem';
import { FoodSystem } from './foodSystem';
import { FountainSystem } from './fountainSystem';
import {
  computeWorldBounds,
  createDecorForTheme,
  updateDecorLayout,
} from './layoutSystem';
import {
  alignThemeToSeason,
  maskFishCountsForSeasonalMode,
} from '../services/seasonalSpecial';
import { PixelShiftController } from './pixelShift';
import { PlantSystem } from './plantSystem';
import { WeatherSystem } from './weatherSystem';
import type {
  AirPumpStyle,
  AquariumSettings,
  AquascapeTheme,
  CleanerCounts,
  DecorPiece,
  EffectiveWeather,
  EngineMetrics,
  FishCounts,
  FishDensity,
  LightingMode,
  PixelShiftOffset,
  SeasonMode,
  WeatherMode,
  WeatherPreviewMode,
  WorldBounds,
} from '../types/aquarium';

/**
 * 아쿠아리움의 모든 물리, 생물 AI, 먹이, 기포기, 분수, 계절·조명·날씨 및 픽셀 시프트 상태를 소유하는 핵심 엔진.
 * 렌더러와 완전히 분리되어 아트 스타일 전환이나 리사이즈 시에도 상태가 보존된다.
 */
export class AquariumEngine {
  public bounds: WorldBounds;
  public aquascapeTheme: AquascapeTheme;
  public readonly decor: DecorPiece[];
  public readonly fluid = new FluidSystem();
  public readonly plants = new PlantSystem();
  public readonly fish = new FishSystem();
  public readonly cleaners = new CleanerSystem();
  public readonly food = new FoodSystem();
  public readonly airPump = new AirPumpSystem();
  public readonly fountain = new FountainSystem();
  public readonly ambience: AmbienceSystem;
  public readonly weather = new WeatherSystem();
  public readonly pixelShift = new PixelShiftController();

  public simTime = 0;
  public lastClampedDt = 0;
  public nightNeonGlow: boolean;
  public seasonalEventEnabled: boolean;
  private requestedFishCounts: FishCounts;

  constructor(
    width: number,
    height: number,
    dpr: number,
    initialSettings: Partial<AquariumSettings> = {},
    viewportWidth?: number,
    viewportHeight?: number
  ) {
    this.bounds = computeWorldBounds(
      width,
      height,
      dpr,
      initialSettings.zoomScale ?? 1,
      viewportWidth,
      viewportHeight
    );
    this.nightNeonGlow = initialSettings.nightNeonGlow ?? true;
    this.seasonalEventEnabled = initialSettings.seasonalEventEnabled ?? true;
    this.ambience = new AmbienceSystem(
      initialSettings.seasonMode ?? 'auto',
      initialSettings.lightingMode ?? 'auto'
    );
    this.aquascapeTheme = alignThemeToSeason(
      initialSettings.aquascapeTheme ?? 'planted',
      this.seasonalEventEnabled,
      this.ambience.resolvedSeason
    );
    this.decor = createDecorForTheme(this.aquascapeTheme, this.bounds);
    this.weather.setMode(initialSettings.weatherMode ?? 'auto');
    this.weather.setPreviewMode(initialSettings.weatherPreview ?? 'none');

    const density = initialSettings.density ?? 'normal';
    const creatureScale = initialSettings.creatureScale ?? 1.0;
    this.fish.creatureScale = creatureScale;
    this.cleaners.creatureScale = creatureScale;
    this.plants.init(this.bounds, this.aquascapeTheme);
    this.requestedFishCounts = {
      ...(initialSettings.fishCounts ?? DENSITY_FISH_PRESETS[density]),
    };
    this.fish.init(this.bounds, this.getMaskedFishCounts());
    this.cleaners.init(
      this.bounds,
      this.plants.rootedPlants,
      this.decor,
      initialSettings.cleanerCounts ?? DENSITY_CLEANER_PRESETS[density]
    );
    this.airPump.init(this.bounds, initialSettings.airPumpStyle ?? 'shell');
    this.fountain.init(this.bounds);
  }

  private getMaskedFishCounts(): FishCounts {
    return maskFishCountsForSeasonalMode(
      this.requestedFishCounts,
      this.seasonalEventEnabled,
      this.ambience.resolvedSeason
    );
  }

  /**
   * 프레임 경과 시간(초)을 최대 0.1초로 제한해 백그라운드 복귀 후 급격한 점프를 방지한다.
   */
  public update(rawDt: number): void {
    const dt = Math.min(Math.max(rawDt, 0), 0.1);
    this.lastClampedDt = dt;
    this.simTime += dt;

    this.pixelShift.update(dt);
    const prevSeason = this.ambience.resolvedSeason;
    this.ambience.update(dt);
    if (this.ambience.resolvedSeason !== prevSeason && this.seasonalEventEnabled) {
      this.fish.applyCounts(this.getMaskedFishCounts(), this.bounds, true);
      const alignedTheme = alignThemeToSeason(
        this.aquascapeTheme,
        this.seasonalEventEnabled,
        this.ambience.resolvedSeason
      );
      if (alignedTheme !== this.aquascapeTheme) {
        this.setAquascapeTheme(alignedTheme);
      }
    }
    this.airPump.update(dt, this.fluid);
    this.fountain.update(dt, this.bounds, this.fluid);
    this.weather.update(dt, this.simTime, this.bounds, this.fluid, this.plants.rootedPlants);
    this.fluid.update(dt, this.simTime, this.bounds, this.decor);
    this.food.update(dt, this.simTime, this.bounds, this.fluid);
    this.plants.update(
      dt,
      this.simTime,
      this.bounds,
      this.fluid,
      this.fish.fishes,
      this.fountain.state.splashX
    );
    this.fish.update(
      dt,
      this.simTime,
      this.bounds,
      this.fluid,
      this.food,
      this.plants.rootedPlants
    );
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
   * 화면 회전, 분할 화면 리사이즈 및 확대/축소 시 개체가 구석에 쏠리지 않도록 새 경계 비율에 맞춰 재매핑한다.
   */
  public resize(
    width: number,
    height: number,
    dpr: number,
    zoomScale?: number,
    viewportWidth?: number,
    viewportHeight?: number
  ): void {
    const prevBounds = this.bounds;
    this.bounds = computeWorldBounds(
      width,
      height,
      dpr,
      zoomScale ?? prevBounds.zoomScale,
      viewportWidth,
      viewportHeight
    );
    updateDecorLayout(this.decor, this.bounds);
    this.airPump.syncLayout(this.bounds);
    this.fountain.syncLayout(this.bounds, prevBounds);
    this.plants.syncLayout(this.bounds, prevBounds);
    this.fluid.rescaleToBounds(prevBounds, this.bounds);
    this.weather.rescaleToBounds(prevBounds, this.bounds);
    this.food.rescaleToBounds(prevBounds, this.bounds);
    if (
      this.simTime < 0.8 &&
      (Math.abs(width - prevBounds.width) > 24 || Math.abs(height - prevBounds.height) > 24)
    ) {
      this.fish.scatterRandomly(this.bounds);
    } else {
      this.fish.rescaleToBounds(prevBounds, this.bounds);
    }
    this.cleaners.rescaleToBounds(
      prevBounds,
      this.bounds,
      this.decor,
      this.plants.rootedPlants
    );
  }

  public setAquascapeTheme(theme: AquascapeTheme): void {
    this.aquascapeTheme = theme;
    const nextDecor = createDecorForTheme(theme, this.bounds);
    this.decor.splice(0, this.decor.length, ...nextDecor);
    this.plants.init(this.bounds, theme);
    this.fish.resetHabitat();
    this.cleaners.clampToBounds(this.bounds, this.decor, this.plants.rootedPlants);
  }

  public setDensity(density: FishDensity): void {
    this.requestedFishCounts = { ...DENSITY_FISH_PRESETS[density] };
    this.fish.applyCounts(this.getMaskedFishCounts(), this.bounds);
    this.cleaners.applyCounts(
      DENSITY_CLEANER_PRESETS[density],
      this.bounds,
      this.plants.rootedPlants,
      this.decor
    );
  }

  public setFishCounts(counts: FishCounts): void {
    this.requestedFishCounts = { ...counts };
    this.fish.applyCounts(this.getMaskedFishCounts(), this.bounds);
  }

  public setSeasonalEventEnabled(enabled: boolean): void {
    if (this.seasonalEventEnabled === enabled) return;
    this.seasonalEventEnabled = enabled;
    this.fish.applyCounts(this.getMaskedFishCounts(), this.bounds, true);
  }

  public setCleanerCounts(counts: CleanerCounts): void {
    this.cleaners.applyCounts(
      counts,
      this.bounds,
      this.plants.rootedPlants,
      this.decor
    );
  }

  public setCreatureScale(scale: number): void {
    this.fish.setCreatureScale(scale);
    this.cleaners.setCreatureScale(
      scale,
      this.bounds,
      this.decor,
      this.plants.rootedPlants
    );
  }

  public setNightNeonGlow(enabled: boolean): void {
    this.nightNeonGlow = enabled;
  }

  public setAirPumpStyle(style: AirPumpStyle): void {
    this.airPump.setStyle(style);
  }

  public setSeasonMode(mode: SeasonMode): void {
    const prevSeason = this.ambience.resolvedSeason;
    this.ambience.setSeasonMode(mode);
    if (this.ambience.resolvedSeason !== prevSeason && this.seasonalEventEnabled) {
      this.fish.applyCounts(this.getMaskedFishCounts(), this.bounds, true);
      const alignedTheme = alignThemeToSeason(
        this.aquascapeTheme,
        this.seasonalEventEnabled,
        this.ambience.resolvedSeason
      );
      if (alignedTheme !== this.aquascapeTheme) {
        this.setAquascapeTheme(alignedTheme);
      }
    }
  }

  public setLightingMode(mode: LightingMode): void {
    this.ambience.setLightingMode(mode);
  }

  public setSunTimes(sunriseMin: number, sunsetMin: number): void {
    this.ambience.setSunTimes(sunriseMin, sunsetMin);
  }

  public setWeatherMode(mode: WeatherMode): void {
    this.weather.setMode(mode);
  }

  public setForecastWeather(weather: EffectiveWeather): void {
    this.weather.setForecastWeather(weather);
  }

  public setWeatherPreview(preview: WeatherPreviewMode): void {
    this.weather.setPreviewMode(preview);
  }

  public getEffectiveWeather(): EffectiveWeather {
    return this.weather.getEffectiveWeather();
  }

  public getPixelShift(): PixelShiftOffset {
    return this.pixelShift.getOffset();
  }

  public setOnBubbleSurfacePop(cb: ((radius: number) => void) | null): void {
    this.fluid.setOnBubbleSurfacePop(cb);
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
      artStyle: settings.artStyle,
      aquascapeTheme: this.aquascapeTheme,
      width: this.bounds.width,
      height: this.bounds.height,
      waterSurfaceY: this.bounds.waterSurfaceY,
      fishCount: activeFishes.length,
      fishIds: activeFishes.map((f) => f.id),
      cleanerCount: this.cleaners.cleaners.length,
      pelletCount: this.food.pellets.length,
      waferCount: this.food.wafers.length,
      rippleCount: this.fluid.ripples.length,
      bubbleCount: this.fluid.bubbles.length,
      fountainDropCount: this.fountain.state.droplets.length,
      weatherParticleCount: this.weather.getParticleCount(),
      rootedPlantCount: this.plants.rootedPlants.length,
      floatingPlantCount: this.plants.floatingPlants.length,
      resolvedSeason: this.ambience.resolvedSeason,
      resolvedLighting: this.ambience.resolvedLighting,
      effectiveWeather: this.weather.getEffectiveWeather(),
      nightFactor: Number(this.ambience.visuals.nightFactor.toFixed(2)),
      pixelShift: this.pixelShift.getOffset(),
      lastClampedDt: this.lastClampedDt,
      simTime: this.simTime,
    };
  }
}
