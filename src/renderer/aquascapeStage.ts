import {
  createCanonicalScapeBounds,
  getAquascapeStage,
} from '../engine/layoutSystem';
import type {
  AquascapeTheme,
  SeasonPalette,
  WorldBounds,
} from '../types/aquarium';

export type ScapeLayerDrawFn = (
  ctx: CanvasRenderingContext2D,
  bounds: WorldBounds,
  theme: AquascapeTheme,
  palette: SeasonPalette
) => void;

/**
 * 23종 아쿠아스케이프 레이어(원경·중경·전경)를 정준(1280×800) 좌표계에서
 * 1:1 종횡비로 그린 뒤 확장 파노라마 윙([canonicalMinX..canonicalMaxX])까지 직접 투영한다.
 * (거울상 복붙/핑퐁 미러링 제거, shadowBlur / ctx.filter 0건)
 */
export function renderProjectedScapeLayer(
  ctx: CanvasRenderingContext2D,
  bounds: WorldBounds,
  theme: AquascapeTheme,
  palette: SeasonPalette,
  drawFn: ScapeLayerDrawFn,
  pixelScale: number,
  _maxCanonEdge = 1800
): void {
  const stage = getAquascapeStage(bounds);
  const canonicalBounds = createCanonicalScapeBounds(stage, bounds);
  const safePixelScale = Math.max(0.1, pixelScale);
  const bleed = 4 / safePixelScale;

  ctx.save();
  ctx.beginPath();
  ctx.rect(
    -bleed,
    Math.max(0, bounds.waterSurfaceY - 6),
    bounds.width + bleed * 2,
    bounds.height + bleed * 2
  );
  ctx.clip();

  ctx.translate(stage.offsetX, stage.offsetY);
  ctx.scale(stage.scale, stage.scale);
  drawFn(ctx, canonicalBounds, theme, palette);
  ctx.restore();
}
