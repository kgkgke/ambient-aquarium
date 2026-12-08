import { createSeededRng } from '../engine/math';
import { getAquascapeStage, getSubstrateY } from '../engine/layoutSystem';
import {
  drawThemeBackdropAtmosphere,
  drawThemeScapeBack,
  drawThemeScapeFore,
  drawThemeScapeMid,
  getThemeSubstrateColors,
  getThemeWaterColors,
} from './aquascapeDraw';
import { renderProjectedScapeLayer } from './aquascapeStage';
import type {
  AquascapeTheme,
  ResolvedSeason,
  SeasonPalette,
  WorldBounds,
} from '../types/aquarium';

/**
 * 메인 렌더 루프의 부하를 줄이기 위해 배경, 빛줄기, 카우스틱스, 바닥, 스케이프 레이어 및 스프라이트를
 * 오프스크린 캔버스에 사전 렌더링해 캐싱한다.
 * 리사이즈, 계절 또는 어항 테마 변경 시에만 캐시를 재생성하며 shadowBlur 및 ctx.filter는 일절 사용하지 않는다.
 */
export class OffscreenCaches {
  public backdropCanvas: HTMLCanvasElement;
  public godRaysCanvas: HTMLCanvasElement;
  public causticsBandCanvas: HTMLCanvasElement;
  public substrateCanvas: HTMLCanvasElement;
  public scapeBackCanvas: HTMLCanvasElement;
  public scapeMidCanvas: HTMLCanvasElement;
  public scapeForeCanvas: HTMLCanvasElement;
  public bubbleSprites: HTMLCanvasElement[] = [];
  public snowflakeSprites: HTMLCanvasElement[] = [];
  public glowSprite: HTMLCanvasElement;
  public moonGlowSprite: HTMLCanvasElement;

  public substrateOffsetY = 0;
  public substrateHeight = 1;
  public causticsHeight = 120;
  public rebuildCount = 0;

  private maxCacheEdge: number;
  private cachedWidth = 0;
  private cachedHeight = 0;
  private cachedDprKey = 0;
  private cachedZoomKey = 0;
  private cachedStageKey = 0;
  private cachedPortraitKey = 0;
  private cachedMaxCacheEdge = 0;
  private cachedSeason: ResolvedSeason | null = null;
  private cachedTheme: AquascapeTheme | null = null;

  constructor(maxCacheEdge = 2400) {
    this.maxCacheEdge = Math.max(256, Math.round(maxCacheEdge));
    this.backdropCanvas = document.createElement('canvas');
    this.godRaysCanvas = document.createElement('canvas');
    this.causticsBandCanvas = document.createElement('canvas');
    this.substrateCanvas = document.createElement('canvas');
    this.scapeBackCanvas = document.createElement('canvas');
    this.scapeMidCanvas = document.createElement('canvas');
    this.scapeForeCanvas = document.createElement('canvas');
    this.glowSprite = document.createElement('canvas');
    this.moonGlowSprite = document.createElement('canvas');

    this.buildStaticSprites();
  }

  public setMaxCacheEdge(maxCacheEdge: number): void {
    this.maxCacheEdge = Math.max(256, Math.round(maxCacheEdge));
  }

  private computeCacheScale(w: number, h: number, dpr: number): number {
    const desired = Math.max(1, dpr);
    const maxByEdge = this.maxCacheEdge / Math.max(1, w, h);
    return Math.max(0.25, Math.min(desired, maxByEdge));
  }

