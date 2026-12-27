import type { AquariumEngine } from '../engine/AquariumEngine';
import { rgbString } from '../engine/ambienceSystem';
import {
  getAquascapeStage,
  getRootedPlantMaxHeight,
  getSubstrateY,
} from '../engine/layoutSystem';
import { clamp, createSeededRng } from '../engine/math';
import { isSeasonalFishSpecies } from '../services/seasonalSpecial';
import {
  drawThemeBackdropAtmosphere,
  drawThemeScapeBack,
  drawThemeScapeFore,
  drawThemeScapeMid,
  getPixelThemePalette,
  getThemeWaterColors,
} from './aquascapeDraw';
import { renderProjectedScapeLayer } from './aquascapeStage';
import { drawPixelSeasonalCreature } from './creatureDrawSeasonal';
import type { AquariumRenderer } from './AquariumRenderer';
import type {
  AquascapeTheme,
  CleanerEntity,
  FishEntity,
  ResolvedSeason,
  SeasonPalette,
  WorldBounds,
} from '../types/aquarium';

export interface PixelGridSpec {
  scale: number;
  lowResW: number;
  lowResH: number;
}

const BAYER_4X4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

/**
 * 저해상도 오프스크린 캔버스를 생성 직후 1회만 Bayer 4×4 순서형 디더링으로 양자화한다.
 * 안티앨리어싱을 깎아 또렷한 레트로 픽셀 경계와 질감을 만든다. (매 프레임 부하 0건)
 */
function ditherQuantizeCanvas(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  opaque: boolean
): void {
  if (w <= 0 || h <= 0) return;
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const levels = 13;
  const step = 255 / levels;

  for (let y = 0; y < h; y++) {
    const row = BAYER_4X4[y & 3];
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const a = d[idx + 3];
      if (!opaque) {
        if (a < 42) {
          d[idx + 3] = 0;
          continue;
        }
        d[idx + 3] = a >= 124 ? 255 : Math.round(a / 32) * 32;
      } else {
        d[idx + 3] = 255;
      }

      const bayerOffset = (row[x & 3] / 16 - 0.5) * step * 0.9;
      d[idx] = Math.round(
        clamp(Math.round((d[idx] + bayerOffset) / step) * step, 0, 255)
      );
      d[idx + 1] = Math.round(
        clamp(Math.round((d[idx + 1] + bayerOffset) / step) * step, 0, 255)
      );
      d[idx + 2] = Math.round(
        clamp(Math.round((d[idx + 2] + bayerOffset) / step) * step, 0, 255)
      );
    }
  }

  ctx.putImageData(img, 0, 0);
}

/**
 * 짧은 변을 ~240 논리 픽셀 기준으로 정수 배율(scale)을 계산한다.
 */
export function computePixelGrid(physicalW: number, physicalH: number): PixelGridSpec {
  const shortSide = Math.max(1, Math.min(physicalW, physicalH));
  const scale = Math.max(1, Math.round(shortSide / 240));
  const lowResW = Math.max(1, Math.ceil(physicalW / scale));
  const lowResH = Math.max(1, Math.ceil(physicalH / scale));
  return { scale, lowResW, lowResH };
}

/**
 * 픽셀화 모드 렌더러:
 * 단일 저해상도 픽셀 격자와 디더링된 3계층 조경·계절 팔레트 위에 수조 전체를 그린 뒤,
 * imageSmoothingEnabled = false로 정수 배 확대(초과분 크롭)하여 출력한다.
 * (shadowBlur 및 ctx.filter는 일절 사용하지 않는다.)
 */
export class PixelRenderer implements AquariumRenderer {
  public readonly id = 'pixel' as const;

  private readonly lowResCanvas: HTMLCanvasElement;
  private readonly lowResCtx: CanvasRenderingContext2D;
  private readonly backdropCanvas: HTMLCanvasElement;
  private readonly scapeBackCanvas: HTMLCanvasElement;
  private readonly scapeMidCanvas: HTMLCanvasElement;
  private readonly scapeForeCanvas: HTMLCanvasElement;
  private readonly sandCanvas: HTMLCanvasElement;

  private sandOffsetPx = 0;
  private cachedWorldW = 0;
  private cachedWorldH = 0;
  private cachedLowW = 0;
  private cachedLowH = 0;
  private cachedZoomKey = 0;
  private cachedStageKey = 0;
  private cachedPortraitKey = 0;
  private cachedSeason: ResolvedSeason | null = null;
  private cachedTheme: AquascapeTheme | null = null;
  private cacheRebuildCount = 0;
  private currentGrid: PixelGridSpec = { scale: 1, lowResW: 320, lowResH: 240 };

  constructor() {
    this.lowResCanvas = document.createElement('canvas');
    const ctx = this.lowResCanvas.getContext('2d', { alpha: false });
    if (!ctx) {
      throw new Error('픽셀 렌더러용 2D 컨텍스트를 초기화할 수 없습니다.');
    }
    this.lowResCtx = ctx;
    this.lowResCtx.imageSmoothingEnabled = false;
    this.backdropCanvas = document.createElement('canvas');
    this.scapeBackCanvas = document.createElement('canvas');
    this.scapeMidCanvas = document.createElement('canvas');
    this.scapeForeCanvas = document.createElement('canvas');
    this.sandCanvas = document.createElement('canvas');
  }

  public getGridSpec(): PixelGridSpec {
    return this.currentGrid;
  }

  public rebuildCaches(engine: AquariumEngine): void {
    this.ensureBackdrop(
      engine.bounds,
      engine.ambience.palette,
      engine.aquascapeTheme
    );
  }

  public getCacheRebuildCount(): number {
    return this.cacheRebuildCount;
  }

  public dispose(): void {
    this.cachedWorldW = 0;
    this.cachedWorldH = 0;
    this.cachedLowW = 0;
    this.cachedLowH = 0;
    this.cachedZoomKey = 0;
    this.cachedStageKey = 0;
    this.cachedPortraitKey = 0;
    this.cachedSeason = null;
    this.cachedTheme = null;
    this.lowResCanvas.width = 0;
    this.backdropCanvas.width = 0;
    this.scapeBackCanvas.width = 0;
    this.scapeMidCanvas.width = 0;
    this.scapeForeCanvas.width = 0;
    this.sandCanvas.width = 0;
  }

