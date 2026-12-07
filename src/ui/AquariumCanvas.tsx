import { useEffect, useRef, useState } from 'react';
import type { AquariumEngine } from '../engine/AquariumEngine';
import { clamp } from '../engine/math';
import type { AquariumSettings } from '../types/aquarium';

interface AquariumCanvasProps {
  engine: AquariumEngine;
  settings: AquariumSettings;
  isWallpaperMode?: boolean;
  disableLongPress?: boolean;
  onCanvasReady: (canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D) => void;
  onResize: (
    width: number,
    height: number,
    dpr: number,
    zoomScale: number,
    viewportWidth: number,
    viewportHeight: number
  ) => void;
  onOpenSettings: () => void;
  onUserGesture?: () => void;
  onGlassTap?: () => void;
  onContextMenuPrevented?: () => void;
}

const LONG_PRESS_MS = 2000;
const MOVE_CANCEL_PX = 18;
const RING_SHOW_DELAY_MS = 320;
const RING_CIRCUMFERENCE = 2 * Math.PI * 22;
const WALLPAPER_MAX_PIXELS = 850_000;

/**
 * ResizeObserver로 실시간 캔버스 크기와 DPR을 추적하고,
 * 터치 롱프레스(2초), 유리 두드리기 및 먹이 주기를 처리하는 수조 캔버스 컴포넌트.
 */
