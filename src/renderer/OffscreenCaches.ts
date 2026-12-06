import { createSeededRng } from '../engine/math';
import { getSubstrateY } from '../engine/layoutSystem';
import type { WorldBounds } from '../types/aquarium';

/**
 * 메인 렌더 루프의 부하를 줄이기 위해 배경, 빛줄기, 카우스틱스, 바닥 및 스프라이트를
 * 오프스크린 캔버스에 사전 렌더링해 캐싱한다.
 * (shadowBlur 및 ctx.filter는 일절 사용하지 않는다.)
 */
export class OffscreenCaches {
  public backdropCanvas: HTMLCanvasElement;
  public godRaysCanvas: HTMLCanvasElement;
  public causticsBandCanvas: HTMLCanvasElement;
  public substrateCanvas: HTMLCanvasElement;
  public bubbleSprites: HTMLCanvasElement[] = [];
  public glowSprite: HTMLCanvasElement;

  public substrateOffsetY = 0;
  public substrateHeight = 1;
  public causticsHeight = 120;

  private cachedWidth = 0;
  private cachedHeight = 0;
  private cachedDpr = 1;

  constructor() {
    this.backdropCanvas = document.createElement('canvas');
    this.godRaysCanvas = document.createElement('canvas');
    this.causticsBandCanvas = document.createElement('canvas');
    this.substrateCanvas = document.createElement('canvas');
    this.glowSprite = document.createElement('canvas');

    this.buildStaticSprites();
  }

  public ensureBuilt(bounds: WorldBounds): void {
    const w = Math.round(bounds.width);
    const h = Math.round(bounds.height);
    if (
      w === this.cachedWidth &&
      h === this.cachedHeight &&
      bounds.dpr === this.cachedDpr &&
      this.backdropCanvas.width > 0 &&
      this.bubbleSprites.length > 0
    ) {
      return;
    }

    if (this.bubbleSprites.length === 0 || this.glowSprite.width === 0) {
      this.buildStaticSprites();
    }

    this.cachedWidth = w;
    this.cachedHeight = h;
    this.cachedDpr = bounds.dpr;

    this.buildBackdrop(bounds);
    this.buildGodRays(bounds);
    this.buildCausticsBand(bounds);
    this.buildSubstrate(bounds);
  }

  public dispose(): void {
    this.cachedWidth = 0;
    this.cachedHeight = 0;
    this.cachedDpr = 1;
    this.backdropCanvas.width = 0;
    this.godRaysCanvas.width = 0;
    this.causticsBandCanvas.width = 0;
    this.substrateCanvas.width = 0;
    this.glowSprite.width = 0;
    for (const s of this.bubbleSprites) {
      s.width = 0;
    }
    this.bubbleSprites = [];
  }

  private buildStaticSprites(): void {
    // 3단계 해상도의 광택 기포 스프라이트 생성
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
      bodyGrad.addColorStop(0, 'rgba(230, 252, 255, 0.36)');
      bodyGrad.addColorStop(0.65, 'rgba(145, 224, 238, 0.14)');
      bodyGrad.addColorStop(0.92, 'rgba(195, 245, 255, 0.52)');
      bodyGrad.addColorStop(1, 'rgba(195, 245, 255, 0)');

      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();

      // 외곽 유리 반사 림
      ctx.strokeStyle = 'rgba(220, 250, 255, 0.45)';
      ctx.lineWidth = Math.max(1, size * 0.04);
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.92, 0, Math.PI * 2);
      ctx.stroke();

      // 상단 좌측 광택 하이라이트
      ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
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