  public render(
    ctx: CanvasRenderingContext2D,
    engine: AquariumEngine,
    time: number
  ): void {
    const bounds = engine.bounds;
    const palette = engine.ambience.palette;
    const visuals = engine.ambience.visuals;
    const theme = engine.aquascapeTheme;
    const grid = this.ensureBackdrop(bounds, palette, theme);
    const rawShift = engine.getPixelShift();
    const psx = rawShift.x === 0 ? 0 : Math.sign(rawShift.x);
    const psy = rawShift.y === 0 ? 0 : Math.sign(rawShift.y);

    const pctx = this.lowResCtx;
    const toPx = bounds.dpr / grid.scale;
    const px = (v: number) => Math.round(v * toPx);
    const surfacePxY = px(bounds.waterSurfaceY);
    const hasScape =
      theme !== 'classic' || Boolean(getAquascapeStage(bounds).portraitFrame);

    pctx.imageSmoothingEnabled = false;

    // 1. 디더링 수중 배경 캐시 복사
    pctx.drawImage(this.backdropCanvas, 0, 0);

    // 2. 상단 공기층 채색 (수면 파동선 위쪽까지만 정확히 채색 + 픽셀 시프트)
    const airTopH = Math.max(1, Math.round(surfacePxY * 0.55));
    pctx.fillStyle = rgbString(visuals.airTopRgb, 1);
    pctx.fillRect(0, 0, grid.lowResW, airTopH);
    pctx.fillStyle = rgbString(visuals.airBotRgb, 1);
    const heights = engine.fluid.surfaceHeights;
    for (let x = 0; x < grid.lowResW; x++) {
      const idx = Math.min(
        heights.length - 1,
        Math.floor((x / grid.lowResW) * (heights.length - 1))
      );
      const waveY = px(bounds.waterSurfaceY + heights[idx]) + psy;
      if (waveY > airTopH) {
        pctx.fillRect(x, airTopH, 1, waveY - airTopH);
      }
    }

    // 3. 야간 무드등 픽셀 달(둥근 모서리) & 달빛 기둥
    if (visuals.moonAlpha > 0.02) {
      const mx = Math.round(grid.lowResW * 0.56);
      const my = Math.max(5, Math.round(surfacePxY * 0.45));
      pctx.save();
      pctx.globalAlpha = visuals.moonAlpha * 0.9;
      pctx.fillStyle = '#dceeff';
      pctx.fillRect(mx - 2, my - 3, 4, 6);
      pctx.fillRect(mx - 3, my - 2, 6, 4);
      pctx.fillStyle = '#ffffff';
      pctx.fillRect(mx - 1, my - 2, 2, 4);
      pctx.fillRect(mx - 2, my - 1, 4, 2);
      pctx.globalAlpha = visuals.moonAlpha * 0.14;
      pctx.fillStyle = '#9ec8ee';
      for (let row = surfacePxY; row < grid.lowResH; row += 2) {
        const expand = Math.floor((row - surfacePxY) * 0.25);
        pctx.fillRect(mx - 10 - expand, row, 20 + expand * 2, 2);
      }
      pctx.restore();
    }

    // 4. 계단형 픽셀 빛줄기
    if (visuals.rayAlpha > 0.03) {
      pctx.save();
      pctx.globalAlpha = visuals.rayAlpha * 0.12;
      pctx.fillStyle = rgbString(palette.rayRgb, 1);
      const rayXs = [0.2, 0.48, 0.74];
      const drift = Math.round(Math.sin(time * 0.3) * 3);
      for (const r of rayXs) {
        const startX = Math.round(grid.lowResW * r) + drift;
        for (let y = surfacePxY; y < Math.round(grid.lowResH * 0.86); y += 3) {
          const t = (y - surfacePxY) / Math.max(1, grid.lowResH);
          const w = Math.round(14 + t * 28);
          const sx = startX + Math.round(t * 22);
          pctx.fillRect(sx, y, w, 3);
        }
      }
      pctx.restore();
    }

    // 5. 픽셀 수중 빗물 흔적
    for (const t of engine.weather.rainTrails) {
      pctx.fillStyle = `rgba(188, 236, 248, ${(t.alpha * 0.6).toFixed(2)})`;
      pctx.fillRect(px(t.x), px(t.y), 1, 2);
    }

    // 6. 픽셀 원경 조경 레이어 (픽셀 시프트)
    if (hasScape) {
      pctx.drawImage(this.scapeBackCanvas, -2 + psx, -2 + psy);
    }

    // 7. 픽셀 바닥 수초 (후경, 픽셀 시프트)
    this.drawPixelPlants(pctx, engine, px, 'back', psx, psy);

    // 8. 픽셀 중경 조경 레이어 및 유목·강돌 (픽셀 시프트)
    if (hasScape) {
      pctx.drawImage(this.scapeMidCanvas, -2 + psx, -2 + psy);
    }
    this.drawPixelDecor(pctx, engine, px, psx, psy);

    // 9. 픽셀 모래 바닥 캐시 (픽셀 시프트)
    pctx.drawImage(this.sandCanvas, -2 + psx, this.sandOffsetPx + psy);

    // 10. 픽셀 전경 조경 레이어 (픽셀 시프트)
    if (hasScape) {
      pctx.drawImage(this.scapeForeCanvas, -2 + psx, -2 + psy);
    }

    // 11. 픽셀 기포기 장식 (미니어처 조개 / 미니어처 집, 픽셀 시프트)
    this.drawPixelAirPump(pctx, engine, px, psx, psy);

    // 12. 픽셀 바닥 수초 (전경, 픽셀 시프트)
    this.drawPixelPlants(pctx, engine, px, 'front', psx, psy);

    // 11. 야간 배경 휘도 저감
    if (visuals.luminanceDimAlpha > 0.01) {
      pctx.fillStyle = `rgba(3, 10, 18, ${(visuals.luminanceDimAlpha * 0.72).toFixed(2)})`;
      pctx.fillRect(0, surfacePxY, grid.lowResW, grid.lowResH - surfacePxY);
    }

    // 12. 픽셀 청소 생물 & 관상어 (어항 줌 배율과 함께 균일 스케일링)
    const cleanerScale = clamp(engine.cleaners.creatureScale * bounds.zoomScale, 0.35, 3.5);
    const fishScale = clamp(engine.fish.creatureScale * bounds.zoomScale, 0.35, 3.5);
    for (const c of engine.cleaners.cleaners) {
      if (c.zone !== 'glass') this.drawPixelCleaner(pctx, c, px, cleanerScale);
    }
    for (const fish of engine.fish.fishes) {
      this.drawPixelFish(pctx, fish, px, fishScale);
    }
    for (const c of engine.cleaners.cleaners) {
      if (c.zone === 'glass') this.drawPixelCleaner(pctx, c, px, cleanerScale);
    }

    // 12. 야간 무드등 생물 실루엣 베일
    if (visuals.creatureVeilAlpha > 0.01) {
      pctx.fillStyle = `rgba(4, 15, 28, ${visuals.creatureVeilAlpha.toFixed(2)})`;
      pctx.fillRect(0, surfacePxY, grid.lowResW, grid.lowResH - surfacePxY);
    }

    // 13. 픽셀 먹이 (알갱이 / 벽면 태블릿)
    for (const p of engine.food.pellets) {
      pctx.fillStyle = '#dca254';
      pctx.fillRect(px(p.x) - 1, px(p.y) - 1, 2, 2);
    }
    for (const w of engine.food.wafers) {
      const r = Math.max(1, Math.round(px(w.maxRadius * (0.32 + 0.68 * Math.sqrt(w.amount)))));
      const wx = px(w.x);
      const wy = px(w.y);
      pctx.fillStyle = '#9b8247';
      pctx.fillRect(wx - r, wy - r + 1, r * 2, r * 2 - 2);
      pctx.fillRect(wx - r + 1, wy - r, r * 2 - 2, r * 2);
      pctx.fillStyle = '#dec98e';
      pctx.fillRect(wx - Math.max(1, r - 1), wy - Math.max(1, r - 1), Math.max(1, r), Math.max(1, r));
    }

    // 14. 픽셀 기포
    const bubbleAlpha = (1 - visuals.nightFactor * 0.35).toFixed(2);
    for (const b of engine.fluid.bubbles) {
      const bx = px(b.x);
      const by = px(b.y);
      const size = b.radius < 2.6 ? 1 : b.radius < 4.0 ? 2 : 3;
      pctx.fillStyle = `rgba(195, 246, 255, ${bubbleAlpha})`;
      pctx.fillRect(bx, by, size, size);
      if (size >= 2) {
        pctx.fillStyle = `rgba(255, 255, 255, ${bubbleAlpha})`;
        pctx.fillRect(bx, by, 1, 1);
      }
    }

    // 15. 픽셀 눈송이
    for (const s of engine.weather.snowflakes) {
      const sx = px(s.x);
      const sy = px(s.y);
      const alpha = clamp(s.alpha * (1 - visuals.nightFactor * 0.3), 0, 1).toFixed(2);
      pctx.fillStyle = `rgba(240, 250, 255, ${alpha})`;
      if (s.scale < 0.75 || s.variant === 0) {
        pctx.fillRect(sx, sy, 1, 1);
      } else {
        // '+' 픽셀 눈결정
        pctx.fillRect(sx - 1, sy, 3, 1);
        pctx.fillRect(sx, sy - 1, 1, 3);
      }
    }

    // 16. 픽셀 부상 수초 & 뿌리
    const [fLight, fDark] = palette.pixelPalette.floatingColors;
    for (const fp of engine.plants.floatingPlants) {
      const fx = px(fp.x);
      const fy = px(fp.y);
      pctx.fillStyle = palette.floatingRoot;
      for (let r = 0; r < fp.rootLengths.length; r++) {
        const len = Math.max(3, Math.round(px(fp.rootLengths[r])));
        const rx = fx + (r - 1) * 2;
        const driftX = Math.round(fp.rootAngles[r] * 4);
        this.drawPixelLine(pctx, rx, fy + 1, rx + driftX, fy + len);
      }
      const wLeaf = fp.kind === 'frogbit' ? 5 : 3;
      pctx.fillStyle = fDark;
      pctx.fillRect(fx - Math.floor(wLeaf / 2), fy - 1, wLeaf, 2);
      pctx.fillStyle = fLight;
      pctx.fillRect(fx - Math.floor(wLeaf / 2) + 1, fy - 1, Math.max(1, wLeaf - 2), 1);
      if (palette.pixelPalette.blossom && fp.kind === 'frogbit' && fp.id % 2 === 0) {
        pctx.fillStyle = palette.pixelPalette.blossom;
        pctx.fillRect(fx, fy - 2, 1, 1);
      }
    }

    // 17. 픽셀 상단 분수 (노즐 픽셀 시프트)
    const f = engine.fountain.state;
    pctx.fillStyle = '#6c7c80';
    pctx.fillRect(px(f.x) + psx - 2, surfacePxY + psy - 2, 4, 3);
    for (const d of f.droplets) {
      pctx.fillStyle = d.isSplash ? '#dcf8ff' : '#9ee5f6';
      pctx.fillRect(px(d.x), px(d.y), 1, 1);
    }

    // 18. 픽셀 빗줄기 (공기층)
    for (const d of engine.weather.rainDrops) {
      const rx = px(d.x);
      const ry = px(d.y);
      pctx.fillStyle = `rgba(194, 234, 252, ${(d.alpha * 0.85).toFixed(2)})`;
      this.drawPixelLine(pctx, rx, ry, rx + 1, ry - 4);
    }

    // 19. 픽셀 수면선 및 파문 (픽셀 시프트)
    pctx.fillStyle = visuals.nightFactor > 0.5 ? '#5b8a98' : '#9adbe6';
    for (let x = 0; x < grid.lowResW; x++) {
      const idx = Math.min(
        heights.length - 1,
        Math.floor((x / grid.lowResW) * (heights.length - 1))
      );
      const wy = px(bounds.waterSurfaceY + heights[idx]) + psy;
      pctx.fillRect(x, wy, 1, 1);
    }

    for (const r of engine.fluid.ripples) {
      const rx = px(r.x);
      const ry = px(r.y);
      const rad = Math.max(2, px(r.radius));
      const ryRad = r.isFoodImpact ? Math.max(1, Math.round(rad * 0.4)) : rad;
      pctx.fillStyle = `rgba(198, 244, 250, ${clamp(r.alpha, 0, 0.9).toFixed(2)})`;
      for (let a = 0; a < 16; a++) {
        const ang = (a / 16) * Math.PI * 2;
        pctx.fillRect(
          Math.round(rx + Math.cos(ang) * rad),
          Math.round(ry + Math.sin(ang) * ryRad),
          1,
          1
        );
      }
    }

    // 20. 시간대 색온도 틴트
    if (visuals.tintAlpha > 0.005) {
      pctx.fillStyle = rgbString(visuals.tintRgb, visuals.tintAlpha);
      pctx.fillRect(0, 0, grid.lowResW, grid.lowResH);
    }

    // 20-1. 저녁·야간 네온테트라 및 해파리 발광 효과 (옵션 켜짐 시)
    const eveningGlow = clamp((visuals.nightFactor - 0.32) / 0.30, 0, 1);
    const deepNightGlow = clamp((visuals.nightFactor - 0.62) / 0.38, 0, 1);
    const glowStrength = eveningGlow * 0.30 + deepNightGlow * 0.42;
    if (engine.nightNeonGlow && glowStrength > 0.01) {
      const sc = clamp(fishScale, 0.35, 3.5);
      const k = (v: number) => Math.round(v * sc);
      const sz = (v: number) => Math.max(1, Math.round(v * sc));
      pctx.save();
      for (const fish of engine.fish.fishes) {
        if (fish.segments.length < 4 || fish.opacity <= 0.05) {
          continue;
        }
        const a = clamp(fish.opacity * glowStrength, 0, 1);
        if (fish.species === 'neonTetra') {
          pctx.globalAlpha = a * 0.65;
          pctx.fillStyle = '#38efff';
          for (let i = 0; i < 3; i++) {
            const sx = px(fish.segments[i].x);
            const sy = px(fish.segments[i].y);
            pctx.fillRect(sx - k(1), sy - k(1), sz(2), sz(1));
          }
          pctx.globalAlpha = a * 0.45;
          pctx.fillStyle = '#ff3e6e';
          for (let i = 3; i < fish.segments.length; i++) {
            const sx = px(fish.segments[i].x);
            const sy = px(fish.segments[i].y);
            pctx.fillRect(sx - k(1), sy, sz(2), sz(2));
          }
        } else if (fish.species === 'jellyfishMoon') {
          const jx = px(fish.x);
          const jy = px(fish.y);
          pctx.globalAlpha = a * 0.26;
          pctx.fillStyle = fish.primaryColor;
          pctx.fillRect(jx - k(4), jy - k(2), sz(8), sz(2));
          pctx.globalAlpha = a * 0.56;
          pctx.fillStyle = fish.secondaryColor;
          pctx.fillRect(jx - k(2), jy - k(2), sz(1), sz(1));
          pctx.fillRect(jx + k(1), jy - k(2), sz(1), sz(1));
        } else if (fish.species === 'jellyfishChubby') {
          const jx = px(fish.x);
          const jy = px(fish.y);
          pctx.globalAlpha = a * 0.3;
          pctx.fillStyle = fish.primaryColor;
          pctx.fillRect(jx - k(3), jy - k(3), sz(6), sz(3));
          pctx.globalAlpha = a * 0.54;
          pctx.fillStyle = fish.secondaryColor;
          pctx.fillRect(jx - k(2), jy - k(1), sz(1), sz(1));
          pctx.fillRect(jx, jy - k(2), sz(1), sz(1));
          pctx.fillRect(jx + k(2), jy - k(1), sz(1), sz(1));
        } else if (fish.species === 'jellyfishLong') {
          const jx = px(fish.x);
          const jy = px(fish.y);
          pctx.globalAlpha = a * 0.28;
          pctx.fillStyle = fish.finColor;
          pctx.fillRect(jx - k(3), jy - k(3), sz(6), sz(2));
          pctx.globalAlpha = a * 0.42;
          pctx.fillStyle = '#ffffff';
          pctx.fillRect(jx - k(1), jy - k(3), sz(2), sz(1));
        }
      }
      pctx.restore();
    }

    // 21. 메인 캔버스에 imageSmoothingEnabled = false로 정확히 정수 배 확대 출력
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(
      this.lowResCanvas,
      0,
      0,
      grid.lowResW,
      grid.lowResH,
      0,
      0,
      grid.lowResW * grid.scale,
      grid.lowResH * grid.scale
    );
    ctx.restore();
  }

