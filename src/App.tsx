import { useCallback, useEffect, useRef, useState } from 'react';
import { SoundEngine } from './audio/SoundEngine';
import { AquariumEngine } from './engine/AquariumEngine';
import { DENSITY_CLEANER_PRESETS } from './engine/cleanerSystem';
import { DENSITY_FISH_PRESETS } from './engine/fishSystem';
import { clamp } from './engine/math';
import { generateRandomAquascapeScene } from './engine/randomScene';
import { FrameLoop } from './loop/FrameLoop';
import type { AquariumRenderer } from './renderer/AquariumRenderer';
import { PixelRenderer } from './renderer/PixelRenderer';
import { RealisticRenderer } from './renderer/RealisticRenderer';
import {
  isFullscreenActive,
  isFullscreenSupported,
  subscribeFullscreenChange,
  toggleFullscreen,
} from './services/fullscreen';
import { loadSettings, saveSettings } from './services/storage';
import {
  alignThemeToSeason,
  buildSeasonalPresetCounts,
  isSeasonalAquascapeTheme,
  SEASONAL_THEMES_BY_SEASON,
} from './services/seasonalSpecial';
import { WakeLockManager } from './services/wakeLock';
import {
  resolveCanvasDeviceDpr,
  resolveMaxCacheEdge,
} from './services/wallpaperQuality';
import {
  buildForecastCacheKey,
  DEFAULT_SUNRISE_MIN,
  DEFAULT_SUNSET_MIN,
  fetchForecastForLocation,
  getLocalDateString,
  loadCachedForecast,
  loadSavedLocation,
  requestBrowserLocation,
  saveLocation,
  weatherLabelKo,
} from './services/weatherService';
import type {
  AquariumSettings,
  AquascapeTheme,
  EngineMetrics,
  GeocodingResult,
  SavedLocation,
  WallpaperQuality,
} from './types/aquarium';
import { AquariumCanvas } from './ui/AquariumCanvas';
import { FeedingBadge } from './ui/FeedingBadge';
import { FullscreenButton } from './ui/FullscreenButton';
import { SettingsButton } from './ui/SettingsButton';
import { SettingsPanel } from './ui/SettingsPanel';
import { SoundUnlockBadge } from './ui/SoundUnlockBadge';

interface AndroidAquariumBridge {
  openLiveWallpaperPicker?: () => void;
  notifySettingsChanged?: () => void;
}

interface AquariumDebugHandle {
  getMetrics: () => EngineMetrics;
  getSettings: () => AquariumSettings;
  updateSettings: (patch: Partial<AquariumSettings>) => void;
  openSettings: () => void;
  closeSettings: () => void;
  toggleFullscreen: () => Promise<boolean>;
  tapGlass: (x: number, y: number) => void;
  dropPellet: (x: number) => void;
  placeWafer: (x: number, y: number) => void;
  advancePixelShift: () => void;
  getFishBoundsCheck: () => { outOfBoundsCount: number; totalCount: number };
  setWallpaperPaused: (paused: boolean) => void;
  reloadSettingsFromStorage: () => void;
  onWallpaperWake: () => void;
  setAppForeground: (foreground: boolean) => void;
}

declare global {
  interface Window {
    __AQUARIUM__?: AquariumDebugHandle;
    AndroidAquarium?: AndroidAquariumBridge;
  }
}