export function AquariumCanvas({
  engine,
  settings,
  isWallpaperMode = false,
  disableLongPress = false,
  onCanvasReady,
  onResize,
  onOpenSettings,
  onUserGesture,
  onGlassTap,
  onContextMenuPrevented,
}: AquariumCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const settingsRef = useRef(settings);
  const onResizeRef = useRef(onResize);
  const onOpenSettingsRef = useRef(onOpenSettings);
  const onUserGestureRef = useRef(onUserGesture);
  const onGlassTapRef = useRef(onGlassTap);
  const applySizeRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    settingsRef.current = settings;
    onResizeRef.current = onResize;
    onOpenSettingsRef.current = onOpenSettings;
    onUserGestureRef.current = onUserGesture;
    onGlassTapRef.current = onGlassTap;
  }, [settings, onResize, onOpenSettings, onUserGesture, onGlassTap]);

  const [pressRing, setPressRing] = useState<{
    x: number;
    y: number;
    progress: number;
  } | null>(null);

  const activePointerRef = useRef<{
    id: number;
    startX: number;
    startY: number;
    startTime: number;
    triggeredLongPress: boolean;
    rafId: number | null;
  } | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const applySize = () => {
      const rect = container.getBoundingClientRect();
      const cssWidth = Math.max(240, Math.round(rect.width));
      const cssHeight = Math.max(240, Math.round(rect.height));
      const rawDpr = clamp(window.devicePixelRatio || 1, 1, 3);
      let deviceDpr = isWallpaperMode ? Math.min(rawDpr, 1.35) : rawDpr;
      if (isWallpaperMode) {
        const pixels = cssWidth * cssHeight * deviceDpr * deviceDpr;
        if (pixels > WALLPAPER_MAX_PIXELS) {
          deviceDpr = Math.sqrt(WALLPAPER_MAX_PIXELS / Math.max(1, cssWidth * cssHeight));
        }
      }

      const targetW = Math.round(cssWidth * deviceDpr);
      const targetH = Math.round(cssHeight * deviceDpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const zoom = clamp(settingsRef.current.zoomScale || 1, 0.4, 2.5);
      const worldW = Math.max(120, Math.round(cssWidth / zoom));
      const worldH = Math.max(120, Math.round(cssHeight / zoom));
      const renderDpr = Math.max(targetW / worldW, targetH / worldH);
      onResizeRef.current(worldW, worldH, renderDpr, zoom, cssWidth, cssHeight);
    };

    applySizeRef.current = applySize;
    applySize();
    onCanvasReady(canvas, ctx);

    const observer = new ResizeObserver(() => {
      applySize();
    });
    observer.observe(container);

    const handleDprChange = () => applySize();
    window.addEventListener('resize', handleDprChange);

    return () => {
      applySizeRef.current = null;
      observer.disconnect();
      window.removeEventListener('resize', handleDprChange);
    };
  }, [isWallpaperMode, onCanvasReady]);

  useEffect(() => {
    applySizeRef.current?.();
  }, [settings.zoomScale]);

  const cancelLongPress = () => {
    const active = activePointerRef.current;
    if (active?.rafId !== null && active?.rafId !== undefined) {
      window.cancelAnimationFrame(active.rafId);
    }
    activePointerRef.current = null;
    setPressRing(null);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (isWallpaperMode) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    onUserGestureRef.current?.();
    cancelLongPress();

    const startTime = performance.now();
    const pointerState = {
      id: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startTime,
      triggeredLongPress: false,
      rafId: null as number | null,
    };
    activePointerRef.current = pointerState;

    const updateHoldProgress = (now: number) => {
      const current = activePointerRef.current;
      if (!current || current.id !== pointerState.id) return;

      const elapsed = now - current.startTime;
      if (elapsed >= LONG_PRESS_MS) {
        current.triggeredLongPress = true;
        cancelLongPress();
        onOpenSettingsRef.current();
        return;
      }

      if (elapsed >= RING_SHOW_DELAY_MS) {
        const progress = clamp(
          (elapsed - RING_SHOW_DELAY_MS) / (LONG_PRESS_MS - RING_SHOW_DELAY_MS),
          0,
          1
        );
        setPressRing({ x: current.startX, y: current.startY, progress });
      }

      current.rafId = window.requestAnimationFrame(updateHoldProgress);
    };

    pointerState.rafId = disableLongPress
      ? null
      : window.requestAnimationFrame(updateHoldProgress);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (isWallpaperMode) return;
    const active = activePointerRef.current;
    if (!active || active.id !== e.pointerId) return;

    const dist = Math.hypot(e.clientX - active.startX, e.clientY - active.startY);
    if (dist > MOVE_CANCEL_PX) {
      cancelLongPress();
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (isWallpaperMode) return;
    const active = activePointerRef.current;
    if (!active || active.id !== e.pointerId) {
      return;
    }

    const wasLongPress = active.triggeredLongPress;
    const dist = Math.hypot(e.clientX - active.startX, e.clientY - active.startY);
    cancelLongPress();

    if (wasLongPress || dist > MOVE_CANCEL_PX) {
      return;
    }

    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * engine.bounds.width;
    const y = ((e.clientY - rect.top) / Math.max(1, rect.height)) * engine.bounds.height;

    const currentSettings = settingsRef.current;
    if (!currentSettings.feedingMode) {
      // 기본 탭: 유리 두드리기만 동작
      engine.handleGlassTap(x, y);
      onGlassTapRef.current?.();
    } else if (currentSettings.foodType === 'pellet') {
      engine.dropPellet(x);
    } else {
      engine.placeWafer(x, y);
    }
  };

  return (
    <div ref={containerRef} className="aquarium-stage">
      <canvas
        ref={canvasRef}
        id="aquarium-canvas"
        className={`aquarium-canvas ${settings.artStyle === 'pixel' ? 'is-pixel-art' : ''}`}
        onContextMenu={(e) => {
          e.preventDefault();
          onContextMenuPrevented?.();
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={cancelLongPress}
      />

      {pressRing && (
        <div
          className="long-press-ring"
          style={{ left: pressRing.x, top: pressRing.y }}
          aria-hidden="true"
        >
          <svg viewBox="0 0 52 52">
            <circle cx="26" cy="26" r="22" className="long-press-ring-track" />
            <circle
              cx="26"
              cy="26"
              r="22"
              className="long-press-ring-progress"
              strokeDasharray={RING_CIRCUMFERENCE}
              strokeDashoffset={RING_CIRCUMFERENCE * (1 - pressRing.progress)}
            />
          </svg>
        </div>
      )}
    </div>
  );
}