  private ensureBackdrop(
    bounds: WorldBounds,
    palette: SeasonPalette,
    theme: AquascapeTheme = 'classic'
  ): PixelGridSpec {
    const worldW = Math.round(bounds.width);
    const worldH = Math.round(bounds.height);
    const zoomKey = Math.round(bounds.zoomScale * 1000);
    const stage = getAquascapeStage(bounds);
    const stageKey = Math.round(stage.scale * 1000);
    const portraitKey = stage.portraitFrame ? Math.round(stage.portraitFrame.extraHeight) : 0;
    const physicalW = Math.max(1, Math.round(bounds.width * bounds.dpr));
    const physicalH = Math.max(1, Math.round(bounds.height * bounds.dpr));
    const grid = computePixelGrid(physicalW, physicalH);
    this.currentGrid = grid;

    if (
      this.cachedWorldW === worldW &&
      this.cachedWorldH === worldH &&
      this.cachedLowW === grid.lowResW &&
      this.cachedLowH === grid.lowResH &&
      this.cachedZoomKey === zoomKey &&
      this.cachedStageKey === stageKey &&
      this.cachedPortraitKey === portraitKey &&
      this.cachedSeason === palette.id &&
      this.cachedTheme === theme &&
      this.backdropCanvas.width > 0 &&
      this.sandCanvas.width > 0
    ) {
      return grid;
    }

    this.cachedWorldW = worldW;
    this.cachedWorldH = worldH;
    this.cachedLowW = grid.lowResW;
    this.cachedLowH = grid.lowResH;
    this.cachedZoomKey = zoomKey;
    this.cachedStageKey = stageKey;
    this.cachedPortraitKey = portraitKey;
    this.cachedSeason = palette.id;
    this.cachedTheme = theme;
    this.cacheRebuildCount += 1;

    this.lowResCanvas.width = grid.lowResW;
    this.lowResCanvas.height = grid.lowResH;
    this.lowResCtx.imageSmoothingEnabled = false;

    this.backdropCanvas.width = grid.lowResW;
    this.backdropCanvas.height = grid.lowResH;
    const bctx = this.backdropCanvas.getContext('2d', { willReadFrequently: true });
    if (!bctx) return grid;

    const toPx = bounds.dpr / grid.scale;
    const waterColors = getThemeWaterColors(theme, palette);
    const { sandBands } = getPixelThemePalette(theme, palette);

    // 1. 테마 물 색상 그라디언트 + 분위기 조명 렌더링 후 4x4 Bayer 디더링 양자화
    bctx.save();
    bctx.scale(toPx, toPx);
    const waterGrad = bctx.createLinearGradient(0, bounds.waterSurfaceY, 0, bounds.height);
    waterGrad.addColorStop(0, waterColors.waterTop);
    waterGrad.addColorStop(0.22, waterColors.waterMid);
    waterGrad.addColorStop(0.6, waterColors.waterDeep);
    waterGrad.addColorStop(1, waterColors.waterBottom);
    bctx.fillStyle = waterGrad;
    bctx.fillRect(0, 0, bounds.width, bounds.height);

    const [gr, gg, gb] = waterColors.topGlowRgb;
    const topGlow = bctx.createRadialGradient(
      bounds.width * 0.5,
      bounds.waterSurfaceY * 0.85,
      20,
      bounds.width * 0.5,
      bounds.waterSurfaceY + bounds.height * 0.18,
      Math.max(bounds.width, bounds.height) * 0.68
    );
    topGlow.addColorStop(0, `rgba(${gr}, ${gg}, ${gb}, 0.22)`);
    topGlow.addColorStop(0.45, `rgba(${gr}, ${gg}, ${gb}, 0.08)`);
    topGlow.addColorStop(1, 'rgba(5, 22, 33, 0)');
    bctx.fillStyle = topGlow;
    bctx.fillRect(
      0,
      bounds.waterSurfaceY,
      bounds.width,
      Math.max(1, bounds.height - bounds.waterSurfaceY)
    );

    drawThemeBackdropAtmosphere(bctx, bounds, theme);
    bctx.restore();
    ditherQuantizeCanvas(bctx, grid.lowResW, grid.lowResH, true);

    // 2. 3계층 조경(원경·중경·전경) 저해상도 픽셀아트 캐시 생성
    const scapeTargets = [
      this.scapeBackCanvas,
      this.scapeMidCanvas,
      this.scapeForeCanvas,
    ];
    if (theme === 'classic' && !stage.portraitFrame) {
      for (const c of scapeTargets) {
        c.width = 1;
        c.height = 1;
      }
    } else {
      const scapeW = grid.lowResW + 4;
      const scapeH = grid.lowResH + 4;
      const builders = [drawThemeScapeBack, drawThemeScapeMid, drawThemeScapeFore];
      const maxPixEdge = Math.max(grid.lowResW, grid.lowResH) * 2;
      for (let i = 0; i < scapeTargets.length; i++) {
        const c = scapeTargets[i];
        c.width = scapeW;
        c.height = scapeH;
        const lctx = c.getContext('2d', { willReadFrequently: true });
        if (lctx) {
          lctx.save();
          lctx.translate(2, 2);
          lctx.scale(toPx, toPx);
          renderProjectedScapeLayer(
            lctx,
            bounds,
            theme,
            palette,
            builders[i],
            toPx,
            maxPixEdge
          );
          lctx.restore();
          ditherQuantizeCanvas(lctx, scapeW, scapeH, false);
        }
      }
    }

    // 3. 픽셀 모래 바닥 별도 캐시 생성 (픽셀 시프트 시 틈이 없도록 좌우/하단 여유 확보)
    const minSandPx = Math.max(
      0,
      Math.floor((bounds.substrateBaseY - Math.max(36, 30 * stage.scale + 14)) * toPx)
    );
    this.sandOffsetPx = minSandPx;
    this.sandCanvas.width = grid.lowResW + 4;
    this.sandCanvas.height = Math.max(4, grid.lowResH - minSandPx + 4);
    const sctx = this.sandCanvas.getContext('2d');
    if (sctx) {
      const rng = createSeededRng(41129);
      for (let x = 0; x < grid.lowResW + 4; x++) {
        const worldX = clamp((x - 2) / toPx, 0, bounds.width);
        const sandY = Math.round(getSubstrateY(worldX, bounds) * toPx) - minSandPx;
        sctx.fillStyle = sandBands[0];
        sctx.fillRect(x, sandY, 1, 2);
        for (let y = sandY + 2; y < this.sandCanvas.height; y++) {
          const depth = (y - sandY) / Math.max(1, this.sandCanvas.height - sandY);
          const band = depth < 0.35 ? sandBands[1] : sandBands[2];
          sctx.fillStyle = rng() < 0.14 ? sandBands[0] : band;
          sctx.fillRect(x, y, 1, 1);
        }
      }
    }

    return grid;
  }