  public ensureBuilt(
    bounds: WorldBounds,
    palette: SeasonPalette,
    theme: AquascapeTheme = 'classic'
  ): void {
    const w = Math.round(bounds.width);
    const h = Math.round(bounds.height);
    const dprKey = Math.round(bounds.dpr * 100);
    const zoomKey = Math.round(bounds.zoomScale * 1000);
    const stage = getAquascapeStage(bounds);
    const stageKey = Math.round(stage.scale * 1000);
    const portraitKey = stage.portraitFrame ? Math.round(stage.portraitFrame.extraHeight) : 0;
    if (
      w === this.cachedWidth &&
      h === this.cachedHeight &&
      dprKey === this.cachedDprKey &&
      zoomKey === this.cachedZoomKey &&
      stageKey === this.cachedStageKey &&
      portraitKey === this.cachedPortraitKey &&
      this.maxCacheEdge === this.cachedMaxCacheEdge &&
      palette.id === this.cachedSeason &&
      theme === this.cachedTheme &&
      this.backdropCanvas.width > 0 &&
      this.bubbleSprites.length > 0 &&
      this.snowflakeSprites.length > 0
    ) {
      return;
    }

    if (
      this.bubbleSprites.length === 0 ||
      this.snowflakeSprites.length === 0 ||
      this.glowSprite.width === 0 ||
      this.moonGlowSprite.width === 0
    ) {
      this.buildStaticSprites();
    }

    this.cachedWidth = w;
    this.cachedHeight = h;
    this.cachedDprKey = dprKey;
    this.cachedZoomKey = zoomKey;
    this.cachedStageKey = stageKey;
    this.cachedPortraitKey = portraitKey;
    this.cachedMaxCacheEdge = this.maxCacheEdge;
    this.cachedSeason = palette.id;
    this.cachedTheme = theme;
    this.rebuildCount += 1;

    this.buildBackdrop(bounds, palette, theme);
    this.buildGodRays(bounds, palette);
    this.buildCausticsBand(bounds, palette);
    this.buildSubstrate(bounds, palette, theme);
    this.buildScapeLayers(bounds, palette, theme);
  }

  public dispose(): void {
    this.cachedWidth = 0;
    this.cachedHeight = 0;
    this.cachedDprKey = 0;
    this.cachedZoomKey = 0;
    this.cachedStageKey = 0;
    this.cachedPortraitKey = 0;
    this.cachedMaxCacheEdge = 0;
    this.cachedSeason = null;
    this.cachedTheme = null;
    this.backdropCanvas.width = 0;
    this.godRaysCanvas.width = 0;
    this.causticsBandCanvas.width = 0;
    this.substrateCanvas.width = 0;
    this.scapeBackCanvas.width = 0;
    this.scapeMidCanvas.width = 0;
    this.scapeForeCanvas.width = 0;
    this.glowSprite.width = 0;
    this.moonGlowSprite.width = 0;
    for (const s of this.bubbleSprites) {
      s.width = 0;
    }
    for (const s of this.snowflakeSprites) {
      s.width = 0;
    }
    this.bubbleSprites = [];
    this.snowflakeSprites = [];
  }

  private buildStaticSprites(): void {
    // 1. 3단계 해상도의 광택 기포 스프라이트 생성
    const sizes = [16, 28, 40];
    this.bubbleSprites = sizes.map((size) => {
      const c = document.createElement('canvas');
      c.width = size;
      c.height = size;
      const ctx = c.getContext('2d');
      if (!ctx) return c;

      const cx = size * 0.5;
      const cy = size * 0.5;
      const r = size * 0.42;

      const bodyGrad = ctx.createRadialGradient(
        cx - r * 0.28,
        cy - r * 0.28,
        r * 0.1,
        cx,
        cy,
        r
      );
      bodyGrad.addColorStop(0, 'rgba(230, 252, 255, 0.38)');
      bodyGrad.addColorStop(0.65, 'rgba(145, 224, 238, 0.15)');
      bodyGrad.addColorStop(0.92, 'rgba(195, 245, 255, 0.54)');
      bodyGrad.addColorStop(1, 'rgba(195, 245, 255, 0)');

      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(220, 250, 255, 0.46)';
      ctx.lineWidth = Math.max(1, size * 0.04);
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.92, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.74)';
      ctx.beginPath();
      ctx.ellipse(
        cx - r * 0.34,
        cy - r * 0.34,
        r * 0.22,
        r * 0.12,
        -Math.PI * 0.25,
        0,
        Math.PI * 2
      );
      ctx.fill();

      return c;
    });

