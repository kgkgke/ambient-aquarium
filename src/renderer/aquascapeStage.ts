import {
  AQUASCAPE_OUTER_WING_WIDTH,
  AQUASCAPE_REF_HEIGHT,
  AQUASCAPE_REF_WIDTH,
  createCanonicalScapeBounds,
  getAquascapeStage,
} from '../engine/layoutSystem';
import { clamp } from '../engine/math';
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
 * 15종 아쿠아스케이프 레이어(원경·중경·전경)를 정준(1280×800) 좌표계에서
 * 1:1 종횡비로 그린 뒤 현재 스테이지에 투영한다.
 * 줌 아웃·초광폭 화면으로 좌우 여백이 생길 경우, 중앙 랜드마크는 1개만 유지하고
 * 외곽 180px 스트립만 핑퐁 미러링으로 자연스럽게 연장한다. (shadowBlur / ctx.filter 0건)
 */
export function renderProjectedScapeLayer(
  ctx: CanvasRenderingContext2D,
  bounds: WorldBounds,
  theme: AquascapeTheme,
  palette: SeasonPalette,
  drawFn: ScapeLayerDrawFn,
  pixelScale: number,
  maxCanonEdge = 1800
): void {
  const stage = getAquascapeStage(bounds);
  const canonicalBounds = createCanonicalScapeBounds(stage);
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

  if (stage.offsetX <= bleed) {
    ctx.translate(stage.offsetX, stage.offsetY);
    ctx.scale(stage.scale, stage.scale);
    drawFn(ctx, canonicalBounds, theme, palette);
    ctx.restore();
    return;
  }

  const canonMinY = Math.floor(
    Math.min(0, stage.canonicalTopY - 10, stage.portraitFrame ? stage.portraitFrame.topY - 10 : 0)
  );
  const canonMaxY = AQUASCAPE_REF_HEIGHT + 16;
  const canonH = canonMaxY - canonMinY;
  const maxByEdge = maxCanonEdge / Math.max(AQUASCAPE_REF_WIDTH, canonH);
  const pixPerCanon = clamp(stage.scale * safePixelScale, 0.25, maxByEdge);

  const canonCanvas = document.createElement('canvas');
  canonCanvas.width = Math.max(1, Math.round(AQUASCAPE_REF_WIDTH * pixPerCanon));
  canonCanvas.height = Math.max(1, Math.round(canonH * pixPerCanon));
  const cctx = canonCanvas.getContext('2d');
  if (!cctx) {
    ctx.restore();
    return;
  }

  cctx.save();
  cctx.scale(pixPerCanon, pixPerCanon);
  cctx.translate(0, -canonMinY);
  drawFn(cctx, canonicalBounds, theme, palette);
  cctx.restore();

  const destY = stage.offsetY + canonMinY * stage.scale;
  const destH = canonH * stage.scale;
  const overlap = 0.6 / Math.max(0.25, safePixelScale);

  // 중앙 정준 스테이지
  ctx.drawImage(canonCanvas, stage.offsetX, destY, stage.width, destH);

  // 좌우 외곽 스트립 핑퐁 미러링 연장
  const wingWorldW = AQUASCAPE_OUTER_WING_WIDTH * stage.scale;
  const wingSrcW = Math.max(1, Math.round(AQUASCAPE_OUTER_WING_WIDTH * pixPerCanon));

  let leftTileRight = stage.offsetX;
  let leftIdx = 0;
  while (leftTileRight > -bleed && leftIdx < 16) {
    const tileLeft = leftTileRight - wingWorldW;
    if (leftIdx % 2 === 0) {
      ctx.save();
      ctx.translate(leftTileRight, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(
        canonCanvas,
        0,
        0,
        wingSrcW,
        canonCanvas.height,
        -overlap,
        destY,
        wingWorldW + overlap * 2,
        destH
      );
      ctx.restore();
    } else {
      ctx.drawImage(
        canonCanvas,
        0,
        0,
        wingSrcW,
        canonCanvas.height,
        tileLeft - overlap,
        destY,
        wingWorldW + overlap * 2,
        destH
      );
    }
    leftTileRight = tileLeft;
    leftIdx += 1;
  }

  let rightTileLeft = stage.offsetX + stage.width;
  let rightIdx = 0;
  const srcRightX = Math.max(0, canonCanvas.width - wingSrcW);
  while (rightTileLeft < bounds.width + bleed && rightIdx < 16) {
    if (rightIdx % 2 === 0) {
      ctx.save();
      ctx.translate(rightTileLeft + wingWorldW, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(
        canonCanvas,
        srcRightX,
        0,
        wingSrcW,
        canonCanvas.height,
        -overlap,
        destY,
        wingWorldW + overlap * 2,
        destH
      );
      ctx.restore();
    } else {
      ctx.drawImage(
        canonCanvas,
        srcRightX,
        0,
        wingSrcW,
        canonCanvas.height,
        rightTileLeft - overlap,
        destY,
        wingWorldW + overlap * 2,
        destH
      );
    }
    rightTileLeft += wingWorldW;
    rightIdx += 1;
  }

  canonCanvas.width = 0;
  canonCanvas.height = 0;
  ctx.restore();
}