  private drawPixelDecor(
    pctx: CanvasRenderingContext2D,
    engine: AquariumEngine,
    px: (v: number) => number,
    psx: number,
    psy: number
  ): void {
    for (const d of engine.decor) {
      if (d.hiddenVisual) continue;
      const cx = px(d.x) + psx;
      const cy = px(d.y) + psy;
      const w = Math.max(6, px(d.width));
      const h = Math.max(4, px(d.height));

      if (d.kind === 'driftwood') {
        pctx.fillStyle = '#3b2b1e';
        const dir = d.variant === 0 ? 1 : -1;
        this.drawPixelLine(pctx, cx - Math.round(w * 0.35), cy, cx + dir * Math.round(w * 0.32), cy - Math.round(h * 0.72), 4);
        this.drawPixelLine(pctx, cx - Math.round(w * 0.1), cy - Math.round(h * 0.25), cx - dir * Math.round(w * 0.38), cy - Math.round(h * 0.58), 3);
        pctx.fillStyle = '#53402e';
        this.drawPixelLine(pctx, cx - Math.round(w * 0.28), cy - 2, cx + dir * Math.round(w * 0.2), cy - Math.round(h * 0.55), 1);
      } else {
        const rw = Math.max(4, Math.round(w * 0.5));
        const rh = Math.max(3, Math.round(h * 0.62));
        if (d.style === 'rock') {
          pctx.fillStyle = '#29322c';
          pctx.fillRect(cx - rw, cy - rh, rw * 2, rh);
          pctx.fillStyle = '#48524a';
          pctx.fillRect(cx - rw + 1, cy - rh - 1, Math.max(2, rw * 2 - 3), 2);
          pctx.fillStyle = '#3c7836';
          pctx.fillRect(cx - Math.max(1, Math.floor(rw * 0.4)), cy - rh - 1, Math.max(2, rw), 1);
        } else if (d.style === 'coral') {
          pctx.fillStyle = '#424552';
          pctx.fillRect(cx - rw, cy - rh, rw * 2, rh);
          pctx.fillStyle = '#8b588c';
          pctx.fillRect(cx - Math.floor(rw * 0.5), cy - rh, Math.max(2, rw), 1);
        } else {
          pctx.fillStyle = d.style === 'wood' || d.style === 'planted' ? '#2c342b' : '#3c4546';
          pctx.fillRect(cx - rw, cy - rh, rw * 2, rh);
          pctx.fillStyle = d.style === 'wood' || d.style === 'planted' ? '#4a8842' : '#5f6969';
          pctx.fillRect(cx - rw + 1, cy - rh - 1, Math.max(2, rw * 2 - 2), 2);
        }
      }
    }
  }

  private drawPixelPlants(
    pctx: CanvasRenderingContext2D,
    engine: AquariumEngine,
    px: (v: number) => number,
    layer: 'back' | 'front',
    psx: number,
    psy: number
  ): void {
    const palette = engine.ambience.palette;
    const [darkC, midC, lightC] = palette.pixelPalette.plantColors;
    const stage = getAquascapeStage(engine.bounds);

    for (const plant of engine.plants.rootedPlants) {
      if (plant.layer !== layer) continue;
      if (plant.x < -90 || plant.x > engine.bounds.width + 90) continue;
      const maxH = getRootedPlantMaxHeight(plant, engine.bounds);

      for (const blade of plant.blades) {
        const bladeH = maxH * blade.lengthRatio;
        const segLen = bladeH / blade.segmentCount;
        let cx = plant.x + blade.offsetX * stage.scale;
        let cy = plant.baseY;
        let accumAngle = 0;

        for (let s = 0; s < blade.segmentCount; s++) {
          const prevX = cx;
          const prevY = cy;
          accumAngle += blade.angles[s];
          cx += Math.sin(accumAngle) * segLen;
          cy -= Math.cos(accumAngle) * segLen;

          const isTip = s >= blade.segmentCount - 2;
          const isFinal = s === blade.segmentCount - 1;
          const blossom = palette.pixelPalette.blossom;

          if (plant.kind === 'redRotala') {
            pctx.fillStyle = isTip
              ? (plant.accentColor ?? '#ef498c')
              : (plant.tintColor ?? '#8c3040');
          } else if (plant.kind === 'lotus') {
            pctx.fillStyle = plant.tintColor ?? '#6b2f2a';
          } else if (plant.kind === 'hairgrass') {
            pctx.fillStyle = isTip ? '#7ad654' : '#3e8e38';
          } else if (plant.kind === 'anemone') {
            pctx.fillStyle = plant.tintColor ?? '#2f7d42';
          } else if (plant.kind === 'rotala' && isTip && blossom) {
            pctx.fillStyle = blossom;
          } else {
            pctx.fillStyle =
              layer === 'back' ? darkC : s < 2 ? darkC : isTip ? lightC : midC;
          }

          const thickness =
            plant.kind === 'sword'
              ? s > 0 && s < blade.segmentCount - 1
                ? 3
                : 2
              : 1;
          this.drawPixelLine(pctx, px(prevX) + psx, px(prevY) + psy, px(cx) + psx, px(cy) + psy, thickness);

          if ((plant.kind === 'rotala' || plant.kind === 'redRotala') && s > 0) {
            pctx.fillRect(px(cx) + psx - 2, px(cy) + psy, 5, 1);
          } else if (plant.kind === 'lotus' && isFinal) {
            pctx.fillStyle = plant.accentColor ?? '#b25b42';
            pctx.fillRect(px(cx) + psx - 2, px(cy) + psy - 1, 5, 3);
          } else if (plant.kind === 'anemone' && isFinal) {
            pctx.fillStyle = plant.accentColor ?? '#9bf056';
            pctx.fillRect(px(cx) + psx, px(cy) + psy, 1, 1);
          }
        }
      }
    }
  }