    // 2. 3종 스노우볼 스타일 눈송이 스프라이트 사전 렌더링
    const snowSizes = [18, 24, 30];
    this.snowflakeSprites = snowSizes.map((size, idx) => {
      const c = document.createElement('canvas');
      c.width = size;
      c.height = size;
      const ctx = c.getContext('2d');
      if (!ctx) return c;

      const cx = size * 0.5;
      const cy = size * 0.5;
      const r = size * 0.42;

      const halo = ctx.createRadialGradient(cx, cy, 0.5, cx, cy, r);
      halo.addColorStop(0, 'rgba(245, 252, 255, 0.95)');
      halo.addColorStop(0.42, 'rgba(222, 242, 255, 0.55)');
      halo.addColorStop(1, 'rgba(200, 232, 252, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();

      if (idx > 0) {
        // 부드러운 6방 결정 선
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
        ctx.lineWidth = 1;
        for (let a = 0; a < 3; a++) {
          const ang = (a * Math.PI) / 3;
          const arm = r * 0.62;
          ctx.beginPath();
          ctx.moveTo(cx - Math.cos(ang) * arm, cy - Math.sin(ang) * arm);
          ctx.lineTo(cx + Math.cos(ang) * arm, cy + Math.sin(ang) * arm);
          ctx.stroke();
        }
      }

      return c;
    });

    // 3. 부드러운 방사형 발광 스프라이트
    this.glowSprite.width = 96;
    this.glowSprite.height = 96;
    const gctx = this.glowSprite.getContext('2d');
    if (gctx) {
      const grad = gctx.createRadialGradient(48, 48, 2, 48, 48, 46);
      grad.addColorStop(0, 'rgba(255, 224, 160, 0.48)');
      grad.addColorStop(0.45, 'rgba(180, 226, 220, 0.16)');
      grad.addColorStop(1, 'rgba(110, 206, 220, 0)');
      gctx.fillStyle = grad;
      gctx.fillRect(0, 0, 96, 96);
    }

    // 4. 야간 무드등용 달빛 스프라이트
    this.moonGlowSprite.width = 160;
    this.moonGlowSprite.height = 160;
    const mctx = this.moonGlowSprite.getContext('2d');
    if (mctx) {
      const mgrad = mctx.createRadialGradient(80, 80, 6, 80, 80, 78);
      mgrad.addColorStop(0, 'rgba(222, 240, 255, 0.85)');
      mgrad.addColorStop(0.24, 'rgba(176, 214, 245, 0.34)');
      mgrad.addColorStop(0.6, 'rgba(110, 166, 216, 0.09)');
      mgrad.addColorStop(1, 'rgba(60, 110, 160, 0)');
      mctx.fillStyle = mgrad;
      mctx.fillRect(0, 0, 160, 160);
    }
  }

  private buildBackdrop(
    bounds: WorldBounds,
    palette: SeasonPalette,
    theme: AquascapeTheme
  ): void {
    const w = Math.max(1, Math.round(bounds.width));
    const h = Math.max(1, Math.round(bounds.height));
    const cacheScale = this.computeCacheScale(w, h, bounds.dpr);
    this.backdropCanvas.width = Math.max(1, Math.round(w * cacheScale));
    this.backdropCanvas.height = Math.max(1, Math.round(h * cacheScale));
    const ctx = this.backdropCanvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.scale(cacheScale, cacheScale);
    const waterColors = getThemeWaterColors(theme, palette);

    // 수중 배경 그라디언트 (상단 공기층은 시간대 조명 전환을 위해 렌더 시 동적 채색)
    const waterGrad = ctx.createLinearGradient(0, bounds.waterSurfaceY, 0, h);
    waterGrad.addColorStop(0, waterColors.waterTop);
    waterGrad.addColorStop(0.22, waterColors.waterMid);
    waterGrad.addColorStop(0.6, waterColors.waterDeep);
    waterGrad.addColorStop(1, waterColors.waterBottom);
    ctx.fillStyle = waterGrad;
    ctx.fillRect(0, Math.max(0, bounds.waterSurfaceY - 16), w, h);

    // 상단 중앙 은은한 수조 조명 방사광
    const [gr, gg, gb] = waterColors.topGlowRgb;
    const topGlow = ctx.createRadialGradient(
      w * 0.5,
      bounds.waterSurfaceY * 0.85,
      20,
      w * 0.5,
      bounds.waterSurfaceY + h * 0.18,
      Math.max(w, h) * 0.68
    );
    topGlow.addColorStop(0, `rgba(${gr}, ${gg}, ${gb}, 0.22)`);
    topGlow.addColorStop(0.45, `rgba(${gr}, ${gg}, ${gb}, 0.08)`);
    topGlow.addColorStop(1, 'rgba(5, 22, 33, 0)');
    ctx.fillStyle = topGlow;
    ctx.fillRect(0, Math.max(0, bounds.waterSurfaceY - 16), w, h);

    drawThemeBackdropAtmosphere(ctx, bounds, theme);

    // 확대 배율에서도 네모 도트가 도드라지지 않도록 도트 크기 보정
    const rng = createSeededRng(10023);
    const dotCount = Math.min(2000, Math.round((w * h) / 450));
    const dotSize = Math.max(0.55, 1.4 / Math.max(1, bounds.dpr * 0.55));
    for (let i = 0; i < dotCount; i++) {
      const nx = rng() * w;
      const ny = bounds.waterSurfaceY + rng() * (h - bounds.waterSurfaceY);
      const alpha = 0.014 + rng() * 0.022;
      ctx.fillStyle =
        rng() < 0.5 ? `rgba(180, 238, 244, ${alpha})` : `rgba(2, 12, 18, ${alpha})`;
      ctx.fillRect(nx, ny, dotSize, dotSize);
    }
    ctx.restore();
  }