    // 부드러운 방사형 글로우 스프라이트
    this.glowSprite.width = 96;
    this.glowSprite.height = 96;
    const gctx = this.glowSprite.getContext('2d');
    if (gctx) {
      const grad = gctx.createRadialGradient(48, 48, 2, 48, 48, 46);
      grad.addColorStop(0, 'rgba(196, 244, 248, 0.42)');
      grad.addColorStop(0.45, 'rgba(110, 206, 220, 0.14)');
      grad.addColorStop(1, 'rgba(110, 206, 220, 0)');
      gctx.fillStyle = grad;
      gctx.fillRect(0, 0, 96, 96);
    }
  }

  private buildBackdrop(bounds: WorldBounds): void {
    const w = Math.max(1, Math.round(bounds.width));
    const h = Math.max(1, Math.round(bounds.height));
    this.backdropCanvas.width = w;
    this.backdropCanvas.height = h;
    const ctx = this.backdropCanvas.getContext('2d');
    if (!ctx) return;

    // 1. 상단 공기층 배경 (깊고 차분한 야간 실내/수조 상부 톤)
    const airGrad = ctx.createLinearGradient(0, 0, 0, bounds.waterSurfaceY + 12);
    airGrad.addColorStop(0, '#040d14');
    airGrad.addColorStop(0.7, '#071722');
    airGrad.addColorStop(1, '#0b2534');
    ctx.fillStyle = airGrad;
    ctx.fillRect(0, 0, w, bounds.waterSurfaceY + 12);

    // 2. 수중 배경 그라디언트
    const waterGrad = ctx.createLinearGradient(0, bounds.waterSurfaceY, 0, h);
    waterGrad.addColorStop(0, '#12495e');
    waterGrad.addColorStop(0.18, '#0e3c50');
    waterGrad.addColorStop(0.55, '#092a3b');
    waterGrad.addColorStop(1, '#051722');
    ctx.fillStyle = waterGrad;
    ctx.fillRect(0, bounds.waterSurfaceY, w, h - bounds.waterSurfaceY);

    // 3. 상단 중앙 은은한 수조 조명 방사광
    const topGlow = ctx.createRadialGradient(
      w * 0.5,
      bounds.waterSurfaceY * 0.8,
      20,
      w * 0.5,
      bounds.waterSurfaceY + h * 0.18,
      Math.max(w, h) * 0.68
    );
    topGlow.addColorStop(0, 'rgba(98, 208, 218, 0.20)');
    topGlow.addColorStop(0.45, 'rgba(42, 134, 156, 0.08)');
    topGlow.addColorStop(1, 'rgba(5, 22, 33, 0)');
    ctx.fillStyle = topGlow;
    ctx.fillRect(0, bounds.waterSurfaceY, w, h - bounds.waterSurfaceY);

    // 4. 미세 노이즈 텍스처로 자연스러운 물결 깊이감 부여
    const rng = createSeededRng(10023);
    const dotCount = Math.min(2200, Math.round((w * h) / 420));
    for (let i = 0; i < dotCount; i++) {
      const nx = rng() * w;
      const ny = bounds.waterSurfaceY + rng() * (h - bounds.waterSurfaceY);
      const alpha = 0.014 + rng() * 0.022;
      ctx.fillStyle = rng() < 0.5 ? `rgba(180, 238, 244, ${alpha})` : `rgba(2, 12, 18, ${alpha})`;
      ctx.fillRect(nx, ny, 1.5, 1.5);
    }
  }

  private buildGodRays(bounds: WorldBounds): void {
    // 절반 해상도로 사전 렌더링해 부드러운 빛번짐과 필레이트 절감을 동시에 확보
    const fullW = Math.max(1, Math.round(bounds.width));
    const fullH = Math.max(1, Math.round(bounds.height));
    const w = Math.max(1, Math.ceil(fullW * 0.5));
    const h = Math.max(1, Math.ceil(fullH * 0.5));
    this.godRaysCanvas.width = w;
    this.godRaysCanvas.height = h;
    const ctx = this.godRaysCanvas.getContext('2d');
    if (!ctx) return;

    ctx.scale(0.5, 0.5);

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
      grad.addColorStop(0, `rgba(170, 240, 245, ${ray.alpha})`);
      grad.addColorStop(0.55, `rgba(116, 214, 226, ${ray.alpha * 0.42})`);
      grad.addColorStop(1, 'rgba(80, 180, 200, 0)');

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

  private buildCausticsBand(bounds: WorldBounds): void {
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

    // 256x192 내부 패턴 계산 후 부드럽게 확대하여 자연스러운 물빛 망 형성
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
        data[idx] = 172;
        data[idx + 1] = 242;
        data[idx + 2] = 246;
        data[idx + 3] = Math.round(Math.min(1, ridge) * 185);
      }
    }

    tctx.putImageData(img, 0, 0);
    ctx.drawImage(temp, 0, 0, tileW, bandH);

    // 하단 경계가 전혀 보이지 않도록 destination-in 수직 그라디언트 마스크 적용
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

  private buildSubstrate(bounds: WorldBounds): void {
    const w = Math.max(1, Math.round(bounds.width));
    const h = Math.max(1, Math.round(bounds.height));
    const offsetY = Math.max(
      0,
      Math.floor(bounds.substrateBaseY - Math.max(48, bounds.height * 0.08))
    );
    const subH = Math.max(1, h - offsetY);

    this.substrateOffsetY = offsetY;
    this.substrateHeight = subH;
    this.substrateCanvas.width = w;
    this.substrateCanvas.height = subH;
    const ctx = this.substrateCanvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.translate(0, -offsetY);

    // 1. 뒤쪽 언덕 모래 실루엣 (원근감)
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w; x += 8) {
      const y = getSubstrateY(x, bounds) - 8 - Math.sin(x * 0.015 + 1.2) * 3;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fillStyle = '#26383b';
    ctx.fill();

    // 2. 주 모래/자갈 바닥 곡선 및 그라디언트
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w; x += 6) {
      ctx.lineTo(x, getSubstrateY(x, bounds));
    }
    ctx.lineTo(w, getSubstrateY(w, bounds));
    ctx.lineTo(w, h);
    ctx.closePath();

    const sandGrad = ctx.createLinearGradient(0, bounds.substrateBaseY - 20, 0, h);
    sandGrad.addColorStop(0, '#726b54');
    sandGrad.addColorStop(0.24, '#544e3e');
    sandGrad.addColorStop(0.65, '#353229');
    sandGrad.addColorStop(1, '#1a1b18');
    ctx.fillStyle = sandGrad;
    ctx.fill();

    ctx.clip();

    // 3. 자연스러운 모래 알갱이 및 작은 강자갈 텍스처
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
        ? `rgba(182, 168, 134, ${alpha})`
        : `rgba(28, 25, 20, ${alpha})`;
      ctx.beginPath();
      ctx.ellipse(gx, gy, r * 1.3, r * 0.85, rng() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }

    // 작은 둥근 강자갈 몇 개
    const pebbleCount = Math.max(14, Math.round(w / 48));
    for (let i = 0; i < pebbleCount; i++) {
      const px = rng() * w;
      const py = getSubstrateY(px, bounds) + 4 + rng() * 18;
      const rx = 4 + rng() * 6;
      const ry = 2.4 + rng() * 3.5;
      ctx.fillStyle = rng() < 0.5 ? 'rgba(92, 98, 94, 0.58)' : 'rgba(64, 62, 54, 0.62)';
      ctx.beginPath();
      ctx.ellipse(px, py, rx, ry, (rng() - 0.5) * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();

    // 4. 모래 바닥 상단 부드러운 빛 림
    ctx.beginPath();
    for (let x = 0; x <= w; x += 8) {
      const y = getSubstrateY(x, bounds);
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = 'rgba(184, 214, 198, 0.24)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.restore();
  }
}