  private drawPixelAirPump(
    pctx: CanvasRenderingContext2D,
    engine: AquariumEngine,
    px: (v: number) => number,
    psx: number,
    psy: number
  ): void {
    const pump = engine.airPump.state;
    const cx = px(pump.x) + psx;
    const cy = px(pump.y) + psy;
    const w = Math.max(12, px(pump.width));
    const h = Math.max(9, px(pump.height));

    if (pump.style === 'shell') {
      const halfW = Math.round(w * 0.45);
      // 아랫껍질
      pctx.fillStyle = '#9d8376';
      pctx.fillRect(cx - halfW, cy - 3, halfW * 2, 3);
      pctx.fillStyle = '#d6c2b4';
      pctx.fillRect(cx - halfW + 1, cy - 4, halfW * 2 - 2, 2);

      // 열린 틈 & 픽셀 진주
      const lift = Math.round(pump.openAmount * 5);
      if (lift > 0) {
        pctx.fillStyle = '#ffffff';
        pctx.fillRect(cx - 1, cy - 5, 2, 2);
      }

      // 윗껍질
      pctx.fillStyle = '#e6d3c6';
      pctx.fillRect(cx - halfW + 1, cy - 6 - lift, halfW * 2 - 2, 3);
      pctx.fillStyle = '#b4988a';
      pctx.fillRect(cx - halfW + 3, cy - 7 - lift, Math.max(4, halfW * 2 - 6), 1);
    } else {
      const hw = Math.max(6, Math.round(w * 0.4));
      const hh = Math.max(6, Math.round(h * 0.65));
      // 굴뚝
      pctx.fillStyle = '#6c5a50';
      pctx.fillRect(cx + Math.round(hw * 0.25), cy - hh - 4, 3, 5);
      // 지붕
      pctx.fillStyle = '#8b4d3b';
      for (let row = 0; row < 5; row++) {
        const span = Math.max(2, hw * 2 + 2 - row * 2);
        pctx.fillRect(cx - Math.floor(span / 2), cy - hh - row, span, 1);
      }
      // 벽체
      pctx.fillStyle = '#8b7f6e';
      pctx.fillRect(cx - hw, cy - hh, hw * 2, hh);
      // 문 & 따뜻한 창문
      pctx.fillStyle = '#2d2520';
      pctx.fillRect(cx - Math.floor(hw * 0.55), cy - Math.max(3, Math.floor(hh * 0.5)), 3, Math.max(3, Math.floor(hh * 0.5)));
      const glow = Math.max(0.3, engine.ambience.visuals.houseGlowAlpha);
      pctx.fillStyle = `rgba(255, 206, 114, ${(0.5 + glow * 0.5).toFixed(2)})`;
      pctx.fillRect(cx + 2, cy - Math.max(4, Math.floor(hh * 0.65)), 3, 3);
    }
  }