export function App() {
  const [isWallpaperMode] = useState(
    () =>
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('wallpaper') === '1'
  );
  const [isSilentMode] = useState(
    () =>
      typeof window !== 'undefined' &&
      (new URLSearchParams(window.location.search).get('wallpaper') === '1' ||
        new URLSearchParams(window.location.search).get('silent') === '1')
  );
  const [canSetLiveWallpaper] = useState(
    () =>
      !isWallpaperMode &&
      typeof window !== 'undefined' &&
      typeof window.AndroidAquarium?.openLiveWallpaperPicker === 'function'
  );
  const [settings, setSettings] = useState<AquariumSettings>(() => loadSettings());
  const [settingsOpen, setSettingsOpen] = useState(
    () =>
      !isWallpaperMode &&
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('openSettings') === '1'
  );
  const [soundRunning, setSoundRunning] = useState(false);
  const [wakeLockActive, setWakeLockActive] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(() => isFullscreenActive());
  const [fullscreenSupported] = useState(() => isFullscreenSupported());
  const [weatherStatusText, setWeatherStatusText] = useState('위치 및 일기예보 확인 중...');

  const stageRef = useRef<HTMLElement | null>(null);
  const contextMenuCountRef = useRef(0);
  const lastWeatherDateRef = useRef<string>(getLocalDateString());
  const weatherRetryAtRef = useRef(0);
  const weatherFailCountRef = useRef(0);
  const firstGestureHandledRef = useRef(false);
  const appForegroundRef = useRef(
    typeof document === 'undefined' ? true : document.visibilityState !== 'hidden'
  );
  const wallpaperPausedRef = useRef(false);
  const lastAutoChangeAtRef = useRef<number>(0);
  const lastStorageRawRef = useRef<string | null>(
    typeof window !== 'undefined' ? window.localStorage.getItem('aquarium_settings_v1') : null
  );

  const settingsRef = useRef(settings);
  const lastRegularThemeRef = useRef<AquascapeTheme>(
    isSeasonalAquascapeTheme(settings.aquascapeTheme)
      ? 'planted'
      : settings.aquascapeTheme
  );
  useEffect(() => {
    settingsRef.current = settings;
    if (!isSeasonalAquascapeTheme(settings.aquascapeTheme)) {
      lastRegularThemeRef.current = settings.aquascapeTheme;
    }
    if (!isWallpaperMode) {
      saveSettings(settings);
      window.AndroidAquarium?.notifySettingsChanged?.();
    }
  }, [settings, isWallpaperMode]);

  const [engine] = useState(() => {
    const cssW =
      typeof window !== 'undefined' && window.innerWidth > 0 ? window.innerWidth : 1280;
    const cssH =
      typeof window !== 'undefined' && window.innerHeight > 0 ? window.innerHeight : 800;
    const deviceDpr = resolveCanvasDeviceDpr(
      cssW,
      cssH,
      typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1,
      isWallpaperMode,
      settings.wallpaperQuality
    );
    const initZoom = clamp(settings.zoomScale || 1, 0.4, 2.5);
    const worldW = Math.max(120, Math.round(cssW / initZoom));
    const worldH = Math.max(120, Math.round(cssH / initZoom));
    const renderDpr = Math.max((cssW * deviceDpr) / worldW, (cssH * deviceDpr) / worldH);
    return new AquariumEngine(worldW, worldH, renderDpr, settings, cssW, cssH);
  });

  const realisticRendererRef = useRef<RealisticRenderer | null>(null);
  const pixelRendererRef = useRef<PixelRenderer | null>(null);
  const loopRef = useRef<FrameLoop | null>(null);
  const soundRef = useRef<SoundEngine | null>(null);
  const wakeLockRef = useRef<WakeLockManager | null>(null);

  const getRendererForStyle = useCallback(
    (
      style: AquariumSettings['artStyle'],
      wallpaperQuality: WallpaperQuality = settingsRef.current.wallpaperQuality
    ): AquariumRenderer => {
      if (style === 'pixel') {
        if (!pixelRendererRef.current) {
          pixelRendererRef.current = new PixelRenderer();
        }
        return pixelRendererRef.current;
      }
      const maxEdge = resolveMaxCacheEdge(isWallpaperMode, wallpaperQuality);
      if (!realisticRendererRef.current) {
        realisticRendererRef.current = new RealisticRenderer(maxEdge);
      } else {
        realisticRendererRef.current.setMaxCacheEdge(maxEdge);
      }
      return realisticRendererRef.current;
    },
    [isWallpaperMode]
  );

  const syncDomTelemetry = useCallback(() => {
    if (isWallpaperMode) return;
    const stage = stageRef.current;
    if (!stage) return;

    const metrics = engine.getMetrics(
      loopRef.current?.getMeasuredFps() ?? 0,
      settingsRef.current
    );
    const active = engine.fish.fishes.filter((f) => !f.leaving);
    const outOfBounds = active.filter(
      (f) =>
        f.x < 0 ||
        f.x > engine.bounds.width ||
        f.y < engine.bounds.waterSurfaceY ||
        f.y > engine.bounds.height
    ).length;

    const sampleFish = active
      .slice(0, 2)
      .map((f) => `${f.id}:${f.x.toFixed(1)}:${f.y.toFixed(1)}`)
      .join(',');

    // OLED 번인 방지 픽셀 시프트 HTML UI 변수 동기화
    document.documentElement.style.setProperty(
      '--oled-shift-x',
      `${metrics.pixelShift.x}px`
    );
    document.documentElement.style.setProperty(
      '--oled-shift-y',
      `${metrics.pixelShift.y}px`
    );

    const activeRenderer = getRendererForStyle(metrics.artStyle);

    stage.setAttribute('data-fps', String(metrics.fps));
    stage.setAttribute(
      'data-raf-fps',
      String(loopRef.current?.getMeasuredRafFps() ?? 0)
    );
    stage.setAttribute(
      'data-frame-cost-ms',
      String(loopRef.current?.getAverageFrameCostMs() ?? 0)
    );
    stage.setAttribute('data-target-fps', String(metrics.targetFps));
    stage.setAttribute('data-art-style', metrics.artStyle);
    stage.setAttribute('data-aquascape-theme', metrics.aquascapeTheme);
    stage.setAttribute(
      'data-cache-rebuilds',
      String(activeRenderer.getCacheRebuildCount())
    );
    if (pixelRendererRef.current && metrics.artStyle === 'pixel') {
      const grid = pixelRendererRef.current.getGridSpec();
      stage.setAttribute('data-pixel-scale', String(grid.scale));
      stage.setAttribute('data-pixel-grid', `${grid.lowResW}x${grid.lowResH}`);
    } else {
      stage.setAttribute('data-pixel-scale', '0');
      stage.setAttribute('data-pixel-grid', 'none');
    }

    stage.setAttribute('data-bounds', `${metrics.width}x${metrics.height}`);
    stage.setAttribute('data-water-y', String(metrics.waterSurfaceY));
    stage.setAttribute('data-fish-count', String(metrics.fishCount));
    stage.setAttribute('data-fish-ids', metrics.fishIds.join(','));
    stage.setAttribute('data-fish-sample-pos', sampleFish);
    stage.setAttribute('data-cleaner-count', String(metrics.cleanerCount));
    stage.setAttribute('data-pellet-count', String(metrics.pelletCount));
    stage.setAttribute(
      'data-pellet-ids',
      engine.food.pellets.map((p) => p.id).join(',')
    );
    stage.setAttribute('data-wafer-count', String(metrics.waferCount));
    stage.setAttribute(
      'data-wafer-ids',
      engine.food.wafers.map((w) => w.id).join(',')
    );
    stage.setAttribute(
      'data-wafer-amounts',
      engine.food.wafers.map((w) => w.amount.toFixed(2)).join(',')
    );
    stage.setAttribute('data-ripple-count', String(metrics.rippleCount));
    stage.setAttribute('data-air-pump', engine.airPump.state.style);
    stage.setAttribute('data-bubble-count', String(metrics.bubbleCount));
    stage.setAttribute('data-fountain-drops', String(metrics.fountainDropCount));
    stage.setAttribute('data-season', metrics.resolvedSeason);
    stage.setAttribute('data-lighting', metrics.resolvedLighting);
    stage.setAttribute('data-night-factor', metrics.nightFactor.toFixed(2));
    stage.setAttribute('data-weather', engine.weather.mode);
    stage.setAttribute('data-effective-weather', metrics.effectiveWeather);
    stage.setAttribute('data-weather-particles', String(metrics.weatherParticleCount));
    stage.setAttribute(
      'data-pixel-shift',
      `${metrics.pixelShift.x},${metrics.pixelShift.y}`
    );
    stage.setAttribute(
      'data-audio-state',
      soundRef.current?.isRunning() ? 'running' : 'locked'
    );
    stage.setAttribute(
      'data-wake-lock',
      wakeLockRef.current?.isActive() ? 'on' : 'off'
    );
    stage.setAttribute('data-fullscreen', isFullscreenActive() ? 'on' : 'off');
    stage.setAttribute('data-out-of-bounds', String(outOfBounds));
    stage.setAttribute(
      'data-contextmenu-prevented',
      String(contextMenuCountRef.current)
    );
  }, [engine, getRendererForStyle, isWallpaperMode]);

  const syncAudioWithSettings = useCallback(
    (s: AquariumSettings) => {
      const sound = soundRef.current;
      if (!sound) return;
      sound.setMasterMuted(s.soundMuted);
      sound.setChannelVolumes({
        fountain: s.volumeFountain,
        bubbles: s.volumeBubbles,
        rain: s.volumeRain,
        tap: s.volumeTap,
      });
      sound.setRainActive(engine.getEffectiveWeather() === 'rain');
    },
    [engine]
  );

  const syncForecast = useCallback(
    async (explicitLocation?: SavedLocation, forceGeoRequest = false) => {
      const today = getLocalDateString();
      // 진행 중 중복 요청을 막기 위해 먼저 기록하고, 실패하면 되돌려 재시도하게 한다.
      lastWeatherDateRef.current = today;
      const scheduleRetry = () => {
        const delayMin = Math.min(30, 2 ** weatherFailCountRef.current);
        weatherFailCountRef.current += 1;
        weatherRetryAtRef.current = Date.now() + delayMin * 60_000;
        lastWeatherDateRef.current = '';
      };

      let targetLoc = explicitLocation ?? loadSavedLocation();

      if (!targetLoc) {
        const cachedFallback = loadCachedForecast();
        if (isWallpaperMode) {
          if (cachedFallback) {
            engine.setForecastWeather(cachedFallback.weather);
            engine.setSunTimes(cachedFallback.sunriseMin, cachedFallback.sunsetMin);
          } else {
            engine.setForecastWeather('clear');
            engine.setSunTimes(DEFAULT_SUNRISE_MIN, DEFAULT_SUNSET_MIN);
          }
          return;
        }
        if (forceGeoRequest || typeof navigator !== 'undefined') {
          try {
            targetLoc = await requestBrowserLocation();
            saveLocation(targetLoc);
          } catch (err) {
            const msg = err instanceof Error ? err.message : '';
            if (msg === 'LOCATION_UNAVAILABLE') scheduleRetry();
            if (cachedFallback) {
              engine.setForecastWeather(cachedFallback.weather);
              engine.setSunTimes(cachedFallback.sunriseMin, cachedFallback.sunsetMin);
              syncAudioWithSettings(settingsRef.current);
              setWeatherStatusText(
                `마지막 예보 유지 중 · ${cachedFallback.cityName} · ${weatherLabelKo(cachedFallback.weather)}`
              );
            } else {
              engine.setForecastWeather('clear');
              engine.setSunTimes(DEFAULT_SUNRISE_MIN, DEFAULT_SUNSET_MIN);
              syncAudioWithSettings(settingsRef.current);
              setWeatherStatusText(
                msg === 'PERMISSION_DENIED'
                  ? '위치 권한 없음 · 맑음으로 표시 중'
                  : '위치 확인 불가 · 맑음으로 표시 중 (도시를 검색해 주세요)'
              );
            }
            return;
          }
        }
      }

      if (!targetLoc) return;

      const cacheKey = buildForecastCacheKey(today, targetLoc.lat, targetLoc.lon);
      const cached = loadCachedForecast();
      if (cached && cached.cacheKey === cacheKey) {
        weatherFailCountRef.current = 0;
        weatherRetryAtRef.current = 0;
        engine.setForecastWeather(cached.weather);
        engine.setSunTimes(cached.sunriseMin, cached.sunsetMin);
        syncAudioWithSettings(settingsRef.current);
        setWeatherStatusText(
          `연동됨 · ${cached.cityName} · 오늘: ${weatherLabelKo(cached.weather)}`
        );
        return;
      }

      try {
        const fresh = await fetchForecastForLocation(targetLoc, today);
        weatherFailCountRef.current = 0;
        weatherRetryAtRef.current = 0;
        engine.setForecastWeather(fresh.weather);
        engine.setSunTimes(fresh.sunriseMin, fresh.sunsetMin);
        syncAudioWithSettings(settingsRef.current);
        setWeatherStatusText(
          `연동됨 · ${fresh.cityName} · 오늘: ${weatherLabelKo(fresh.weather)}`
        );
      } catch {
        scheduleRetry();
        if (cached) {
          engine.setForecastWeather(cached.weather);
          engine.setSunTimes(cached.sunriseMin, cached.sunsetMin);
          setWeatherStatusText(
            `오프라인 · 마지막 예보 유지 중 (${cached.cityName} · ${weatherLabelKo(cached.weather)})`
          );
        } else {
          engine.setForecastWeather('clear');
          engine.setSunTimes(DEFAULT_SUNRISE_MIN, DEFAULT_SUNSET_MIN);
          setWeatherStatusText('오프라인 · 기본 맑음으로 표시 중');
        }
        syncAudioWithSettings(settingsRef.current);
      }
    },
    [engine, isWallpaperMode, syncAudioWithSettings]
  );

  const handleFirstOrAnyGesture = useCallback(() => {
    if (!isSilentMode && appForegroundRef.current) {
      void soundRef.current?.unlockAndResume();
    }
    if (
      !isWallpaperMode &&
      (!firstGestureHandledRef.current || !wakeLockRef.current?.isActive())
    ) {
      firstGestureHandledRef.current = true;
      void wakeLockRef.current?.request();
    }
  }, [isSilentMode, isWallpaperMode]);

  const handleToggleFullscreen = useCallback(() => {
    handleFirstOrAnyGesture();
    void toggleFullscreen(document.documentElement);
  }, [handleFirstOrAnyGesture]);

  const updateSettings = useCallback(
    (patch: Partial<AquariumSettings>) => {
      handleFirstOrAnyGesture();
      setSettings((prev) => {
        const next = { ...prev, ...patch };
        if (
          patch.aquascapeTheme &&
          isSeasonalAquascapeTheme(patch.aquascapeTheme) &&
          patch.seasonalEventEnabled === undefined
        ) {
          next.seasonalEventEnabled = true;
        }
        if (next.seasonalEventEnabled !== prev.seasonalEventEnabled) {
          engine.setSeasonalEventEnabled(next.seasonalEventEnabled);
        }
        if (patch.seasonMode && patch.seasonMode !== prev.seasonMode) {
          engine.setSeasonMode(patch.seasonMode);
        }
        next.aquascapeTheme = alignThemeToSeason(
          next.aquascapeTheme,
          next.seasonalEventEnabled,
          engine.ambience.resolvedSeason,
          lastRegularThemeRef.current
        );
        if (!isSeasonalAquascapeTheme(next.aquascapeTheme)) {
          lastRegularThemeRef.current = next.aquascapeTheme;
        }

        const loop = loopRef.current;

        if (patch.density) {
          if (!patch.fishCounts) {
            next.fishCounts = { ...DENSITY_FISH_PRESETS[patch.density] };
          }
          if (!patch.cleanerCounts) {
            next.cleanerCounts = { ...DENSITY_CLEANER_PRESETS[patch.density] };
          }
          engine.setFishCounts(next.fishCounts);
          engine.setCleanerCounts(next.cleanerCounts);
        } else {
          if (patch.fishCounts) {
            engine.setFishCounts(next.fishCounts);
          }
          if (patch.cleanerCounts) {
            engine.setCleanerCounts(next.cleanerCounts);
          }
        }
        if (typeof patch.creatureScale === 'number' && patch.creatureScale !== prev.creatureScale) {
          engine.setCreatureScale(patch.creatureScale);
        }
        if (typeof patch.nightNeonGlow === 'boolean' && patch.nightNeonGlow !== prev.nightNeonGlow) {
          engine.setNightNeonGlow(patch.nightNeonGlow);
        }
        if (patch.wallpaperQuality && patch.wallpaperQuality !== prev.wallpaperQuality) {
          realisticRendererRef.current?.setMaxCacheEdge(
            resolveMaxCacheEdge(isWallpaperMode, next.wallpaperQuality)
          );
        }
        if (next.aquascapeTheme !== prev.aquascapeTheme) {
          engine.setAquascapeTheme(next.aquascapeTheme);
          getRendererForStyle(next.artStyle, next.wallpaperQuality).rebuildCaches(engine);
        }
        if (patch.airPumpStyle && patch.airPumpStyle !== prev.airPumpStyle) {
          engine.setAirPumpStyle(patch.airPumpStyle);
        }
        if (patch.seasonMode && patch.seasonMode !== prev.seasonMode) {
          getRendererForStyle(next.artStyle, next.wallpaperQuality).rebuildCaches(engine);
        }
        if (patch.lightingMode && patch.lightingMode !== prev.lightingMode) {
          engine.setLightingMode(patch.lightingMode);
        }
        if (patch.weatherMode && patch.weatherMode !== prev.weatherMode) {
          engine.setWeatherMode(patch.weatherMode);
        }
        if (patch.weatherPreview && patch.weatherPreview !== prev.weatherPreview) {
          engine.setWeatherPreview(patch.weatherPreview);
        }
        if (patch.artStyle && patch.artStyle !== prev.artStyle && loop) {
          const nextRenderer = getRendererForStyle(patch.artStyle, next.wallpaperQuality);
          loop.setRenderer(nextRenderer);
        }
        if (
          isWallpaperMode &&
          patch.wallpaperQuality &&
          patch.wallpaperQuality !== prev.wallpaperQuality
        ) {
          getRendererForStyle(next.artStyle, next.wallpaperQuality).rebuildCaches(engine);
        }
        if (patch.fpsMode && patch.fpsMode !== prev.fpsMode && loop) {
          loop.setFpsMode(isWallpaperMode ? 30 : patch.fpsMode);
        }

        syncAudioWithSettings(next);
        return next;
      });
      window.setTimeout(syncDomTelemetry, 0);
    },
    [engine, getRendererForStyle, handleFirstOrAnyGesture, isWallpaperMode, syncAudioWithSettings, syncDomTelemetry]
  );

  const applyRandomWallpaperScene = useCallback(() => {
    const cur = settingsRef.current;
    if (!cur.wallpaperShuffleTheme && !cur.wallpaperShuffleCreatures) return;
    const scene = generateRandomAquascapeScene({
      currentTheme: cur.aquascapeTheme,
      excludedThemes: cur.excludedRandomThemes,
      shuffleTheme: cur.wallpaperShuffleTheme,
      shuffleCreatures: cur.wallpaperShuffleCreatures,
      density: cur.randomDensity,
      currentFishCounts: cur.fishCounts,
      currentCleanerCounts: cur.cleanerCounts,
      seasonalEventEnabled: cur.seasonalEventEnabled,
      resolvedSeason: engine.ambience.resolvedSeason,
    });
    if (scene.aquascapeTheme !== cur.aquascapeTheme) {
      engine.setAquascapeTheme(scene.aquascapeTheme);
      getRendererForStyle(cur.artStyle).rebuildCaches(engine);
    }
    engine.setFishCounts(scene.fishCounts);
    engine.setCleanerCounts(scene.cleanerCounts);
    lastAutoChangeAtRef.current = Date.now();
    const next: AquariumSettings = {
      ...cur,
      aquascapeTheme: scene.aquascapeTheme,
      fishCounts: scene.fishCounts,
      cleanerCounts: scene.cleanerCounts,
    };
    settingsRef.current = next;
    setSettings(next);
    syncDomTelemetry();
  }, [engine, getRendererForStyle, syncDomTelemetry]);

  const handlePreviewRandomScene = useCallback(() => {
    const cur = settingsRef.current;
    const shuffleBoth = !cur.wallpaperShuffleTheme && !cur.wallpaperShuffleCreatures;
    const scene = generateRandomAquascapeScene({
      currentTheme: cur.aquascapeTheme,
      excludedThemes: cur.excludedRandomThemes,
      shuffleTheme: shuffleBoth || cur.wallpaperShuffleTheme,
      shuffleCreatures: shuffleBoth || cur.wallpaperShuffleCreatures,
      density: cur.randomDensity,
      currentFishCounts: cur.fishCounts,
      currentCleanerCounts: cur.cleanerCounts,
      seasonalEventEnabled: cur.seasonalEventEnabled,
      resolvedSeason: engine.ambience.resolvedSeason,
    });
    lastAutoChangeAtRef.current = Date.now();
    updateSettings({
      aquascapeTheme: scene.aquascapeTheme,
      fishCounts: scene.fishCounts,
      cleanerCounts: scene.cleanerCounts,
    });
  }, [engine, updateSettings]);

  const handleApplyCurrentSeasonSpecial = useCallback(() => {
    const cur = settingsRef.current;
    const season = engine.ambience.resolvedSeason;
    const candidates = SEASONAL_THEMES_BY_SEASON[season];
    const nextTheme =
      cur.aquascapeTheme === candidates[0] ? candidates[1] : candidates[0];
    const nextFishCounts = buildSeasonalPresetCounts(season, cur.fishCounts, cur.density);
    updateSettings({
      seasonalEventEnabled: true,
      aquascapeTheme: nextTheme,
      fishCounts: nextFishCounts,
    });
  }, [engine, updateSettings]);

  const handleCanvasReady = useCallback(
    (_canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D) => {
      if (loopRef.current) {
        loopRef.current.stop();
      }
      const renderer = getRendererForStyle(settingsRef.current.artStyle);
      const effectiveFps = isWallpaperMode ? 30 : settingsRef.current.fpsMode;
      const loop = new FrameLoop(
        engine,
        renderer,
        ctx,
        effectiveFps
      );
      loopRef.current = loop;
      if (!wallpaperPausedRef.current) {
        loop.start();
      }
      syncDomTelemetry();
    },
    [engine, getRendererForStyle, isWallpaperMode, syncDomTelemetry]
  );

  const handleResize = useCallback(
    (
      width: number,
      height: number,
      dpr: number,
      zoomScale: number,
      viewportWidth: number,
      viewportHeight: number
    ) => {
      engine.resize(width, height, dpr, zoomScale, viewportWidth, viewportHeight);
      getRendererForStyle(settingsRef.current.artStyle).rebuildCaches(engine);
      syncDomTelemetry();
    },
    [engine, getRendererForStyle, syncDomTelemetry]
  );

  useEffect(() => {
    if (lastAutoChangeAtRef.current === 0) {
      lastAutoChangeAtRef.current = Date.now();
    }
    let sound: SoundEngine | null = null;
    let wakeLock: WakeLockManager | null = null;

    if (!isSilentMode) {
      sound = new SoundEngine((running) => {
        setSoundRunning(running);
        syncDomTelemetry();
      });
      soundRef.current = sound;
      engine.setOnBubbleSurfacePop((radius) => sound?.playSurfaceBubblePop(radius));
      syncAudioWithSettings(settingsRef.current);
    } else {
      soundRef.current = null;
      engine.setOnBubbleSurfacePop(null);
    }

    if (!isWallpaperMode) {
      wakeLock = new WakeLockManager((active) => {
        setWakeLockActive(active);
        syncDomTelemetry();
      });
      wakeLockRef.current = wakeLock;
      void wakeLock.request();
    } else {
      wakeLockRef.current = null;
    }

    const setAppForeground = (foreground: boolean) => {
      appForegroundRef.current = foreground;
      if (!foreground) {
        sound?.suspendForBackground();
        if (!isWallpaperMode) {
          loopRef.current?.stop();
          if (wakeLock) {
            void wakeLock.release();
          }
        }
      } else {
        if (!isWallpaperMode) {
          loopRef.current?.start();
          void wakeLock?.request();
        }
        if (!isSilentMode) {
          void sound?.handleVisibilityResume();
        }
      }
      syncDomTelemetry();
    };

    const unsubscribeFullscreen = subscribeFullscreenChange((active) => {
      setIsFullscreen(active);
      syncDomTelemetry();
    });

    queueMicrotask(() => {
      void syncForecast();
    });

    // 단일 자정 setTimeout 대신 60초 주기 및 visibilitychange 복귀 시 날짜 변경 검사
    const checkDateRollover = () => {
      const currentDate = getLocalDateString();
      if (
        currentDate !== lastWeatherDateRef.current &&
        Date.now() >= weatherRetryAtRef.current
      ) {
        void syncForecast();
      }
    };
    const handleOnline = () => {
      weatherRetryAtRef.current = 0;
      checkDateRollover();
    };

    const rolloverInterval = window.setInterval(checkDateRollover, 60000);
    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        setAppForeground(false);
      } else if (document.visibilityState === 'visible') {
        appForegroundRef.current = true;
        if (!isWallpaperMode) {
          loopRef.current?.start();
          void wakeLock?.request();
        }
        if (!isSilentMode) {
          void sound?.handleVisibilityResume();
        }
        checkDateRollover();
      }
    };
    const handlePageHide = () => {
      setAppForeground(false);
    };
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pagehide', handlePageHide);
    window.addEventListener('online', handleOnline);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (isWallpaperMode) return;
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key !== 'f' && e.key !== 'F') return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      e.preventDefault();
      handleToggleFullscreen();
    };
    window.addEventListener('keydown', handleKeyDown);

    window.__AQUARIUM__ = {
      getMetrics: () =>
        engine.getMetrics(loopRef.current?.getMeasuredFps() ?? 0, settingsRef.current),
      getSettings: () => settingsRef.current,
      updateSettings,
      openSettings: () => {
        if (!isWallpaperMode) setSettingsOpen(true);
      },
      closeSettings: () => setSettingsOpen(false),
      toggleFullscreen: () => {
        handleFirstOrAnyGesture();
        return toggleFullscreen(document.documentElement);
      },
      tapGlass: (x, y) => {
        if (isWallpaperMode) return;
        const wx = (x / Math.max(1, window.innerWidth)) * engine.bounds.width;
        const wy = (y / Math.max(1, window.innerHeight)) * engine.bounds.height;
        engine.handleGlassTap(wx, wy);
        sound?.playGlassTap();
        syncDomTelemetry();
      },
      dropPellet: (x) => {
        engine.dropPellet(x);
        syncDomTelemetry();
      },
      placeWafer: (x, y) => {
        engine.placeWafer(x, y);
        syncDomTelemetry();
      },
      advancePixelShift: () => {
        engine.pixelShift.advance();
        syncDomTelemetry();
      },
      getFishBoundsCheck: () => {
        const b = engine.bounds;
        const active = engine.fish.fishes.filter((f) => !f.leaving);
        const out = active.filter(
          (f) => f.x < 0 || f.x > b.width || f.y < b.waterSurfaceY || f.y > b.height
        );
        return { outOfBoundsCount: out.length, totalCount: active.length };
      },
      setWallpaperPaused: (paused: boolean) => {
        wallpaperPausedRef.current = paused;
        const loop = loopRef.current;
        if (!loop) return;
        if (paused) {
          loop.stop();
        } else {
          loop.start();
          if (isWallpaperMode) {
            const cur = settingsRef.current;
            if (
              (cur.wallpaperChangeMode === 'interval' || cur.wallpaperChangeMode === 'both') &&
              Date.now() - lastAutoChangeAtRef.current >= cur.wallpaperChangeIntervalMin * 60_000
            ) {
              applyRandomWallpaperScene();
            }
          }
        }
      },
      onWallpaperWake: () => {
        if (!isWallpaperMode) return;
        const cur = settingsRef.current;
        const elapsed = Date.now() - lastAutoChangeAtRef.current;
        if (
          (cur.wallpaperChangeMode === 'onWake' || cur.wallpaperChangeMode === 'both') &&
          elapsed >= 2500
        ) {
          applyRandomWallpaperScene();
        } else if (
          cur.wallpaperChangeMode === 'interval' &&
          elapsed >= cur.wallpaperChangeIntervalMin * 60_000
        ) {
          applyRandomWallpaperScene();
        }
      },
      reloadSettingsFromStorage: () => {
        const rawNow = window.localStorage.getItem('aquarium_settings_v1');
        if (rawNow === lastStorageRawRef.current) return;
        lastStorageRawRef.current = rawNow;

        const prevArtStyle = settingsRef.current.artStyle;
        const reloaded = loadSettings();
        engine.setSeasonMode(reloaded.seasonMode);
        engine.setSeasonalEventEnabled(reloaded.seasonalEventEnabled);
        const effectiveTheme = alignThemeToSeason(
          reloaded.aquascapeTheme,
          reloaded.seasonalEventEnabled,
          engine.ambience.resolvedSeason,
          lastRegularThemeRef.current
        );
        const effectiveReloaded =
          effectiveTheme === reloaded.aquascapeTheme
            ? reloaded
            : { ...reloaded, aquascapeTheme: effectiveTheme };
        settingsRef.current = effectiveReloaded;
        engine.setAquascapeTheme(effectiveReloaded.aquascapeTheme);
        engine.setFishCounts(effectiveReloaded.fishCounts);
        engine.setCleanerCounts(effectiveReloaded.cleanerCounts);
        engine.setCreatureScale(effectiveReloaded.creatureScale);
        engine.setNightNeonGlow(effectiveReloaded.nightNeonGlow);
        engine.setAirPumpStyle(effectiveReloaded.airPumpStyle);
        engine.setLightingMode(effectiveReloaded.lightingMode);
        engine.setWeatherMode(effectiveReloaded.weatherMode);

        realisticRendererRef.current?.setMaxCacheEdge(
          resolveMaxCacheEdge(isWallpaperMode, reloaded.wallpaperQuality)
        );
        const targetRenderer = getRendererForStyle(
          reloaded.artStyle,
          reloaded.wallpaperQuality
        );
        const loop = loopRef.current;
        if (loop) {
          if (prevArtStyle !== reloaded.artStyle) {
            loop.setRenderer(targetRenderer);
          } else {
            targetRenderer.rebuildCaches(engine);
          }
          loop.setFpsMode(isWallpaperMode ? 30 : reloaded.fpsMode);
        } else {
          targetRenderer.rebuildCaches(engine);
        }

        lastAutoChangeAtRef.current = Date.now();
        setSettings(effectiveReloaded);
        void syncForecast();
        syncDomTelemetry();
      },
      setAppForeground,
    };

    const telemetryTimer = isWallpaperMode
      ? null
      : window.setInterval(syncDomTelemetry, 120);
    const wallpaperAutoTimer = isWallpaperMode
      ? window.setInterval(() => {
          if (wallpaperPausedRef.current) return;
          const cur = settingsRef.current;
          if (
            (cur.wallpaperChangeMode === 'interval' || cur.wallpaperChangeMode === 'both') &&
            Date.now() - lastAutoChangeAtRef.current >= cur.wallpaperChangeIntervalMin * 60_000
          ) {
            applyRandomWallpaperScene();
          }
        }, 30000)
      : null;

    return () => {
      if (telemetryTimer !== null) {
        window.clearInterval(telemetryTimer);
      }
      if (wallpaperAutoTimer !== null) {
        window.clearInterval(wallpaperAutoTimer);
      }
      window.clearInterval(rolloverInterval);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pagehide', handlePageHide);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('keydown', handleKeyDown);
      unsubscribeFullscreen();
      engine.setOnBubbleSurfacePop(null);
      loopRef.current?.stop();
      loopRef.current = null;
      realisticRendererRef.current?.dispose();
      realisticRendererRef.current = null;
      pixelRendererRef.current?.dispose();
      pixelRendererRef.current = null;
      sound?.dispose();
      soundRef.current = null;
      if (wakeLock) {
        void wakeLock.release();
      }
      wakeLockRef.current = null;
      delete window.__AQUARIUM__;
    };
  }, [
    applyRandomWallpaperScene,
    engine,
    getRendererForStyle,
    handleFirstOrAnyGesture,
    handleToggleFullscreen,
    isSilentMode,
    isWallpaperMode,
    syncAudioWithSettings,
    syncDomTelemetry,
    syncForecast,
    updateSettings,
  ]);

  return (
    <main ref={stageRef} id="aquarium-stage" className="aquarium-stage">
      <AquariumCanvas
        engine={engine}
        settings={settings}
        isWallpaperMode={isWallpaperMode}
        disableLongPress={isWallpaperMode}
        onCanvasReady={handleCanvasReady}
        onResize={handleResize}
        onOpenSettings={() => {
          if (isWallpaperMode) return;
          handleFirstOrAnyGesture();
          setSettingsOpen(true);
        }}
        onUserGesture={handleFirstOrAnyGesture}
        onGlassTap={() => soundRef.current?.playGlassTap()}
        onContextMenuPrevented={() => {
          contextMenuCountRef.current += 1;
          syncDomTelemetry();
        }}
      />

      {!isSilentMode && !soundRunning && (
        <SoundUnlockBadge
          onEnableSound={() => {
            handleFirstOrAnyGesture();
          }}
        />
      )}

      {!isWallpaperMode && (
        <div className="hud-top-right">
          {settings.feedingMode && !settingsOpen && (
            <FeedingBadge
              foodType={settings.foodType}
              onExitFeeding={() => updateSettings({ feedingMode: false })}
            />
          )}
          {fullscreenSupported && (
            <FullscreenButton
              isFullscreen={isFullscreen}
              onClick={handleToggleFullscreen}
            />
          )}
          <SettingsButton
            isOpen={settingsOpen}
            onClick={() => {
              handleFirstOrAnyGesture();
              setSettingsOpen((open) => !open);
            }}
          />
        </div>
      )}

      {!isWallpaperMode && (
        <SettingsPanel
          isOpen={settingsOpen}
          settings={settings}
          resolvedSeason={engine.ambience.resolvedSeason}
          resolvedLighting={engine.ambience.resolvedLighting}
          weatherStatusText={weatherStatusText}
          wakeLockActive={wakeLockActive}
          isFullscreen={isFullscreen}
          fullscreenSupported={fullscreenSupported}
          canSetLiveWallpaper={canSetLiveWallpaper}
          onOpenLiveWallpaperPicker={() => {
            appForegroundRef.current = false;
            soundRef.current?.suspendForBackground();
            window.AndroidAquarium?.openLiveWallpaperPicker?.();
          }}
          onPreviewRandomScene={handlePreviewRandomScene}
          onApplyCurrentSeasonSpecial={handleApplyCurrentSeasonSpecial}
          onClose={() => setSettingsOpen(false)}
          onUpdateSettings={updateSettings}
          onToggleFullscreen={handleToggleFullscreen}
          onUseGeolocation={() => {
            handleFirstOrAnyGesture();
            void (async () => {
              try {
                const loc = await requestBrowserLocation();
                saveLocation(loc);
                await syncForecast(loc);
              } catch {
                setWeatherStatusText('위치 권한 없음 · 맑음 또는 기존 예보로 표시 중');
              }
            })();
          }}
          onSelectCity={(city: GeocodingResult) => {
            handleFirstOrAnyGesture();
            const loc: SavedLocation = {
              lat: Number(city.latitude.toFixed(4)),
              lon: Number(city.longitude.toFixed(4)),
              cityName: city.name,
              source: 'city',
            };
            saveLocation(loc);
            void syncForecast(loc);
          }}
        />
      )}
    </main>
  );
}

export default App;