  private buildGodRays(bounds: WorldBounds, palette: SeasonPalette): void {
    const fullW = Math.max(1, Math.round(bounds.width));
    const fullH = Math.max(1, Math.round(bounds.height));
    const rayScale = Math.max(
      0.25,
      Math.min(
        Math.max(0.5, bounds.dpr * 0.5),
        (this.maxCacheEdge * 0.55) / Math.max(1, fullW, fullH)
      )
    );
    const w = Math.max(1, Math.ceil(fullW * rayScale));
    const h = Math.max(1, Math.ceil(fullH * rayScale));
    this.godRaysCanvas.width = w;
    this.godRaysCanvas.height = h;
    const ctx = this.godRaysCanvas.getContext('2d');
    if (!ctx) return;

    ctx.scale(rayScale, rayScale);

    const [rr, rg, rb] = palette.rayRgb;
    const raySpecs = [
      { xRatio: 0.18, topW: 54, botW: 145, skew: 70, alpha: 0.08 },
      { xRatio: 0.34, topW: 88, botW: 210, skew: 95, alpha: 0.10 },
      { xRatio: 0.52, topW: 110, botW: 260, skew: 105, alpha: 0.115 },
      { xRatio: 0.71, topW: 72, botW: 185, skew: 88, alpha: 0.085 },
      { xRatio: 0.86, topW: 48, botW: 130, skew: 64, alpha: 0.065 },
    ];

    const topY = bounds.waterSurfaceY;
    const endY = fullH * 0.88;

    for (const ray of raySpecs) {
      const cx = fullW * ray.xRatio;
      const grad = ctx.createLinearGradient(cx, topY, cx + ray.skew, endY);
      grad.addColorStop(0, `rgba(${rr}, ${rg}, ${rb}, ${ray.alpha})`);
      grad.addColorStop(0.55, `rgba(${rr}, ${rg}, ${rb}, ${ray.alpha * 0.4})`);
      grad.addColorStop(1, `rgba(${rr}, ${rg}, ${rb}, 0)`);

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(cx - ray.topW * 0.5, topY);
      ctx.lineTo(cx + ray.topW * 0.5, topY);
      ctx.lineTo(cx + ray.skew + ray.botW * 0.5, endY);
      ctx.lineTo(cx + ray.skew - ray.botW * 0.5, endY);
      ctx.closePath();
      ctx.fill();
    }
  }

