import { useCallback, useEffect, useRef, useState } from 'react';
import { AquariumEngine } from './engine/AquariumEngine';
import { FrameLoop } from './loop/FrameLoop';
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
    density: 'normal',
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
        settings.density
      )
  );

  const rendererRef = useRef<RealisticRenderer | null>(null);
  const loopRef = useRef<FrameLoop | null>(null);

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
    stage.setAttribute('data-bounds', `${metrics.width}x${metrics.height}`);
    stage.setAttribute('data-water-y', String(metrics.waterSurfaceY));
    stage.setAttribute('data-fish-count', String(metrics.fishCount));
    stage.setAttribute('data-fish-ids', metrics.fishIds.join(','));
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
        if (loop && patch.fpsMode && patch.fpsMode !== prev.fpsMode) {
          loop.setFpsMode(patch.fpsMode);
        }
        return next;
      });
    },
    [engine]
  );

  const handleCanvasReady = useCallback(
    (_canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D) => {
      if (loopRef.current) {
        loopRef.current.stop();
      }
      if (!rendererRef.current) {
        rendererRef.current = new RealisticRenderer();
      }
      const loop = new FrameLoop(
        engine,
        rendererRef.current,
        ctx,
        settingsRef.current.fpsMode
      );
      loopRef.current = loop;
      loop.start();
      syncDomTelemetry();
    },
    [engine, syncDomTelemetry]
  );

  const handleResize = useCallback(
    (width: number, height: number, dpr: number) => {
      engine.resize(width, height, dpr);
      rendererRef.current?.rebuildCaches(engine);
      syncDomTelemetry();
    },
    [engine, syncDomTelemetry]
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
      rendererRef.current?.dispose();
      rendererRef.current = null;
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
        onClose={() => setSettingsOpen(false)}
        onUpdateSettings={updateSettings}
      />
    </main>
  );
}

export default App;