  private drawPixelFish(
    pctx: CanvasRenderingContext2D,
    fish: FishEntity,
    px: (v: number) => number,
    creatureScale = 1.0
  ): void {
    if (fish.segments.length < 2 || fish.opacity <= 0.05) return;
    pctx.save();
    pctx.globalAlpha = clamp(fish.opacity, 0, 1);

    const head = fish.segments[0];
    const hx = px(head.x);
    const hy = px(head.y);
    const dir = Math.cos(fish.heading) >= 0 ? 1 : -1;
    const sc = clamp(creatureScale, 0.35, 3.5);
    const k = (v: number) => Math.round(v * sc);
    const sz = (v: number) => Math.max(1, Math.round(v * sc));

    if (isSeasonalFishSpecies(fish.species)) {
      drawPixelSeasonalCreature(pctx, fish, px, k, sz, dir);
      pctx.restore();
      return;
    }

    if (fish.species === 'neonTetra') {
      // 세그먼트 따라 5칸 픽셀 네온 테트라
      for (let i = 0; i < fish.segments.length; i++) {
        const sx = px(fish.segments[i].x);
        const sy = px(fish.segments[i].y);
        pctx.fillStyle = i < 3 ? '#38deff' : '#e6423a';
        pctx.fillRect(sx - k(1), sy - k(1), sz(2), sz(2));
      }
      const tail = fish.segments[fish.segments.length - 1];
      pctx.fillStyle = '#a6dce8';
      pctx.fillRect(px(tail.x) - dir * k(2), px(tail.y) - k(1), sz(2), sz(1));
      pctx.fillRect(px(tail.x) - dir * k(2), px(tail.y) + k(1), sz(2), sz(1));
      pctx.fillStyle = '#09141b';
      pctx.fillRect(hx + dir * k(1), hy - k(1), sz(1), sz(1));
    } else if (fish.species === 'guppy') {
      for (let i = 0; i < fish.segments.length; i++) {
        const sx = px(fish.segments[i].x);
        const sy = px(fish.segments[i].y);
        pctx.fillStyle = i < 2 ? '#cbd6d2' : fish.primaryColor;
        pctx.fillRect(sx - k(1), sy - k(1), sz(3), sz(2));
      }
      const tail = fish.segments[fish.segments.length - 1];
      const tx = px(tail.x);
      const ty = px(tail.y);
      pctx.fillStyle = fish.finColor;
      pctx.fillRect(tx - dir * k(3), ty - k(2), sz(3), sz(5));
      pctx.fillRect(tx - dir * k(5), ty - k(3), sz(2), sz(7));
      pctx.fillStyle = '#09141b';
      pctx.fillRect(hx + dir * k(1), hy - k(1), sz(1), sz(1));
    } else if (fish.species === 'angelfish') {
      const mid = fish.segments[Math.floor(fish.segments.length / 2)];
      const mx = px(mid.x);
      const my = px(mid.y);
      pctx.fillStyle = fish.primaryColor;
      pctx.fillRect(mx - k(5), my - k(5), sz(10), sz(10));
      pctx.fillRect(mx - k(7), my - k(3), sz(14), sz(6));
      pctx.fillStyle = fish.finColor;
      pctx.fillRect(mx - k(4) - dir * k(2), my - k(10), sz(5), sz(5));
      pctx.fillRect(mx - k(4) - dir * k(2), my + k(5), sz(5), sz(5));
      pctx.fillStyle = fish.secondaryColor;
      pctx.fillRect(mx - k(2), my - k(5), sz(1), sz(10));
      pctx.fillRect(mx + k(2), my - k(4), sz(1), sz(8));
      const tail = fish.segments[fish.segments.length - 1];
      pctx.fillStyle = fish.finColor;
      pctx.fillRect(px(tail.x) - dir * k(3), px(tail.y) - k(2), sz(3), sz(5));
      pctx.fillStyle = '#09141b';
      pctx.fillRect(hx + dir * k(2), hy - k(1), sz(1), sz(1));
    } else if (fish.species === 'hastatus') {
      for (let i = 0; i < fish.segments.length; i++) {
        const sx = px(fish.segments[i].x);
        const sy = px(fish.segments[i].y);
        pctx.fillStyle = i === fish.segments.length - 1 ? '#182026' : '#cfd8d2';
        pctx.fillRect(sx - k(1), sy - k(1), sz(2), sz(2));
      }
      const tail = fish.segments[fish.segments.length - 1];
      pctx.fillStyle = '#f8fcff';
      pctx.fillRect(px(tail.x) - dir * k(2), px(tail.y) - k(1), sz(1), sz(1));
      pctx.fillRect(px(tail.x) - dir * k(2), px(tail.y) + k(1), sz(1), sz(1));
      pctx.fillStyle = '#09141b';
      pctx.fillRect(hx + dir * k(1), hy - k(1), sz(1), sz(1));
    } else if (fish.species === 'zebraDanio') {
      for (let i = 0; i < fish.segments.length; i++) {
        const sx = px(fish.segments[i].x);
        const sy = px(fish.segments[i].y);
        pctx.fillStyle = fish.primaryColor;
        pctx.fillRect(sx - k(1), sy - k(1), sz(2), sz(2));
        pctx.fillStyle = fish.secondaryColor;
        pctx.fillRect(sx - k(1), sy - k(1), sz(2), sz(1));
      }
      const tail = fish.segments[fish.segments.length - 1];
      pctx.fillStyle = fish.finColor;
      pctx.fillRect(px(tail.x) - dir * k(2), px(tail.y) - k(1), sz(2), sz(1));
      pctx.fillRect(px(tail.x) - dir * k(2), px(tail.y) + k(1), sz(2), sz(1));
      pctx.fillStyle = '#09141b';
      pctx.fillRect(hx + dir * k(1), hy - k(1), sz(1), sz(1));
    } else if (fish.species === 'redPlaty') {
      const mid = fish.segments[Math.floor(fish.segments.length / 2)];
      const mx = px(mid.x);
      const my = px(mid.y);
      pctx.fillStyle = fish.finColor;
      pctx.fillRect(mx - k(1), my - k(4), sz(3), sz(2));
      pctx.fillStyle = fish.primaryColor;
      pctx.fillRect(mx - k(3), my - k(2), sz(6), sz(4));
      if (fish.variant % 3 === 1) {
        pctx.fillStyle = fish.secondaryColor;
        pctx.fillRect(mx - dir * k(3), my - k(2), sz(2), sz(4));
      }
      const tail = fish.segments[fish.segments.length - 1];
      pctx.fillStyle = fish.finColor;
      pctx.fillRect(px(tail.x) - dir * k(3), px(tail.y) - k(2), sz(3), sz(4));
      pctx.fillStyle = '#09141b';
      pctx.fillRect(hx + dir * k(1), hy - k(1), sz(1), sz(1));
    } else if (fish.species === 'mandarinFish') {
      const mid = fish.segments[Math.floor(fish.segments.length / 2)];
      const mx = px(mid.x);
      const my = px(mid.y);
      pctx.fillStyle = fish.finColor;
      pctx.fillRect(mx - dir * k(1), my - k(5), sz(2), sz(3));
      pctx.fillStyle = fish.primaryColor;
      pctx.fillRect(mx - k(4), my - k(2), sz(8), sz(4));
      pctx.fillStyle = fish.secondaryColor;
      pctx.fillRect(mx - k(2), my - k(2), sz(1), sz(4));
      pctx.fillRect(mx + k(1), my - k(2), sz(1), sz(4));
      const tail = fish.segments[fish.segments.length - 1];
      pctx.fillStyle = fish.finColor;
      pctx.fillRect(px(tail.x) - dir * k(3), px(tail.y) - k(2), sz(3), sz(4));
      pctx.fillStyle = '#ff9a32';
      pctx.fillRect(hx + dir * k(1), hy - k(1), sz(1), sz(1));
    } else if (fish.species === 'rasbora') {
      for (let i = 0; i < fish.segments.length; i++) {
        const sx = px(fish.segments[i].x);
        const sy = px(fish.segments[i].y);
        pctx.fillStyle = i >= 2 && i < fish.segments.length - 1 ? fish.secondaryColor : fish.primaryColor;
        pctx.fillRect(sx - k(1), sy - k(1), sz(2), sz(2));
      }
      const tail = fish.segments[fish.segments.length - 1];
      pctx.fillStyle = fish.finColor;
      pctx.fillRect(px(tail.x) - dir * k(2), px(tail.y) - k(2), sz(2), sz(1));
      pctx.fillRect(px(tail.x) - dir * k(2), px(tail.y) + k(1), sz(2), sz(1));
      pctx.fillStyle = '#09141b';
      pctx.fillRect(hx + dir * k(1), hy - k(1), sz(1), sz(1));
    } else if (fish.species === 'rummyNose') {
      for (let i = 0; i < fish.segments.length; i++) {
        const sx = px(fish.segments[i].x);
        const sy = px(fish.segments[i].y);
        pctx.fillStyle = i === 0 ? fish.secondaryColor : fish.primaryColor;
        pctx.fillRect(sx - k(1), sy - k(1), sz(2), sz(2));
      }
      const tail = fish.segments[fish.segments.length - 1];
      const tx = px(tail.x);
      const ty = px(tail.y);
      pctx.fillStyle = '#f8fafc';
      pctx.fillRect(tx - dir * k(3), ty - k(2), sz(3), sz(4));
      pctx.fillStyle = '#182028';
      pctx.fillRect(tx - dir * k(3), ty - k(2), sz(2), sz(1));
      pctx.fillRect(tx - dir * k(3), ty + k(1), sz(2), sz(1));
      pctx.fillStyle = '#09141b';
      pctx.fillRect(hx + dir * k(1), hy - k(1), sz(1), sz(1));
    } else if (fish.species === 'rainbowfish') {
      for (let i = 0; i < fish.segments.length; i++) {
        const sx = px(fish.segments[i].x);
        const sy = px(fish.segments[i].y);
        pctx.fillStyle = i < 3 ? fish.primaryColor : fish.secondaryColor;
        pctx.fillRect(sx - k(1), sy - k(1), sz(3), sz(2));
      }
      const mid = fish.segments[2] ?? head;
      pctx.fillStyle = fish.finColor;
      pctx.fillRect(px(mid.x) - k(1), px(mid.y) - k(3), sz(3), sz(2));
      const tail = fish.segments[fish.segments.length - 1];
      pctx.fillRect(px(tail.x) - dir * k(3), px(tail.y) - k(2), sz(2), sz(4));
      pctx.fillStyle = '#09141b';
      pctx.fillRect(hx + dir * k(1), hy - k(1), sz(1), sz(1));
    } else if (fish.species === 'clownfish') {
      const mid = fish.segments[Math.floor(fish.segments.length / 2)];
      const mx = px(mid.x);
      const my = px(mid.y);
      pctx.fillStyle = fish.primaryColor;
      pctx.fillRect(mx - k(4), my - k(3), sz(9), sz(6));
      pctx.fillStyle = '#f8fafc';
      pctx.fillRect(mx - k(2), my - k(3), sz(1), sz(6));
      pctx.fillRect(mx + k(1), my - k(3), sz(1), sz(6));
      const tail = fish.segments[fish.segments.length - 1];
      pctx.fillStyle = fish.primaryColor;
      pctx.fillRect(px(tail.x) - dir * k(3), px(tail.y) - k(2), sz(2), sz(4));
      pctx.fillStyle = '#09141b';
      pctx.fillRect(hx + dir * k(1), hy - k(1), sz(1), sz(1));
    } else if (fish.species === 'blueTang') {
      const mid = fish.segments[Math.floor(fish.segments.length / 2)];
      const mx = px(mid.x);
      const my = px(mid.y);
      pctx.fillStyle = fish.primaryColor;
      pctx.fillRect(mx - k(5), my - k(4), sz(10), sz(8));
      pctx.fillStyle = fish.secondaryColor;
      pctx.fillRect(mx - k(3), my - k(3), sz(6), sz(2));
      const tail = fish.segments[fish.segments.length - 1];
      pctx.fillStyle = fish.finColor;
      pctx.fillRect(px(tail.x) - dir * k(3), px(tail.y) - k(2), sz(3), sz(4));
      pctx.fillStyle = '#09141b';
      pctx.fillRect(hx + dir * k(1), hy - k(1), sz(1), sz(1));
    } else if (fish.species === 'yellowTang') {
      const mid = fish.segments[Math.floor(fish.segments.length / 2)];
      const mx = px(mid.x);
      const my = px(mid.y);
      pctx.fillStyle = fish.finColor;
      pctx.fillRect(mx - k(3), my - k(6), sz(6), sz(12));
      pctx.fillStyle = fish.primaryColor;
      pctx.fillRect(mx - k(5), my - k(4), sz(10), sz(8));
      const tail = fish.segments[fish.segments.length - 1];
      pctx.fillStyle = fish.finColor;
      pctx.fillRect(px(tail.x) - dir * k(2), px(tail.y) - k(2), sz(2), sz(4));
      pctx.fillStyle = '#09141b';
      pctx.fillRect(hx + dir * k(1), hy - k(1), sz(1), sz(1));
    } else if (fish.species === 'butterflyfish') {
      const mid = fish.segments[Math.floor(fish.segments.length / 2)];
      const mx = px(mid.x);
      const my = px(mid.y);
      pctx.fillStyle = fish.primaryColor;
      pctx.fillRect(mx - k(4), my - k(5), sz(9), sz(10));
      pctx.fillStyle = fish.secondaryColor;
      pctx.fillRect(mx - k(1), my - k(4), sz(1), sz(8));
      pctx.fillRect(mx + k(2), my - k(4), sz(1), sz(8));
      pctx.fillStyle = '#182028';
      pctx.fillRect(mx - dir * k(2), my - k(2), sz(2), sz(2));
      pctx.fillStyle = '#09141b';
      pctx.fillRect(hx + dir * k(1), hy - k(1), sz(1), sz(1));
    } else if (fish.species === 'miniTurtle') {
      const cx = px(fish.x);
      const cy = px(fish.y);
      const paddle = Math.sin(fish.swimPhase) > 0 ? 1 : 0;
      // 돔 등껍질 & 배딱지
      pctx.fillStyle = fish.secondaryColor;
      pctx.fillRect(cx - k(4), cy + k(2), sz(8), sz(1));
      pctx.fillStyle = fish.primaryColor;
      pctx.fillRect(cx - k(4), cy - k(2), sz(8), sz(4));
      pctx.fillRect(cx - k(3), cy - k(3), sz(6), sz(1));
      // 목 & 머리 + 붉은 귀 포인트
      pctx.fillStyle = fish.finColor;
      pctx.fillRect(cx + dir * k(4), cy - k(2), sz(3), sz(2));
      pctx.fillStyle = '#e0583c';
      pctx.fillRect(cx + dir * k(5), cy - k(2), sz(1), sz(1));
      // 4개 노 젓기 다리
      pctx.fillStyle = fish.finColor;
      pctx.fillRect(cx + dir * k(2), cy + k(2 + paddle), sz(2), sz(2));
      pctx.fillRect(cx - dir * k(3), cy + k(2 + (1 - paddle)), sz(2), sz(2));
      pctx.fillStyle = '#09141b';
      pctx.fillRect(cx + dir * k(6), cy - k(2), sz(1), sz(1));
    } else if (fish.species === 'jellyfishLong') {
      const cx = px(fish.x);
      const cy = px(fish.y);
      const pulseW = Math.sin(fish.swimPhase) > 0.25 ? 1 : 0;
      pctx.fillStyle = fish.primaryColor;
      pctx.fillRect(cx - k(4 - pulseW), cy - k(3), sz(8 - pulseW * 2), sz(3));
      pctx.fillRect(cx - k(3 - pulseW), cy - k(4), sz(6 - pulseW * 2), sz(1));
      pctx.fillStyle = fish.secondaryColor;
      pctx.fillRect(cx - k(2), cy - k(4), sz(1), sz(3));
      pctx.fillRect(cx + k(1), cy - k(4), sz(1), sz(3));
      pctx.fillStyle = fish.finColor;
      for (let t = 0; t < 8; t++) {
        const sway = Math.round(Math.sin(fish.swimPhase * 0.8 + t * 0.8) * 1.4);
        pctx.fillRect(cx - k(2) + k(sway), cy + k(t + 1), sz(1), sz(1));
        pctx.fillRect(cx + k(1) - k(sway), cy + k(t + 1), sz(1), sz(1));
        if (t < 6) {
          pctx.fillRect(cx + k(sway), cy + k(t), sz(1), sz(1));
        }
      }
    } else if (fish.species === 'jellyfishChubby') {
      const cx = px(fish.x);
      const cy = px(fish.y);
      const pulse = Math.sin(fish.swimPhase) > 0.2 ? 1 : 0;
      pctx.fillStyle = fish.primaryColor;
      pctx.fillRect(cx - k(4 - pulse), cy - k(3), sz(8 - pulse * 2), sz(3));
      pctx.fillRect(cx - k(3 - pulse), cy - k(4), sz(6 - pulse * 2), sz(1));
      pctx.fillStyle = fish.secondaryColor;
      pctx.fillRect(cx - k(2), cy - k(1), sz(1), sz(1));
      pctx.fillRect(cx, cy - k(2), sz(1), sz(1));
      pctx.fillRect(cx + k(2), cy - k(1), sz(1), sz(1));
      pctx.fillStyle = fish.finColor;
      pctx.fillRect(cx - k(2), cy + k(1), sz(1), sz(3));
      pctx.fillRect(cx, cy + k(1), sz(1), sz(4));
      pctx.fillRect(cx + k(2), cy + k(1), sz(1), sz(3));
      pctx.fillStyle = fish.secondaryColor;
      pctx.fillRect(cx - k(2), cy + k(3), sz(1), sz(1));
      pctx.fillRect(cx, cy + k(4), sz(1), sz(1));
      pctx.fillRect(cx + k(2), cy + k(3), sz(1), sz(1));
    } else if (fish.species === 'jellyfishMoon') {
      const cx = px(fish.x);
      const cy = px(fish.y);
      pctx.fillStyle = fish.primaryColor;
      pctx.fillRect(cx - k(5), cy - k(2), sz(10), sz(2));
      pctx.fillRect(cx - k(3), cy - k(3), sz(6), sz(1));
      pctx.fillStyle = fish.secondaryColor;
      pctx.fillRect(cx - k(2), cy - k(2), sz(1), sz(1));
      pctx.fillRect(cx + k(1), cy - k(2), sz(1), sz(1));
      pctx.fillRect(cx - k(1), cy - k(1), sz(2), sz(1));
      pctx.fillStyle = fish.finColor;
      pctx.fillRect(cx - k(4), cy, sz(1), sz(1));
      pctx.fillRect(cx - k(2), cy, sz(1), sz(1));
      pctx.fillRect(cx + k(1), cy, sz(1), sz(1));
      pctx.fillRect(cx + k(3), cy, sz(1), sz(1));
    } else if (fish.species === 'seahorse') {
      const cx = px(fish.x);
      const cy = px(fish.y);
      const finFlip = Math.sin(fish.swimPhase * 3.5) > 0 ? 1 : 0;
      // 왕관 + 머리 + 주둥이
      pctx.fillStyle = fish.finColor;
      pctx.fillRect(cx - dir * k(1), cy - k(6), sz(2), sz(1));
      pctx.fillStyle = fish.primaryColor;
      pctx.fillRect(cx - k(1), cy - k(5), sz(3), sz(2));
      pctx.fillRect(cx + dir * k(2), cy - k(4), sz(2), sz(1));
      // 볼록 배 + 아치 목
      pctx.fillStyle = fish.secondaryColor;
      pctx.fillRect(cx - k(1), cy - k(3), sz(3), sz(4));
      pctx.fillStyle = fish.primaryColor;
      pctx.fillRect(cx - dir * k(1), cy - k(3), sz(1), sz(4));
      // 팔랑이는 등지느러미
      pctx.fillStyle = fish.finColor;
      pctx.fillRect(cx - dir * k(2 + finFlip), cy - k(2), sz(2), sz(2));
      // 말린 꼬리
      pctx.fillStyle = fish.primaryColor;
      pctx.fillRect(cx - k(1), cy + k(1), sz(2), sz(2));
      pctx.fillRect(cx, cy + k(3), sz(2), sz(1));
      pctx.fillRect(cx + dir * k(1), cy + k(2), sz(1), sz(1));
      // 눈
      pctx.fillStyle = '#09141b';
      pctx.fillRect(cx + dir * k(1), cy - k(4), sz(1), sz(1));
    } else if (fish.species === 'goldfish') {
      const mid = fish.segments[Math.floor(fish.segments.length / 2)];
      const mx = px(mid.x);
      const my = px(mid.y);
      pctx.fillStyle = fish.primaryColor;
      pctx.fillRect(mx - k(4), my - k(3), sz(8), sz(6));
      pctx.fillStyle = fish.secondaryColor;
      pctx.fillRect(mx - k(2), my - k(2), sz(4), sz(3));
      pctx.fillStyle = fish.finColor;
      pctx.fillRect(mx - k(1), my - k(5), sz(3), sz(2));
      const tail = fish.segments[fish.segments.length - 1];
      const tx = px(tail.x);
      const ty = px(tail.y);
      pctx.fillRect(tx - dir * k(4), ty - k(4), sz(4), sz(3));
      pctx.fillRect(tx - dir * k(4), ty + k(1), sz(4), sz(3));
      pctx.fillStyle = '#09141b';
      pctx.fillRect(hx + dir * k(1), hy - k(1), sz(1), sz(1));
    } else if (fish.species === 'koi') {
      for (let i = 0; i < fish.segments.length; i++) {
        const sx = px(fish.segments[i].x);
        const sy = px(fish.segments[i].y);
        pctx.fillStyle =
          fish.variant % 3 !== 2 && (i === 0 || i === 2 || i === 4)
            ? fish.secondaryColor
            : fish.primaryColor;
        pctx.fillRect(sx - k(2), sy - k(2), sz(4), sz(3));
      }
      if (fish.variant % 3 === 1) {
        const m1 = fish.segments[1];
        const m3 = fish.segments[3];
        pctx.fillStyle = '#1b222a';
        pctx.fillRect(px(m1.x), px(m1.y) - k(2), sz(1), sz(2));
        pctx.fillRect(px(m3.x), px(m3.y) - k(1), sz(1), sz(2));
      }
      const f1 = fish.segments[1] ?? head;
      pctx.fillStyle = fish.finColor;
      pctx.fillRect(px(f1.x) - k(1), px(f1.y) - k(4), sz(2), sz(2));
      pctx.fillRect(px(f1.x) - k(1), px(f1.y) + k(2), sz(2), sz(2));
      const tail = fish.segments[fish.segments.length - 1];
      pctx.fillRect(px(tail.x) - dir * k(3), px(tail.y) - k(2), sz(3), sz(4));
      pctx.fillStyle = '#09141b';
      pctx.fillRect(hx + dir * k(2), hy - k(1), sz(1), sz(1));
    } else if (fish.species === 'pearlGourami') {
      const mid = fish.segments[Math.floor(fish.segments.length / 2)];
      const mx = px(mid.x);
      const my = px(mid.y);
      pctx.fillStyle = fish.primaryColor;
      pctx.fillRect(mx - k(4), my - k(3), sz(8), sz(4));
      pctx.fillStyle = fish.secondaryColor;
      pctx.fillRect(mx - k(3), my + k(1), sz(7), sz(2));
      pctx.fillStyle = '#f2fbff';
      pctx.fillRect(mx - k(2), my - k(2), sz(1), sz(1));
      pctx.fillRect(mx, my - k(1), sz(1), sz(1));
      pctx.fillRect(mx + k(2), my - k(2), sz(1), sz(1));
      pctx.fillStyle = fish.secondaryColor;
      pctx.fillRect(mx - k(3), my + k(3), sz(4), sz(1));
      const tail = fish.segments[fish.segments.length - 1];
      pctx.fillStyle = fish.finColor;
      pctx.fillRect(px(tail.x) - dir * k(3), px(tail.y) - k(2), sz(2), sz(4));
      pctx.fillStyle = '#09141b';
      pctx.fillRect(hx + dir * k(1), hy - k(1), sz(1), sz(1));
    } else if (fish.species === 'ramirezi') {
      const mid = fish.segments[Math.floor(fish.segments.length / 2)];
      const mx = px(mid.x);
      const my = px(mid.y);
      pctx.fillStyle = fish.primaryColor;
      pctx.fillRect(mx - k(3), my - k(2), sz(7), sz(4));
      pctx.fillStyle = fish.secondaryColor;
      pctx.fillRect(mx - k(3), my - k(1), sz(4), sz(3));
      pctx.fillStyle = '#e84f48';
      pctx.fillRect(mx - k(1), my - k(4), sz(3), sz(2));
      pctx.fillStyle = '#181e28';
      pctx.fillRect(mx, my - k(1), sz(1), sz(2));
      const tail = fish.segments[fish.segments.length - 1];
      pctx.fillStyle = fish.finColor;
      pctx.fillRect(px(tail.x) - dir * k(2), px(tail.y) - k(2), sz(2), sz(4));
      pctx.fillStyle = '#ff4838';
      pctx.fillRect(hx + dir * k(1), hy - k(1), sz(1), sz(1));
    } else if (fish.species === 'moorishIdol') {
      const mid = fish.segments[Math.floor(fish.segments.length / 2)];
      const mx = px(mid.x);
      const my = px(mid.y);
      pctx.fillStyle = fish.primaryColor;
      pctx.fillRect(mx - k(4), my - k(5), sz(9), sz(10));
      pctx.fillStyle = fish.finColor;
      pctx.fillRect(mx - dir * k(4), my - k(4), sz(3), sz(8));
      pctx.fillStyle = fish.secondaryColor;
      pctx.fillRect(mx + dir * k(1), my - k(5), sz(2), sz(10));
      pctx.fillRect(mx - dir * k(2), my - k(4), sz(2), sz(8));
      // 깃대 흰 꼬리 등지느러미
      pctx.fillStyle = fish.primaryColor;
      pctx.fillRect(mx - dir * k(1), my - k(7), sz(2), sz(2));
      pctx.fillRect(mx - dir * k(4), my - k(8), sz(3), sz(1));
      pctx.fillRect(mx - dir * k(7), my - k(7), sz(3), sz(1));
      // 주황 주둥이 + 검은 낫 꼬리
      pctx.fillStyle = '#ff7426';
      pctx.fillRect(hx + dir * k(2), hy, sz(2), sz(1));
      const tail = fish.segments[fish.segments.length - 1];
      pctx.fillStyle = fish.secondaryColor;
      pctx.fillRect(px(tail.x) - dir * k(3), px(tail.y) - k(2), sz(2), sz(4));
      pctx.fillStyle = '#f6e49e';
      pctx.fillRect(hx + dir * k(1), hy - k(1), sz(1), sz(1));
    } else {
      // 베타: 긴 몸통과 하프문 부채 꼬리
      for (let i = 0; i < fish.segments.length; i++) {
        const sx = px(fish.segments[i].x);
        const sy = px(fish.segments[i].y);
        pctx.fillStyle = i < 3 ? fish.secondaryColor : fish.primaryColor;
        pctx.fillRect(sx - k(2), sy - k(2), sz(4), sz(3));
      }
      const mid = fish.segments[4] ?? head;
      pctx.fillStyle = fish.finColor;
      pctx.fillRect(px(mid.x) - k(3), px(mid.y) - k(5), sz(6), sz(3));
      pctx.fillRect(px(mid.x) - k(3), px(mid.y) + k(2), sz(6), sz(3));

      const tail = fish.segments[fish.segments.length - 1];
      const tx = px(tail.x);
      const ty = px(tail.y);
      pctx.fillRect(tx - dir * k(4), ty - k(4), sz(4), sz(8));
      pctx.fillRect(tx - dir * k(6), ty - k(5), sz(3), sz(10));
      pctx.fillStyle = '#09141b';
      pctx.fillRect(hx + dir * k(1), hy - k(1), sz(1), sz(1));
    }

    pctx.restore();
  }

