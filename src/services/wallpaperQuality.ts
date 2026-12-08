import { clamp } from '../engine/math';
import type { WallpaperQuality } from '../types/aquarium';

export interface WallpaperQualitySpec {
  maxDpr: number;
  maxPixels: number | null;
  maxCacheEdge: number;
}

export const APP_MAX_DPR = 3;
export const APP_MAX_CACHE_EDGE = 2400;

export const WALLPAPER_QUALITY_SPECS: Record<WallpaperQuality, WallpaperQualitySpec> = {
  eco: {
    maxDpr: 1.35,
    maxPixels: 850_000,
    maxCacheEdge: 1280,
  },
  standard: {
    maxDpr: 2.0,
    maxPixels: 2_300_000,
    maxCacheEdge: 1920,
  },
  high: {
    maxDpr: APP_MAX_DPR,
    maxPixels: null,
    maxCacheEdge: APP_MAX_CACHE_EDGE,
  },
};

/**
 * 실행 모드(일반 앱 vs 라이브 배경화면)와 배경화면 화질 프리셋에 맞춰
 * 캔버스 물리 픽셀 배율(deviceDpr)을 계산한다.
 */
export function resolveCanvasDeviceDpr(
  cssWidth: number,
  cssHeight: number,
  rawWindowDpr: number,
  isWallpaperMode: boolean,
  quality: WallpaperQuality
): number {
  const rawDpr = clamp(rawWindowDpr || 1, 1, APP_MAX_DPR);
  if (!isWallpaperMode) {
    return rawDpr;
  }

  const spec = WALLPAPER_QUALITY_SPECS[quality] ?? WALLPAPER_QUALITY_SPECS.standard;
  let deviceDpr = Math.min(rawDpr, spec.maxDpr);
  if (spec.maxPixels !== null) {
    const area = Math.max(1, cssWidth * cssHeight);
    const pixels = area * deviceDpr * deviceDpr;
    if (pixels > spec.maxPixels) {
      deviceDpr = Math.sqrt(spec.maxPixels / area);
    }
  }
  return Math.max(0.5, deviceDpr);
}

/**
 * 실행 모드와 배경화면 화질 프리셋에 맞춰 오프스크린 캐시 최대 변 길이(px)를 반환한다.
 */
export function resolveMaxCacheEdge(
  isWallpaperMode: boolean,
  quality: WallpaperQuality
): number {
  if (!isWallpaperMode) {
    return APP_MAX_CACHE_EDGE;
  }
  return (WALLPAPER_QUALITY_SPECS[quality] ?? WALLPAPER_QUALITY_SPECS.standard).maxCacheEdge;
}