  private buildCausticsBand(bounds: WorldBounds, palette: SeasonPalette): void {
    const tileW = 512;
    const bandH = Math.max(
      96,
      Math.round((bounds.substrateBaseY - bounds.waterSurfaceY) * 0.72)
    );
    this.causticsHeight = bandH;
    this.causticsBandCanvas.width = tileW;
    this.causticsBandCanvas.height = bandH;
    const ctx = this.causticsBandCanvas.getContext('2d');
    if (!ctx) return;

    const texW = 256;
    const texH = 192;
    const temp = document.createElement('canvas');
    temp.width = texW;
    temp.height = texH;
    const tctx = temp.getContext('2d');
    if (!tctx) return;

    const rng = createSeededRng(7711);
    const points: Array<{ x: number; y: number }> = [];
    for (let i = 0; i < 20; i++) {
      points.push({ x: rng() * texW, y: rng() * texH });
    }

    const [cr, cg, cb] = palette.causticsRgb;
    const img = tctx.createImageData(texW, texH);
    const data = img.data;
    const TAU = Math.PI * 2;

    for (let y = 0; y < texH; y++) {
      const ny = y / texH;
      for (let x = 0; x < texW; x++) {
        const nx = x / texW;
        let d1 = 999999;
        let d2 = 999999;

        for (let i = 0; i < points.length; i++) {
          let dx = Math.abs(x - points[i].x);
          let dy = Math.abs(y - points[i].y);
          if (dx > texW * 0.5) dx = texW - dx;
          if (dy > texH * 0.5) dy = texH - dy;
          const dist = Math.hypot(dx, dy);
          if (dist < d1) {
            d2 = d1;
            d1 = dist;
          } else if (dist < d2) {
            d2 = dist;
          }
        }

        const edge = Math.max(0, 1 - (d2 - d1) / 13);
        const wave =
          0.5 +
          0.28 * Math.sin(nx * TAU * 3 + Math.sin(ny * TAU * 2) * 1.4) +
          0.22 * Math.cos(ny * TAU * 2 - nx * TAU * 2);
        const ridge = Math.pow(edge, 2.4) * 0.72 + Math.pow(Math.max(0, wave), 3) * 0.28;

        const idx = (y * texW + x) * 4;
        data[idx] = cr;
        data[idx + 1] = cg;
        data[idx + 2] = cb;
        data[idx + 3] = Math.round(Math.min(1, ridge) * 185);
      }
    }

    tctx.putImageData(img, 0, 0);
    ctx.drawImage(temp, 0, 0, tileW, bandH);

    // 하단 경계 절단선이 보이지 않도록 수직 페이드 마스크 적용
    ctx.save();
    ctx.globalCompositeOperation = 'destination-in';
    const maskGrad = ctx.createLinearGradient(0, 0, 0, bandH);
    maskGrad.addColorStop(0, 'rgba(255, 255, 255, 0.25)');
    maskGrad.addColorStop(0.08, 'rgba(255, 255, 255, 1)');
    maskGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.52)');
    maskGrad.addColorStop(0.84, 'rgba(255, 255, 255, 0.12)');
    maskGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = maskGrad;
    ctx.fillRect(0, 0, tileW, bandH);
    ctx.restore();
  }

  private buildSubstrate(
    bounds: WorldBounds,
    palette: SeasonPalette,
    theme: AquascapeTheme
  ): void {
    const w = Math.max(1, Math.round(bounds.width));
    const h = Math.max(1, Math.round(bounds.height));
    const stage = getAquascapeStage(bounds);
    const offsetY = Math.max(
      0,
      Math.floor(
        bounds.substrateBaseY - Math.max(48, bounds.height * 0.08, 32 * stage.scale + 20)
      )
    );
    const subH = Math.max(1, h - offsetY + 6);
    const subColors = getThemeSubstrateColors(theme, palette);
    const cacheScale = this.computeCacheScale(w + 8, subH, bounds.dpr);
    const step = Math.max(2, Math.min(6, w / 80));

    this.substrateOffsetY = offsetY;
    this.substrateHeight = subH;
    this.substrateCanvas.width = Math.max(1, Math.round((w + 8) * cacheScale));
    this.substrateCanvas.height = Math.max(1, Math.round(subH * cacheScale));
    const ctx = this.substrateCanvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.scale(cacheScale, cacheScale);
    ctx.translate(4, -offsetY);

    ctx.beginPath();
    ctx.moveTo(-4, h + 6);
    for (let x = -4; x <= w + 4; x += step) {
      const y = getSubstrateY(x, bounds) - 8 - Math.sin(x * 0.015 + 1.2) * 3;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w + 4, getSubstrateY(w + 4, bounds) - 8 - Math.sin((w + 4) * 0.015 + 1.2) * 3);
    ctx.lineTo(w + 4, h + 6);
    ctx.closePath();
    ctx.fillStyle = subColors.sandBack;
    ctx.fill();

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-4, h + 6);
    for (let x = -4; x <= w + 4; x += step) {
      ctx.lineTo(x, getSubstrateY(x, bounds));
    }
    ctx.lineTo(w + 4, getSubstrateY(w + 4, bounds));
    ctx.lineTo(w + 4, h + 6);
    ctx.closePath();

    const sandGrad = ctx.createLinearGradient(0, bounds.substrateBaseY - 20, 0, h);
    sandGrad.addColorStop(0, subColors.sandTop);
    sandGrad.addColorStop(0.24, subColors.sandMid);
    sandGrad.addColorStop(0.65, subColors.sandDeep);
    sandGrad.addColorStop(1, subColors.sandBottom);
    ctx.fillStyle = sandGrad;
    ctx.fill();

    ctx.clip();

    const rng = createSeededRng(30917);
    const grainCount = Math.min(2400, Math.round(w * 2.0));
    for (let i = 0; i < grainCount; i++) {
      const gx = rng() * w;
      const surfaceY = getSubstrateY(gx, bounds);
      const gy = surfaceY + rng() * (h - surfaceY);
      const depth = (gy - surfaceY) / Math.max(1, h - surfaceY);
      const r = 0.8 + rng() * 1.9;
      const bright = rng() < 0.45;
      const alpha = (0.12 + rng() * 0.2) * (1 - depth * 0.65);

      ctx.fillStyle = bright
        ? `${subColors.grainLightRgb} ${alpha})`
        : `${subColors.grainDarkRgb} ${alpha})`;
      ctx.beginPath();
      ctx.ellipse(gx, gy, r * 1.3, r * 0.85, rng() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }

    const pebbleCount = Math.max(14, Math.round(w / 48));
    for (let i = 0; i < pebbleCount; i++) {
      const px = rng() * w;
      const py = getSubstrateY(px, bounds) + 4 + rng() * 18;
      const rx = 4 + rng() * 6;
      const ry = 2.4 + rng() * 3.5;
      ctx.fillStyle = rng() < 0.5 ? subColors.pebbleLight : subColors.pebbleDark;
      ctx.beginPath();
      ctx.ellipse(px, py, rx, ry, (rng() - 0.5) * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();

    ctx.beginPath();
    for (let x = 0; x <= w; x += step) {
      const y = getSubstrateY(x, bounds);
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.lineTo(w, getSubstrateY(w, bounds));
    ctx.strokeStyle = subColors.sandRim;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.restore();
  }

  private buildScapeLayers(
    bounds: WorldBounds,
    palette: SeasonPalette,
    theme: AquascapeTheme
  ): void {
    const targets = [
      this.scapeBackCanvas,
      this.scapeMidCanvas,
      this.scapeForeCanvas,
    ];
    if (theme === 'classic' && !getAquascapeStage(bounds).portraitFrame) {
      for (const canvas of targets) {
        canvas.width = 1;
        canvas.height = 1;
      }
      return;
    }

    const w = Math.max(1, Math.round(bounds.width));
    const h = Math.max(1, Math.round(bounds.height));
    const cacheScale = this.computeCacheScale(w, h, bounds.dpr);
    const builders = [drawThemeScapeBack, drawThemeScapeMid, drawThemeScapeFore];

    for (let i = 0; i < targets.length; i++) {
      const canvas = targets[i];
      canvas.width = Math.max(1, Math.round(w * cacheScale));
      canvas.height = Math.max(1, Math.round(h * cacheScale));
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.save();
        ctx.scale(cacheScale, cacheScale);
        renderProjectedScapeLayer(
          ctx,
          bounds,
          theme,
          palette,
          builders[i],
          cacheScale,
          this.maxCacheEdge
        );
        ctx.restore();
      }
    }
  }
}
