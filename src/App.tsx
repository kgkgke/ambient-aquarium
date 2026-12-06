import { useCallback, useEffect, useRef, useState } from 'react';
import { AquariumEngine } from './engine/AquariumEngine';
import { FrameLoop } from './loop/FrameLoop';
import type { AquariumRenderer } from './renderer/AquariumRenderer';
import { PixelRenderer } from './renderer/PixelRenderer';
import { RealisticRenderer } from './renderer/RealisticRenderer';
import type { AquariumSettings, EngineMetrics } from './types/aquarium';
import { AquariumCanvas } from './ui/AquariumCanvas';
import { FeedingBadge } from './ui/FeedingBadge';
import { SettingsButton } from './ui/SettingsButton';
import { SettingsPanel } from './ui/SettingsPanel';

interface AquariumDebugHandle {
  getMetrics: () => EngineMetrics;
  getSettings: () => AquariumSettings;
  updateSettings: (patch: Partial<AquariumSettings>) => void;
  openSettings: () => void;
  closeSettings: () => void;
  tapGlass: (x: number, y: number) => void;
  dropPellet: (x: number) => void;
  placeWafer: (x: number, y: number) => void;
  getFishBoundsCheck: () => { outOfBoundsCount: number; totalCount: number };
}

declare global {
  interface Window {
    __AQUARIUM__?: AquariumDebugHandle;
  }
}

export function App() {
  const [settings, setSettings] = useState<AquariumSettings>({
    artStyle: 'realistic',
    density: 'normal',
    airPumpStyle: 'shell',
    seasonMode: 'auto',
    lightingMode: 'auto',
    weatherMode: 'clear',
    feedingMode: false,
    foodType: 'pellet',
    fpsMode: 60,
  });
  const [settingsOpen, setSettingsOpen] = useState(false);

  const stageRef = useRef<HTMLElement | null>(null);
  const contextMenuCountRef = useRef(0);

  const settingsRef = useRef(settings);
  useEffect(() => {
    settingsRef.current = settings;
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

  const getRendererForStyle = useCallback((style: AquariumSettings['artStyle']): AquariumRenderer => {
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
  }, []);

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
    stage.setAttribute('data-weather-particles', String(metrics.weatherParticleCount));
    stage.setAttribute('data-out-of-bounds', String(outOfBounds));
    stage.setAttribute(
      'data-contextmenu-prevented',
      String(contextMenuCountRef.current)
    );
  }, [engine]);

  const updateSettings = useCallback(
    (patch: Partial<AquariumSettings>) => {
      setSettings((prev) => {
        const next = { ...prev, ...patch };
        const loop = loopRef.current;

        if (patch.density && patch.density !== prev.density) {
          engine.setDensity(patch.density);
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
        if (patch.artStyle && patch.artStyle !== prev.artStyle && loop) {
          // 렌더러만 즉시 교체하여 위치/속도/먹이 상태 보존
          const nextRenderer = getRendererForStyle(patch.artStyle);
          loop.setRenderer(nextRenderer);
        }
        if (patch.fpsMode && patch.fpsMode !== prev.fpsMode && loop) {
          loop.setFpsMode(patch.fpsMode);
        }
        return next;
      });
      window.setTimeout(syncDomTelemetry, 0);
    },
    [engine, getRendererForStyle, syncDomTelemetry]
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
    window.__AQUARIUM__ = {
      getMetrics: () =>
        engine.getMetrics(loopRef.current?.getMeasuredFps() ?? 0, settingsRef.current),
      getSettings: () => settingsRef.current,
      updateSettings,
      openSettings: () => setSettingsOpen(true),
      closeSettings: () => setSettingsOpen(false),
      tapGlass: (x, y) => {
        engine.handleGlassTap(x, y);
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
      loopRef.current?.stop();
      loopRef.current = null;
      realisticRendererRef.current?.dispose();
      realisticRendererRef.current = null;
      pixelRendererRef.current?.dispose();
      pixelRendererRef.current = null;
      delete window.__AQUARIUM__;
    };
  }, [engine, syncDomTelemetry, updateSettings]);

  return (
    <main ref={stageRef} id="aquarium-stage" className="aquarium-stage">
      <AquariumCanvas
        engine={engine}
        settings={settings}
        onCanvasReady={handleCanvasReady}
        onResize={handleResize}
        onOpenSettings={() => setSettingsOpen(true)}
        onContextMenuPrevented={() => {
          contextMenuCountRef.current += 1;
          syncDomTelemetry();
        }}
      />

      <div className="hud-top-right">
        {settings.feedingMode && !settingsOpen && (
          <FeedingBadge
            foodType={settings.foodType}
            onExitFeeding={() => updateSettings({ feedingMode: false })}
          />
        )}
        <SettingsButton
          isOpen={settingsOpen}
          onClick={() => setSettingsOpen((open) => !open)}
        />
      </div>

      <SettingsPanel
        isOpen={settingsOpen}
        settings={settings}
        resolvedSeason={engine.ambience.resolvedSeason}
        resolvedLighting={engine.ambience.resolvedLighting}
        onClose={() => setSettingsOpen(false)}
        onUpdateSettings={updateSettings}
      />
    </main>
  );
}

export default App;