  private drawPixelCleaner(
    pctx: CanvasRenderingContext2D,
    c: CleanerEntity,
    px: (v: number) => number,
    creatureScale = 1.0
  ): void {
    const cx = px(c.x);
    const cy = px(c.y);
    const sc = clamp(creatureScale, 0.35, 3.5);
    const k = (v: number) => Math.round(v * sc);
    const sz = (v: number) => Math.max(1, Math.round(v * sc));

    if (c.kind === 'corydoras') {
      pctx.fillStyle = '#c4be9f';
      pctx.fillRect(cx - k(4), cy - k(2), sz(8), sz(4));
      pctx.fillStyle = '#8b8870';
      pctx.fillRect(cx - k(3), cy - k(3), sz(5), sz(1));
      pctx.fillStyle = '#151c1f';
      pctx.fillRect(cx + c.facing * k(2), cy - k(1), sz(1), sz(1));
    } else if (c.kind === 'pleco') {
      const isGolden = c.variant !== 2;
      pctx.fillStyle = isGolden ? '#ebc355' : '#5e4b3a';
      pctx.fillRect(cx - k(5), cy - k(2), sz(10), sz(4));
      pctx.fillStyle = isGolden ? '#fff2b2' : '#d8bd84';
      pctx.fillRect(cx - k(2), cy - k(1), sz(1), sz(1));
      pctx.fillRect(cx + k(2), cy, sz(1), sz(1));
      pctx.fillStyle = isGolden ? '#f7dc78' : '#7a6450';
      pctx.fillRect(cx + k(5), cy - k(1), sz(1), sz(2));
    } else if (c.kind === 'snail') {
      pctx.fillStyle = '#dfd1ad';
      pctx.fillRect(cx - k(2), cy + k(1), sz(4), sz(1));
      pctx.fillStyle = '#c58c42';
      pctx.fillRect(cx - k(2), cy - k(2), sz(3), sz(3));
    } else {
      const f = c.facing;
      const bodyColor =
        c.variant === 0 ? '#e8463a' : c.variant === 1 ? '#f0c62c' : '#2e8ae8';
      const accentColor =
        c.variant === 0 ? '#f5cab8' : c.variant === 1 ? '#fff0a6' : '#a8dbff';
      const legColor =
        c.variant === 0 ? '#d93c32' : c.variant === 1 ? '#d9ae24' : '#2678cf';

      pctx.fillStyle = bodyColor;
      pctx.fillRect(cx - k(2), cy - k(1), sz(5), sz(2));
      pctx.fillRect(cx - f * k(3), cy, sz(1), sz(1));

      pctx.fillStyle = '#101518';
      pctx.fillRect(cx + f * k(2), cy - k(1), sz(1), sz(1));

      pctx.fillStyle = accentColor;
      pctx.fillRect(cx + f * k(3), cy - k(2), sz(1), sz(1));
      pctx.fillRect(cx + f * k(4), cy - k(2), sz(1), sz(1));

      pctx.fillStyle = legColor;
      pctx.fillRect(cx - f * k(1), cy + k(1), sz(1), sz(1));
      pctx.fillRect(cx + f * k(1), cy + k(1), sz(1), sz(1));

      const reach1 = Math.round((Math.sin(c.phase * 1.6) + 1) * 1.1);
      const reach2 = Math.round((Math.sin(c.phase * 1.6 + Math.PI) + 1) * 1.0);

      pctx.fillStyle = legColor;
      pctx.fillRect(cx + f * k(3), cy, sz(1), sz(1));
      pctx.fillRect(cx + f * k(3 + reach1), cy + k(1), sz(1), sz(1));
      pctx.fillStyle = accentColor;
      pctx.fillRect(cx + f * k(4 + reach1), cy + k(1 + (reach1 === 0 ? 0 : 1)), sz(1), sz(1));

      pctx.fillStyle = legColor;
      pctx.fillRect(cx + f * k(2 + reach2), cy + k(1), sz(1), sz(1));
      pctx.fillStyle = accentColor;
      pctx.fillRect(cx + f * k(3 + reach2), cy + k(reach2 === 0 ? 1 : 2), sz(1), sz(1));
    }
  }

  private drawPixelLine(
    pctx: CanvasRenderingContext2D,
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    thickness = 1
  ): void {
    let cx = Math.round(x0);
    let cy = Math.round(y0);
    const tx = Math.round(x1);
    const ty = Math.round(y1);
    const dx = Math.abs(tx - cx);
    const dy = Math.abs(ty - cy);
    const sx = cx < tx ? 1 : -1;
    const sy = cy < ty ? 1 : -1;
    let err = dx - dy;

    const half = Math.floor(thickness / 2);
    for (let step = 0; step < 300; step++) {
      pctx.fillRect(cx - half, cy - half, thickness, thickness);
      if (cx === tx && cy === ty) break;
      const e2 = 2 * err;
      if (e2 > -dy) {
        err -= dy;
        cx += sx;
      }
      if (e2 < dx) {
        err += dx;
        cy += sy;
      }
    }
  }
}
