import { useCallback, useEffect, useRef, useState } from 'react';
import { SoundEngine } from './audio/SoundEngine';
import { AquariumEngine } from './engine/AquariumEngine';
import { DENSITY_CLEANER_PRESETS } from './engine/cleanerSystem';
import { DENSITY_FISH_PRESETS } from './engine/fishSystem';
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
import { WakeLockManager } from './services/wakeLock';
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
  EngineMetrics,
  GeocodingResult,
  SavedLocation,
} from './types/aquarium';
import { AquariumCanvas } from './ui/AquariumCanvas';
import { FeedingBadge } from './ui/FeedingBadge';
import { FullscreenButton } from './ui/FullscreenButton';
import { SettingsButton } from './ui/SettingsButton';
import { SettingsPanel } from './ui/SettingsPanel';
import { SoundUnlockBadge } from './ui/SoundUnlockBadge';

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
}

declare global {
  interface Window {
    __AQUARIUM__?: AquariumDebugHandle;
  }
}

export function App() {
  const [settings, setSettings] = useState<AquariumSettings>(() => loadSettings());
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [soundRunning, setSoundRunning] = useState(false);
  const [wakeLockActive, setWakeLockActive] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(() => isFullscreenActive());
  const [fullscreenSupported] = useState(() => isFullscreenSupported());
  const [weatherStatusText, setWeatherStatusText] = useState('위치 및 일기예보 확인 중...');

  const stageRef = useRef<HTMLElement | null>(null);
  const contextMenuCountRef = useRef(0);
  const lastWeatherDateRef = useRef<string>(getLocalDateString());
  const firstGestureHandledRef = useRef(false);

  const settingsRef = useRef(settings);
  useEffect(() => {
    settingsRef.current = settings;
    saveSettings(settings);
  }, [settings]);

  const [engine] = useState(
    () =>
      new AquariumEngine(
        typeof window !== 'undefined' ? window.innerWidth : 1280,
        typeof window !== 'undefined' ? window.innerHeight : 800,
        typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 3) : 1,
        settings
      )
  );

  const realisticRendererRef = useRef<RealisticRenderer | null>(null);
  const pixelRendererRef = useRef<PixelRenderer | null>(null);
  const loopRef = useRef<FrameLoop | null>(null);
  const soundRef = useRef<SoundEngine | null>(null);
  const wakeLockRef = useRef<WakeLockManager | null>(null);

  const getRendererForStyle = useCallback(
    (style: AquariumSettings['artStyle']): AquariumRenderer => {
      if (style === 'pixel') {
        if (!pixelRendererRef.current) {
          pixelRendererRef.current = new PixelRenderer();
        }
        return pixelRendererRef.current;
      }
      if (!realisticRendererRef.current) {
        realisticRendererRef.current = new RealisticRenderer();
      }
      return realisticRendererRef.current;
    },
    []
  );

  const syncDomTelemetry = useCallback(() => {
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
  }, [engine, getRendererForStyle]);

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
      lastWeatherDateRef.current = today;

      let targetLoc = explicitLocation ?? loadSavedLocation();

      if (!targetLoc) {
        const cachedFallback = loadCachedForecast();
        if (forceGeoRequest || typeof navigator !== 'undefined') {
          try {
            targetLoc = await requestBrowserLocation();
            saveLocation(targetLoc);
          } catch (err) {
            const msg = err instanceof Error ? err.message : '';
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
        engine.setForecastWeather(fresh.weather);
        engine.setSunTimes(fresh.sunriseMin, fresh.sunsetMin);
        syncAudioWithSettings(settingsRef.current);
        setWeatherStatusText(
          `연동됨 · ${fresh.cityName} · 오늘: ${weatherLabelKo(fresh.weather)}`
        );
      } catch {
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
    [engine, syncAudioWithSettings]
  );

  const handleFirstOrAnyGesture = useCallback(() => {
    void soundRef.current?.unlockAndResume();
    if (!firstGestureHandledRef.current || !wakeLockRef.current?.isActive()) {
      firstGestureHandledRef.current = true;
      void wakeLockRef.current?.request();
    }
  }, []);

  const handleToggleFullscreen = useCallback(() => {
    handleFirstOrAnyGesture();
    void toggleFullscreen(document.documentElement);
  }, [handleFirstOrAnyGesture]);

  const updateSettings = useCallback(
    (patch: Partial<AquariumSettings>) => {
      handleFirstOrAnyGesture();
      setSettings((prev) => {
        const next = { ...prev, ...patch };
        const loop = loopRef.current;

        if (patch.density && patch.density !== prev.density) {
          if (!patch.fishCounts) {
            next.fishCounts = { ...DENSITY_FISH_PRESETS[patch.density] };
          }
          if (!patch.cleanerCounts) {
            next.cleanerCounts = { ...DENSITY_CLEANER_PRESETS[patch.density] };
          }
          engine.setDensity(patch.density);
        }
        if (patch.fishCounts) {
          engine.setFishCounts(next.fishCounts);
        }
        if (patch.cleanerCounts) {
          engine.setCleanerCounts(next.cleanerCounts);
        }
        if (patch.aquascapeTheme && patch.aquascapeTheme !== prev.aquascapeTheme) {
          engine.setAquascapeTheme(patch.aquascapeTheme);
          getRendererForStyle(next.artStyle).rebuildCaches(engine);
        }
        if (patch.airPumpStyle && patch.airPumpStyle !== prev.airPumpStyle) {
          engine.setAirPumpStyle(patch.airPumpStyle);
        }
        if (patch.seasonMode && patch.seasonMode !== prev.seasonMode) {
          engine.setSeasonMode(patch.seasonMode);
          getRendererForStyle(next.artStyle).rebuildCaches(engine);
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
          const nextRenderer = getRendererForStyle(patch.artStyle);
          loop.setRenderer(nextRenderer);
        }
        if (patch.fpsMode && patch.fpsMode !== prev.fpsMode && loop) {
          loop.setFpsMode(patch.fpsMode);
        }

        syncAudioWithSettings(next);
        return next;
      });
      window.setTimeout(syncDomTelemetry, 0);
    },
    [engine, getRendererForStyle, handleFirstOrAnyGesture, syncAudioWithSettings, syncDomTelemetry]
  );

  const handleCanvasReady = useCallback(
    (_canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D) => {
      if (loopRef.current) {
        loopRef.current.stop();
      }
      const renderer = getRendererForStyle(settingsRef.current.artStyle);
      const loop = new FrameLoop(
        engine,
        renderer,
        ctx,
        settingsRef.current.fpsMode
      );
      loopRef.current = loop;
      loop.start();
      syncDomTelemetry();
    },
    [engine, getRendererForStyle, syncDomTelemetry]
  );

  const handleResize = useCallback(
    (width: number, height: number, dpr: number) => {
      engine.resize(width, height, dpr);
      getRendererForStyle(settingsRef.current.artStyle).rebuildCaches(engine);
      syncDomTelemetry();
    },
    [engine, getRendererForStyle, syncDomTelemetry]
  );

  useEffect(() => {
    const sound = new SoundEngine((running) => {
      setSoundRunning(running);
      syncDomTelemetry();
    });
    soundRef.current = sound;
    engine.setOnBubbleSurfacePop((radius) => sound.playSurfaceBubblePop(radius));
    syncAudioWithSettings(settingsRef.current);

    const wakeLock = new WakeLockManager((active) => {
      setWakeLockActive(active);
      syncDomTelemetry();
    });
    wakeLockRef.current = wakeLock;
    void wakeLock.request();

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
      if (currentDate !== lastWeatherDateRef.current) {
        void syncForecast();
      }
    };

    const rolloverInterval = window.setInterval(checkDateRollover, 60000);
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void wakeLock.request();
        void sound.handleVisibilityResume();
        checkDateRollover();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    const handleKeyDown = (e: KeyboardEvent) => {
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
      openSettings: () => setSettingsOpen(true),
      closeSettings: () => setSettingsOpen(false),
      toggleFullscreen: () => {
        handleFirstOrAnyGesture();
        return toggleFullscreen(document.documentElement);
      },
      tapGlass: (x, y) => {
        engine.handleGlassTap(x, y);
        sound.playGlassTap();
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
    };

    const telemetryTimer = window.setInterval(syncDomTelemetry, 120);

    return () => {
      window.clearInterval(telemetryTimer);
      window.clearInterval(rolloverInterval);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('keydown', handleKeyDown);
      unsubscribeFullscreen();
      engine.setOnBubbleSurfacePop(null);
      loopRef.current?.stop();
      loopRef.current = null;
      realisticRendererRef.current?.dispose();
      realisticRendererRef.current = null;
      pixelRendererRef.current?.dispose();
      pixelRendererRef.current = null;
      sound.dispose();
      soundRef.current = null;
      void wakeLock.release();
      wakeLockRef.current = null;
      delete window.__AQUARIUM__;
    };
  }, [
    engine,
    handleFirstOrAnyGesture,
    handleToggleFullscreen,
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
        onCanvasReady={handleCanvasReady}
        onResize={handleResize}
        onOpenSettings={() => {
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

      {!soundRunning && (
        <SoundUnlockBadge
          onEnableSound={() => {
            handleFirstOrAnyGesture();
          }}
        />
      )}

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

      <SettingsPanel
        isOpen={settingsOpen}
        settings={settings}
        resolvedSeason={engine.ambience.resolvedSeason}
        resolvedLighting={engine.ambience.resolvedLighting}
        weatherStatusText={weatherStatusText}
        wakeLockActive={wakeLockActive}
        isFullscreen={isFullscreen}
        fullscreenSupported={fullscreenSupported}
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
    </main>
  );
}

export default App;
