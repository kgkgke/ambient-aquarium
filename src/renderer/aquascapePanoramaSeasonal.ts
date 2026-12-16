import { getSubstrateY } from '../engine/layoutSystem';
import { clamp, createSeededRng } from '../engine/math';
import type { SeasonalAquascapeTheme } from '../services/seasonalSpecial';
import type { WorldBounds } from '../types/aquarium';

interface WingSpan {
  w: number;
  surf: number;
  sub: number;
  depth: number;
  minX: number;
  maxX: number;
  hasLeft: boolean;
  hasRight: boolean;
}

function getWingSpan(bounds: WorldBounds): WingSpan {
  const w = bounds.width;
  const surf = bounds.waterSurfaceY;
  const sub = bounds.substrateBaseY;
  const depth = Math.max(120, sub - surf);
  const minX = bounds.canonicalMinX ?? 0;
  const maxX = bounds.canonicalMaxX ?? w;
  return {
    w,
    surf,
    sub,
    depth,
    minX,
    maxX,
    hasLeft: minX < -12,
    hasRight: maxX > w + 12,
  };
}

function isInWingRange(x: number, pad: number, span: WingSpan): boolean {
  return x >= span.minX - pad && x <= span.maxX + pad;
}

function drawRadialGlow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  innerColor: string,
  outerColor: string
): void {
  const g = ctx.createRadialGradient(x, y, Math.max(1, r * 0.08), x, y, r);
  g.addColorStop(0, innerColor);
  g.addColorStop(1, outerColor);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function drawBlossomCloud(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  seed: number,
  colors: readonly string[],
  count = 16
): void {
  const rng = createSeededRng(seed);
  for (let i = 0; i < count; i++) {
    const px = cx + (rng() - 0.5) * rx * 1.8;
    const py = cy + (rng() - 0.5) * ry * 1.6;
    const pr = clamp(Math.min(rx, ry) * (0.28 + rng() * 0.25), 5, 26);
    ctx.fillStyle = colors[i % colors.length];
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawFivePetalFlower(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  petalC: string,
  centerC: string
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = petalC;
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
    ctx.beginPath();
    ctx.ellipse(
      Math.cos(a) * r * 0.55,
      Math.sin(a) * r * 0.55,
      r * 0.42,
      r * 0.26,
      a,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }
  ctx.fillStyle = centerC;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawButterflySilhouette(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  tilt: number,
  wingColor: string,
  accentColor: string
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.fillStyle = wingColor;
  ctx.beginPath();
  ctx.ellipse(-size * 0.34, -size * 0.14, size * 0.36, size * 0.24, -0.45, 0, Math.PI * 2);
  ctx.ellipse(size * 0.34, -size * 0.14, size * 0.36, size * 0.24, 0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = accentColor;
  ctx.beginPath();
  ctx.ellipse(-size * 0.24, size * 0.18, size * 0.24, size * 0.18, 0.35, 0, Math.PI * 2);
  ctx.ellipse(size * 0.24, size * 0.18, size * 0.24, size * 0.18, -0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2d242c';
  ctx.fillRect(-1.2, -size * 0.28, 2.4, size * 0.56);
  ctx.restore();
}

function drawCurvedPalm(
  ctx: CanvasRenderingContext2D,
  baseX: number,
  baseY: number,
  topX: number,
  topY: number,
  bendOffset: number,
  scale = 1
): void {
  ctx.save();
  ctx.strokeStyle = '#6c4e32';
  ctx.lineWidth = 13 * scale;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(baseX, baseY);
  ctx.quadraticCurveTo((baseX + topX) * 0.5 + bendOffset * scale, (baseY + topY) * 0.5, topX, topY);
  ctx.stroke();

  ctx.fillStyle = '#4e341e';
  ctx.beginPath();
  ctx.arc(topX - 5 * scale, topY + 6 * scale, 5.2 * scale, 0, Math.PI * 2);
  ctx.arc(topX + 5 * scale, topY + 7 * scale, 5.2 * scale, 0, Math.PI * 2);
  ctx.fill();

  for (let i = 0; i < 6; i++) {
    const a = -Math.PI * 0.9 + (i / 5) * Math.PI * 1.8;
    const endX = topX + Math.cos(a) * 66 * scale;
    const endY = topY + Math.sin(a) * 30 * scale + 18 * scale;
    const midX = topX + Math.cos(a) * 34 * scale;
    const midY = topY + Math.sin(a) * 10 * scale - 16 * scale;
    ctx.fillStyle = i % 2 === 0 ? '#2b8646' : '#3ca85c';
    ctx.beginPath();
    ctx.moveTo(topX, topY);
    ctx.quadraticCurveTo(midX, midY, endX, endY);
    ctx.quadraticCurveTo(midX, midY + 12 * scale, topX, topY);
    ctx.fill();
  }
  ctx.restore();
}

function drawRoundedBoulder(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  rx: number,
  ry: number,
  topC: string,
  botC: string,
  mossC?: string
): void {
  const g = ctx.createLinearGradient(x, baseY - ry * 1.5, x, baseY + ry * 0.4);
  g.addColorStop(0, topC);
  g.addColorStop(1, botC);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(x, baseY - ry * 0.35, rx, ry, 0, Math.PI * 0.92, Math.PI * 2.08);
  ctx.quadraticCurveTo(x + rx * 0.5, baseY + 6, x, baseY + 5);
  ctx.quadraticCurveTo(x - rx * 0.5, baseY + 6, x - rx * 0.96, baseY - ry * 0.12);
  ctx.closePath();
  ctx.fill();

  if (mossC) {
    ctx.fillStyle = mossC;
    ctx.beginPath();
    ctx.ellipse(x - rx * 0.14, baseY - ry * 0.98, rx * 0.52, ry * 0.28, -0.08, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawMapleLeafShape(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  rot: number,
  color: string
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, r * 0.85);
  ctx.lineTo(-r * 0.14, r * 0.28);
  ctx.lineTo(-r * 0.85, r * 0.15);
  ctx.lineTo(-r * 0.48, -r * 0.18);
  ctx.lineTo(-r * 0.65, -r * 0.65);
  ctx.lineTo(-r * 0.22, -r * 0.48);
  ctx.lineTo(0, -r);
  ctx.lineTo(r * 0.22, -r * 0.48);
  ctx.lineTo(r * 0.65, -r * 0.65);
  ctx.lineTo(r * 0.48, -r * 0.18);
  ctx.lineTo(r * 0.85, r * 0.15);
  ctx.lineTo(r * 0.14, r * 0.28);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawGnarledTreeTrunk(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  cx: number,
  cy: number,
  x1: number,
  y1: number,
  width: number,
  color: string
): void {
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo(cx, cy, x1, y1);
  ctx.stroke();
}

function drawJackOLanternProp(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  r: number,
  variant: number
): void {
  ctx.save();
  ctx.translate(x, baseY - r * 0.72);
  drawRadialGlow(ctx, 0, 0, r * 1.9, 'rgba(255, 168, 42, 0.36)', 'rgba(255, 120, 20, 0)');

  ctx.fillStyle = '#366626';
  ctx.fillRect(-r * 0.14, -r * 1.1, r * 0.28, r * 0.36);

  ctx.fillStyle = variant % 2 === 0 ? '#e66c1c' : '#d65214';
  ctx.beginPath();
  ctx.ellipse(-r * 0.32, 0, r * 0.56, r * 0.78, 0, 0, Math.PI * 2);
  ctx.ellipse(r * 0.32, 0, r * 0.56, r * 0.78, 0, 0, Math.PI * 2);
  ctx.ellipse(0, 0, r * 0.62, r * 0.82, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffec78';
  for (const ex of [-r * 0.34, r * 0.34]) {
    ctx.beginPath();
    ctx.moveTo(ex, -r * 0.28);
    ctx.lineTo(ex + r * 0.16, -r * 0.04);
    ctx.lineTo(ex - r * 0.16, -r * 0.04);
    ctx.closePath();
    ctx.fill();
  }
  ctx.beginPath();
  ctx.moveTo(-r * 0.44, r * 0.24);
  ctx.lineTo(-r * 0.2, r * 0.4);
  ctx.lineTo(0, r * 0.24);
  ctx.lineTo(r * 0.2, r * 0.4);
  ctx.lineTo(r * 0.44, r * 0.24);
  ctx.lineTo(r * 0.32, r * 0.48);
  ctx.lineTo(-r * 0.32, r * 0.48);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawGravestone(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  w: number,
  h: number,
  tilt: number
): void {
  ctx.save();
  ctx.translate(x, baseY);
  ctx.rotate(tilt);
  ctx.fillStyle = '#4c4660';
  ctx.beginPath();
  ctx.arc(0, -h * 0.62, w * 0.5, Math.PI, 0);
  ctx.lineTo(w * 0.5, 4);
  ctx.lineTo(-w * 0.5, 4);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#332e42';
  ctx.fillRect(-2, -h * 0.68, 4, h * 0.32);
  ctx.fillRect(-w * 0.22, -h * 0.56, w * 0.44, 3.5);
  ctx.restore();
}

function drawSnowyPine(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  width: number,
  height: number,
  tiers: number,
  darkC: string,
  midC: string,
  snowC: string
): void {
  ctx.save();
  ctx.fillStyle = '#4c3020';
  ctx.fillRect(x - width * 0.08, baseY - height * 0.14, width * 0.16, height * 0.16);

  for (let i = 0; i < tiers; i++) {
    const t0 = i / tiers;
    const t1 = (i + 1) / tiers;
    const tierBotY = baseY - height * 0.11 - t0 * height * 0.72;
    const tierTopY = baseY - height * (0.28 + t1 * 0.72);
    const tierW = width * (1 - t0 * 0.66);

    const g = ctx.createLinearGradient(x, tierTopY, x, tierBotY);
    g.addColorStop(0, midC);
    g.addColorStop(1, darkC);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x, tierTopY);
    ctx.lineTo(x + tierW * 0.5, tierBotY);
    ctx.quadraticCurveTo(x, tierBotY + 8, x - tierW * 0.5, tierBotY);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = snowC;
    ctx.beginPath();
    ctx.moveTo(x, tierTopY);
    ctx.lineTo(x + tierW * 0.32, tierTopY + (tierBotY - tierTopY) * 0.44);
    ctx.quadraticCurveTo(x, tierTopY + (tierBotY - tierTopY) * 0.3, x - tierW * 0.32, tierTopY + (tierBotY - tierTopY) * 0.44);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawVillageChalet(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  w: number,
  h: number,
  wallC: string,
  roofC: string
): void {
  ctx.save();
  ctx.translate(x, baseY);

  ctx.fillStyle = '#6c4036';
  ctx.fillRect(-w * 0.28, -h * 1.08, w * 0.14, h * 0.36);
  ctx.fillStyle = 'rgba(232, 244, 255, 0.52)';
  ctx.beginPath();
  ctx.arc(-w * 0.21, -h * 1.15, w * 0.06, 0, Math.PI * 2);
  ctx.arc(-w * 0.26, -h * 1.24, w * 0.08, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = wallC;
  ctx.fillRect(-w * 0.46, -h * 0.62, w * 0.92, h * 0.62);
  ctx.fillStyle = '#563626';
  ctx.fillRect(-w * 0.48, -h * 0.62, w * 0.06, h * 0.62);
  ctx.fillRect(w * 0.42, -h * 0.62, w * 0.06, h * 0.62);

  ctx.fillStyle = '#4c2c1c';
  ctx.beginPath();
  ctx.arc(0, -h * 0.22, w * 0.11, Math.PI, 0);
  ctx.lineTo(w * 0.11, 0);
  ctx.lineTo(-w * 0.11, 0);
  ctx.closePath();
  ctx.fill();

  for (const wx of [-w * 0.27, w * 0.27]) {
    drawRadialGlow(ctx, wx, -h * 0.34, w * 0.24, 'rgba(255, 224, 128, 0.54)', 'rgba(255, 196, 80, 0)');
    ctx.fillStyle = '#ffe284';
    ctx.fillRect(wx - w * 0.09, -h * 0.44, w * 0.18, h * 0.2);
    ctx.strokeStyle = '#563626';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(wx - w * 0.09, -h * 0.44, w * 0.18, h * 0.2);
    ctx.beginPath();
    ctx.moveTo(wx, -h * 0.44);
    ctx.lineTo(wx, -h * 0.24);
    ctx.moveTo(wx - w * 0.09, -h * 0.34);
    ctx.lineTo(wx + w * 0.09, -h * 0.34);
    ctx.stroke();
  }

  ctx.fillStyle = roofC;
  ctx.beginPath();
  ctx.moveTo(-w * 0.58, -h * 0.58);
  ctx.lineTo(0, -h * 1.05);
  ctx.lineTo(w * 0.58, -h * 0.58);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#eef6ff';
  ctx.beginPath();
  ctx.moveTo(-w * 0.6, -h * 0.56);
  ctx.lineTo(0, -h * 1.07);
  ctx.lineTo(w * 0.6, -h * 0.56);
  ctx.quadraticCurveTo(w * 0.32, -h * 0.48, w * 0.1, -h * 0.58);
  ctx.quadraticCurveTo(-w * 0.22, -h * 0.48, -w * 0.6, -h * 0.56);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function drawGiftParcel(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  w: number,
  h: number,
  boxColor: string,
  ribbonColor: string
): void {
  ctx.save();
  ctx.translate(x, baseY);
  ctx.fillStyle = boxColor;
  ctx.fillRect(-w * 0.5, -h, w, h);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.fillRect(-w * 0.54, -h, w * 1.08, h * 0.24);
  ctx.fillStyle = ribbonColor;
  ctx.fillRect(-w * 0.09, -h, w * 0.18, h);
  ctx.fillRect(-w * 0.5, -h * 0.58, w, h * 0.18);
  ctx.beginPath();
  ctx.ellipse(-w * 0.16, -h - 3, w * 0.15, h * 0.14, -0.35, 0, Math.PI * 2);
  ctx.ellipse(w * 0.16, -h - 3, w * 0.15, h * 0.14, 0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/* ============================================================================
 * 1. 계절 테마 원경 파노라마 레이어 (Back)
 * ========================================================================== */

export function drawSeasonalPanoramaBack(
  ctx: CanvasRenderingContext2D,
  bounds: WorldBounds,
  theme: SeasonalAquascapeTheme
): void {
  const span = getWingSpan(bounds);
  if (!span.hasLeft && !span.hasRight) return;
  const { w, surf, sub, depth } = span;

  if (theme === 'springBlossom') {
    const mistPuffs: ReadonlyArray<readonly [number, number, number]> = [
      [-260, 0.36, 94],
      [-580, 0.42, 112],
      [-940, 0.34, 102],
      [-1320, 0.4, 118],
      [w + 260, 0.34, 98],
      [w + 620, 0.42, 116],
      [w + 1020, 0.36, 108],
      [w + 1380, 0.4, 114],
    ];
    for (const [cx, yFrac, r] of mistPuffs) {
      if (!isInWingRange(cx, r + 40, span)) continue;
      ctx.fillStyle = 'rgba(255, 198, 222, 0.16)';
      ctx.beginPath();
      ctx.arc(cx, sub - depth * yFrac, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 좌측 원경 도리이 실루엣
    if (span.hasLeft && isInWingRange(-460, 90, span)) {
      const tx = -460;
      const ty = sub - depth * 0.12;
      ctx.fillStyle = 'rgba(116, 62, 78, 0.48)';
      ctx.fillRect(tx - 32, ty - 74, 7, 76);
      ctx.fillRect(tx + 25, ty - 74, 7, 76);
      ctx.fillRect(tx - 46, ty - 76, 92, 8);
      ctx.fillRect(tx - 38, ty - 60, 76, 5);
    }

    // 우측 원경 정자 실루엣
    if (span.hasRight && isInWingRange(w + 540, 90, span)) {
      const px = w + 540;
      const py = sub - depth * 0.13;
      ctx.fillStyle = 'rgba(116, 62, 78, 0.42)';
      ctx.fillRect(px - 28, py - 46, 56, 48);
      ctx.beginPath();
      ctx.moveTo(px - 44, py - 44);
      ctx.lineTo(px, py - 74);
      ctx.lineTo(px + 44, py - 44);
      ctx.closePath();
      ctx.fill();
    }
  } else if (theme === 'springButterfly') {
    const distantButterflies: ReadonlyArray<readonly [number, number, number, string, string]> = [
      [-320, 0.24, -0.22, 'rgba(255, 194, 224, 0.42)', 'rgba(255, 224, 150, 0.36)'],
      [-760, 0.3, 0.18, 'rgba(196, 228, 255, 0.4)', 'rgba(255, 210, 140, 0.34)'],
      [-1180, 0.22, -0.15, 'rgba(255, 226, 150, 0.38)', 'rgba(255, 180, 210, 0.32)'],
      [w + 340, 0.28, 0.22, 'rgba(218, 192, 255, 0.42)', 'rgba(255, 232, 160, 0.36)'],
      [w + 780, 0.2, -0.24, 'rgba(255, 194, 220, 0.38)', 'rgba(190, 240, 255, 0.34)'],
      [w + 1220, 0.26, 0.14, 'rgba(255, 226, 144, 0.4)', 'rgba(220, 186, 255, 0.34)'],
    ];
    for (const [bx, yFrac, tilt, c1, c2] of distantButterflies) {
      if (!isInWingRange(bx, 60, span)) continue;
      drawButterflySilhouette(ctx, bx, surf + depth * yFrac, 18, tilt, c1, c2);
    }

    // 우측 멀리 흰 화단 정자 실루엣
    if (span.hasRight && isInWingRange(w + 560, 90, span)) {
      const gx = w + 560;
      const gy = sub - depth * 0.14;
      ctx.fillStyle = 'rgba(226, 246, 234, 0.28)';
      ctx.fillRect(gx - 28, gy - 50, 5, 52);
      ctx.fillRect(gx + 23, gy - 50, 5, 52);
      ctx.beginPath();
      ctx.arc(gx, gy - 50, 34, Math.PI, 0);
      ctx.fill();
    }
  } else if (theme === 'summerBeach' || theme === 'summerResort') {
    const cloudCoords: ReadonlyArray<readonly [number, number, number]> = [
      [-280, 0.16, 26],
      [-245, 0.15, 32],
      [-860, 0.19, 24],
      [-825, 0.18, 30],
      [-1280, 0.15, 28],
      [w + 320, 0.17, 28],
      [w + 356, 0.16, 34],
      [w + 920, 0.14, 26],
      [w + 955, 0.13, 31],
      [w + 1320, 0.18, 25],
    ];
    ctx.fillStyle = 'rgba(246, 252, 255, 0.28)';
    for (const [cx, yFrac, r] of cloudCoords) {
      if (!isInWingRange(cx, r + 20, span)) continue;
      ctx.beginPath();
      ctx.arc(cx, surf + depth * yFrac, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 좌측 멀리 요트 / 등대 실루엣
    if (span.hasLeft && isInWingRange(-740, 80, span)) {
      const bx = -740;
      const by = sub - depth * 0.17;
      ctx.fillStyle = 'rgba(245, 250, 255, 0.34)';
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx, by - 46);
      ctx.lineTo(bx + 26, by - 8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(18, 66, 86, 0.45)';
      ctx.fillRect(bx - 16, by - 4, 42, 7);
    }

    // 우측 멀리 화산섬 / 등대 실루엣
    if (span.hasRight && isInWingRange(w + 780, 90, span)) {
      const lx = w + 780;
      const ly = sub - depth * 0.2;
      ctx.fillStyle = 'rgba(14, 72, 84, 0.45)';
      ctx.beginPath();
      ctx.moveTo(lx - 10, ly);
      ctx.lineTo(lx - 6, ly - 52);
      ctx.lineTo(lx + 6, ly - 52);
      ctx.lineTo(lx + 10, ly);
      ctx.closePath();
      ctx.fill();
      drawRadialGlow(ctx, lx, ly - 56, 26, 'rgba(255, 240, 178, 0.42)', 'rgba(255, 220, 120, 0)');
    }
  } else if (theme === 'autumnMaple') {
    const foliageHills: ReadonlyArray<readonly [number, number, number, string]> = [
      [-260, 0.26, 98, 'rgba(164, 58, 22, 0.36)'],
      [-720, 0.32, 114, 'rgba(204, 96, 28, 0.32)'],
      [-1180, 0.28, 108, 'rgba(138, 44, 18, 0.36)'],
      [w + 280, 0.28, 104, 'rgba(186, 74, 24, 0.34)'],
      [w + 760, 0.33, 116, 'rgba(142, 46, 18, 0.36)'],
      [w + 1240, 0.27, 102, 'rgba(208, 104, 32, 0.3)'],
    ];
    for (const [fx, yFrac, r, col] of foliageHills) {
      if (!isInWingRange(fx, r + 40, span)) continue;
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(fx, sub - depth * yFrac, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (theme === 'autumnHalloween') {
    // 좌측 멀리 고딕 저택 실루엣 + 빛나는 다락 창문
    if (span.hasLeft && isInWingRange(-760, 120, span)) {
      const mx = -760;
      const my = sub - depth * 0.16;
      ctx.fillStyle = '#18102a';
      ctx.fillRect(mx - 48, my - 66, 96, 68);
      ctx.fillRect(mx - 18, my - 104, 36, 42);
      ctx.beginPath();
      ctx.moveTo(mx - 58, my - 64);
      ctx.lineTo(mx - 24, my - 92);
      ctx.lineTo(mx + 58, my - 64);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(mx - 24, my - 102);
      ctx.lineTo(mx, my - 134);
      ctx.lineTo(mx + 24, my - 102);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffcf58';
      ctx.fillRect(mx - 6, my - 88, 12, 16);
      ctx.fillRect(mx - 34, my - 46, 12, 16);
      ctx.fillRect(mx + 22, my - 46, 12, 16);
    }

    // 날아가는 박쥐 떼
    ctx.fillStyle = '#181026';
    for (const [bx, yFrac, bs] of [
      [-340, 0.22, 9],
      [-410, 0.18, 7],
      [-1080, 0.25, 10],
      [w + 380, 0.2, 8],
      [w + 460, 0.16, 10],
      [w + 1020, 0.23, 9],
    ] as const) {
      if (!isInWingRange(bx, 40, span)) continue;
      const by = surf + depth * yFrac;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.quadraticCurveTo(bx - bs, by - bs * 0.7, bx - bs * 1.4, by + 2);
      ctx.quadraticCurveTo(bx - bs * 0.5, by + 2, bx, by + bs * 0.35);
      ctx.quadraticCurveTo(bx + bs * 0.5, by + 2, bx + bs * 1.4, by + 2);
      ctx.quadraticCurveTo(bx + bs, by - bs * 0.7, bx, by);
      ctx.fill();
    }
  } else {
    // winterTree & winterVillage: 좌우 확장 원경 전나무 능선 & 오로라 커튼
    const auroraSpots = [-460, -1040, w + 480, w + 1080];
    for (const ax of auroraSpots) {
      if (!isInWingRange(ax, 240, span)) continue;
      drawRadialGlow(
        ctx,
        ax,
        surf + depth * 0.22,
        180,
        theme === 'winterTree' ? 'rgba(94, 216, 198, 0.12)' : 'rgba(130, 212, 248, 0.12)',
        'rgba(8, 24, 48, 0)'
      );
    }

    for (const [tx, scale] of [
      [-140, 0.9],
      [-360, 1.05],
      [-620, 0.85],
      [-900, 1.1],
      [-1180, 0.92],
      [-1420, 1.0],
      [w + 150, 0.95],
      [w + 390, 1.08],
      [w + 660, 0.88],
      [w + 940, 1.04],
      [w + 1210, 0.9],
      [w + 1440, 1.02],
    ] as const) {
      if (!isInWingRange(tx, 90, span)) continue;
      drawSnowyPine(
        ctx,
        tx,
        sub - depth * 0.08,
        74 * scale,
        depth * 0.25 * scale,
        3,
        '#143430',
        '#1d4b44',
        '#c8e4f6'
      );
    }
  }
}

/* ============================================================================
 * 2. 계절 테마 중경 파노라마 레이어 (Mid)
 * ========================================================================== */

export function drawSeasonalPanoramaMid(
  ctx: CanvasRenderingContext2D,
  bounds: WorldBounds,
  theme: SeasonalAquascapeTheme
): void {
  const span = getWingSpan(bounds);
  if (!span.hasLeft && !span.hasRight) return;
  const { w, sub, depth } = span;

  if (theme === 'springBlossom') {
    const sakuraPalette = ['#ffbfd6', '#ff9ec4', '#ffe4ee', '#ff85b4'];
    if (span.hasLeft) {
      // 좌측 나무 벤치 (-470)
      if (isInWingRange(-470, 90, span)) {
        const bx = -470;
        const by = getSubstrateY(bx, bounds) + 4;
        ctx.fillStyle = '#5c3824';
        ctx.fillRect(bx - 36, by - 18, 6, 18);
        ctx.fillRect(bx + 30, by - 18, 6, 18);
        ctx.fillStyle = '#845436';
        ctx.fillRect(bx - 42, by - 24, 84, 7);
        ctx.fillRect(bx - 40, by - 39, 80, 6);
        ctx.fillRect(bx - 40, by - 49, 80, 6);
      }

      // 좌측 늘어진 벚나무들 (-240, -920, -1380)
      for (const [tx, lean, hFrac, seed] of [
        [-240, -90, 0.62, 2111],
        [-920, 110, 0.68, 2112],
        [-1380, -80, 0.58, 2113],
      ] as const) {
        if (!isInWingRange(tx, 220, span)) continue;
        const ty = getSubstrateY(tx, bounds) + 6;
        drawGnarledTreeTrunk(ctx, tx, ty, tx + lean * 0.4, ty - depth * 0.34, tx + lean, sub - depth * hFrac, 28, '#4d322b');
        drawBlossomCloud(ctx, tx + lean, sub - depth * hFrac, 155, depth * 0.16, seed, sakuraPalette, 18);
      }
      if (isInWingRange(-680, 90, span)) {
        drawRoundedBoulder(ctx, -680, getSubstrateY(-680, bounds) + 6, 54, 28, '#6c6862', '#3a3632', '#6ea44e');
      }
    }

    if (span.hasRight) {
      // 우측 석등 (1460) & 목교 (2020)
      if (isInWingRange(w + 180, 80, span)) {
        const lx = w + 180;
        const ly = getSubstrateY(lx, bounds) + 4;
        ctx.fillStyle = '#68625e';
        ctx.fillRect(lx - 10, ly - 38, 20, 38);
        ctx.fillStyle = '#ffd8e8';
        ctx.fillRect(lx - 6, ly - 32, 12, 12);
        ctx.fillStyle = '#524c48';
        ctx.beginPath();
        ctx.moveTo(lx - 18, ly - 36);
        ctx.lineTo(lx, ly - 52);
        ctx.lineTo(lx + 18, ly - 36);
        ctx.closePath();
        ctx.fill();
      }
      if (isInWingRange(w + 760, 150, span)) {
        const bx = w + 760;
        const by = getSubstrateY(bx, bounds) - depth * 0.04;
        ctx.strokeStyle = '#6e422a';
        ctx.lineWidth = 14;
        ctx.beginPath();
        ctx.moveTo(bx - 120, by + 22);
        ctx.quadraticCurveTo(bx, by - depth * 0.09, bx + 120, by + 22);
        ctx.stroke();
        ctx.strokeStyle = '#9e623e';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(bx - 115, by + 6);
        ctx.quadraticCurveTo(bx, by - depth * 0.14, bx + 115, by + 6);
        ctx.stroke();
      }

      for (const [tx, lean, hFrac, seed] of [
        [w + 420, 95, 0.65, 2114],
        [w + 1040, -105, 0.61, 2115],
        [w + 1410, 70, 0.56, 2116],
      ] as const) {
        if (!isInWingRange(tx, 220, span)) continue;
        const ty = getSubstrateY(tx, bounds) + 6;
        drawGnarledTreeTrunk(ctx, tx, ty, tx + lean * 0.38, ty - depth * 0.34, tx + lean, sub - depth * hFrac, 27, '#4d322b');
        drawBlossomCloud(ctx, tx + lean, sub - depth * hFrac, 150, depth * 0.15, seed, sakuraPalette, 18);
      }
    }
  } else if (theme === 'springButterfly') {
    const meadowColors = ['#469c46', '#72c852', '#ff8fb4', '#ffd858', '#c69cff'];
    if (span.hasLeft) {
      // 흰 울타리 + 덩굴 (-520..-240)
      if (isInWingRange(-380, 180, span)) {
        ctx.fillStyle = '#e8dec8';
        for (let fx = -520; fx <= -240; fx += 36) {
          const fy = getSubstrateY(fx, bounds) + 4;
          ctx.fillRect(fx - 4, fy - 48, 8, 50);
          ctx.beginPath();
          ctx.moveTo(fx - 4, fy - 48);
          ctx.lineTo(fx, fy - 56);
          ctx.lineTo(fx + 4, fy - 48);
          ctx.closePath();
          ctx.fill();
        }
        ctx.fillRect(-525, getSubstrateY(-380, bounds) - 34, 290, 6);
        ctx.fillRect(-525, getSubstrateY(-380, bounds) - 16, 290, 6);
      }

      for (const [bx, seed] of [
        [-200, 2211],
        [-720, 2212],
        [-1060, 2213],
        [-1390, 2214],
      ] as const) {
        if (!isInWingRange(bx, 150, span)) continue;
        drawBlossomCloud(ctx, bx, getSubstrateY(bx, bounds) - depth * 0.12, 118, depth * 0.14, seed, meadowColors, 16);
      }
    }

    if (span.hasRight) {
      // 우측 정원 아치형 화분 기둥 (w + 260)
      if (isInWingRange(w + 260, 90, span)) {
        const px = w + 260;
        const py = getSubstrateY(px, bounds) + 4;
        ctx.fillStyle = '#e4dac4';
        ctx.fillRect(px - 22, py - 24, 44, 24);
        ctx.beginPath();
        ctx.ellipse(px, py - 28, 34, 10, 0, 0, Math.PI * 2);
        ctx.fill();
        drawBlossomCloud(ctx, px, py - 38, 44, 22, 2215, meadowColors, 12);
      }

      for (const [bx, seed] of [
        [w + 540, 2216],
        [w + 900, 2217],
        [w + 1280, 2218],
      ] as const) {
        if (!isInWingRange(bx, 150, span)) continue;
        drawBlossomCloud(ctx, bx, getSubstrateY(bx, bounds) - depth * 0.13, 126, depth * 0.15, seed, meadowColors, 16);
      }
      if (isInWingRange(w + 720, 90, span)) {
        drawRoundedBoulder(ctx, w + 720, getSubstrateY(w + 720, bounds) + 6, 48, 24, '#7d7a6e', '#46433b', '#76c44e');
      }
    }
  } else if (theme === 'summerBeach') {
    const palmScale = clamp(depth / 380, 0.85, 1.3);
    if (span.hasLeft) {
      // 좌측 모래성 (-200) + 목조 안전감시초소 (-460) + 야자수 2그루
      if (isInWingRange(-200, 70, span)) {
        const cx = -200;
        const cy = getSubstrateY(cx, bounds) + 4;
        ctx.fillStyle = '#dec28a';
        ctx.fillRect(cx - 26, cy - 30, 52, 30);
        ctx.fillRect(cx - 12, cy - 48, 24, 22);
        ctx.fillStyle = '#ff5448';
        ctx.fillRect(cx - 1, cy - 66, 2, 18);
        ctx.beginPath();
        ctx.moveTo(cx + 1, cy - 66);
        ctx.lineTo(cx + 15, cy - 60);
        ctx.lineTo(cx + 1, cy - 54);
        ctx.closePath();
        ctx.fill();
      }
      if (isInWingRange(-460, 90, span)) {
        const lx = -460;
        const ly = getSubstrateY(lx, bounds) + 6;
        ctx.strokeStyle = '#9c7854';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(lx - 26, ly);
        ctx.lineTo(lx - 18, ly - 54);
        ctx.moveTo(lx + 26, ly);
        ctx.lineTo(lx + 18, ly - 54);
        ctx.stroke();
        ctx.fillStyle = '#f8f4ea';
        ctx.fillRect(lx - 24, ly - 92, 48, 38);
        ctx.fillStyle = '#3878a8';
        ctx.fillRect(lx - 14, ly - 82, 28, 16);
        ctx.fillStyle = '#e84c3c';
        ctx.beginPath();
        ctx.moveTo(lx - 32, ly - 90);
        ctx.lineTo(lx, ly - 110);
        ctx.lineTo(lx + 32, ly - 90);
        ctx.closePath();
        ctx.fill();
      }
      if (isInWingRange(-760, 140, span)) {
        drawCurvedPalm(ctx, -760, getSubstrateY(-760, bounds) + 4, -840, sub - depth * 0.62, 26, palmScale);
      }
      if (isInWingRange(-1220, 140, span)) {
        drawCurvedPalm(ctx, -1220, getSubstrateY(-1220, bounds) + 4, -1120, sub - depth * 0.56, -24, palmScale * 0.94);
      }
    }

    if (span.hasRight) {
      // 우측 선베드 & 파라솔 + 해먹 야자수
      if (isInWingRange(w + 260, 100, span)) {
        const bx = w + 260;
        const by = getSubstrateY(bx, bounds) + 4;
        ctx.fillStyle = '#e6c896';
        ctx.fillRect(bx - 34, by - 14, 68, 8);
        ctx.fillRect(bx - 28, by - 6, 6, 8);
        ctx.fillRect(bx + 22, by - 6, 6, 8);
        ctx.fillStyle = '#38bce0';
        ctx.fillRect(bx - 30, by - 18, 60, 5);
      }
      if (isInWingRange(w + 680, 200, span)) {
        const p1 = w + 540;
        const p2 = w + 820;
        const y1 = getSubstrateY(p1, bounds) + 4;
        const y2 = getSubstrateY(p2, bounds) + 4;
        drawCurvedPalm(ctx, p1, y1, p1 - 36, sub - depth * 0.58, -18, palmScale * 0.95);
        drawCurvedPalm(ctx, p2, y2, p2 + 38, sub - depth * 0.6, 18, palmScale);
        // 야자수 사이 해먹
        ctx.strokeStyle = '#ff9648';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(p1 - 12, y1 - depth * 0.2);
        ctx.quadraticCurveTo((p1 + p2) * 0.5, Math.max(y1, y2) - depth * 0.09, p2 + 12, y2 - depth * 0.2);
        ctx.stroke();
      }
      if (isInWingRange(w + 1180, 140, span)) {
        drawRoundedBoulder(ctx, w + 1140, getSubstrateY(w + 1140, bounds) + 6, 58, 28, '#9e8c72', '#645440');
        drawCurvedPalm(ctx, w + 1280, getSubstrateY(w + 1280, bounds) + 4, w + 1200, sub - depth * 0.55, 22, palmScale * 0.92);
      }
    }
  } else if (theme === 'summerResort') {
    const palmScale = clamp(depth / 380, 0.85, 1.3);
    if (span.hasLeft) {
      // 좌측 수상 산책로 + 서브 카바나 (-420)
      if (isInWingRange(-360, 260, span)) {
        const dockY = sub - depth * 0.2;
        ctx.fillStyle = '#5c3c24';
        for (const px of [-540, -400, -260]) {
          ctx.fillRect(px - 4.5, dockY, 9, sub - dockY + 10);
        }
        ctx.fillStyle = '#8e623c';
        ctx.fillRect(-580, dockY - 7, 360, 9);

        const cx = -400;
        ctx.fillStyle = '#c49664';
        ctx.fillRect(cx - 54, dockY - depth * 0.19, 108, depth * 0.19 - 7);
        drawRadialGlow(ctx, cx, dockY - depth * 0.1, 28, 'rgba(255, 224, 132, 0.62)', 'rgba(255, 190, 72, 0)');
        ctx.fillStyle = '#ffdf88';
        ctx.fillRect(cx - 10, dockY - depth * 0.14, 20, 15);
        ctx.fillStyle = '#b48036';
        ctx.beginPath();
        ctx.moveTo(cx - 72, dockY - depth * 0.18);
        ctx.lineTo(cx, dockY - depth * 0.33);
        ctx.lineTo(cx + 72, dockY - depth * 0.18);
        ctx.closePath();
        ctx.fill();
      }
      for (const [px, tx, bend] of [
        [-840, -900, 18],
        [-1260, -1180, -22],
      ] as const) {
        if (!isInWingRange(px, 140, span)) continue;
        drawCurvedPalm(ctx, px, getSubstrateY(px, bounds) + 4, tx, sub - depth * 0.58, bend, palmScale);
      }
    }

    if (span.hasRight) {
      // 우측 횃불 포스트 & 라군 바위 테라스 + 야자수
      for (const tx of [w + 240, w + 560, w + 960]) {
        if (!isInWingRange(tx, 60, span)) continue;
        const ty = getSubstrateY(tx, bounds) + 4;
        ctx.fillStyle = '#5c3c24';
        ctx.fillRect(tx - 3.5, ty - 76, 7, 78);
        drawRadialGlow(ctx, tx, ty - 82, 32, 'rgba(255, 212, 106, 0.7)', 'rgba(255, 152, 42, 0)');
        ctx.fillStyle = '#ff9832';
        ctx.beginPath();
        ctx.arc(tx, ty - 80, 6, 0, Math.PI * 2);
        ctx.fill();
      }
      if (isInWingRange(w + 760, 140, span)) {
        drawRoundedBoulder(ctx, w + 760, getSubstrateY(w + 760, bounds) + 6, 66, 30, '#4e6066', '#2a363c');
        drawCurvedPalm(ctx, w + 780, getSubstrateY(w + 780, bounds) + 4, w + 850, sub - depth * 0.62, -20, palmScale);
      }
      if (isInWingRange(w + 1240, 140, span)) {
        drawCurvedPalm(ctx, w + 1240, getSubstrateY(w + 1240, bounds) + 4, w + 1160, sub - depth * 0.54, 24, palmScale * 0.94);
      }
    }
  } else if (theme === 'autumnMaple') {
    const mapleLeafCols = ['#c82e1e', '#e85824', '#f29828', '#f6c238'];
    if (span.hasLeft) {
      if (isInWingRange(-240, 80, span)) {
        drawRoundedBoulder(ctx, -240, getSubstrateY(-240, bounds) + 6, 54, 26, '#6e5c4a', '#3d3024', '#b8682c');
      }
      if (isInWingRange(-680, 70, span)) {
        const sx = -680;
        const sy = getSubstrateY(sx, bounds) + 4;
        drawRoundedBoulder(ctx, sx, sy, 28, 12, '#766658', '#463a30');
        drawRoundedBoulder(ctx, sx - 2, sy - 12, 20, 9, '#887668', '#524438');
        drawRoundedBoulder(ctx, sx + 1, sy - 21, 13, 6, '#968474', '#605246');
      }
      for (const [tx, lean, hFrac, seed] of [
        [-450, 74, 0.6, 5111],
        [-980, -82, 0.64, 5112],
        [-1360, 68, 0.56, 5113],
      ] as const) {
        if (!isInWingRange(tx, 200, span)) continue;
        const ty = getSubstrateY(tx, bounds) + 4;
        drawGnarledTreeTrunk(ctx, tx, ty, tx + lean * 0.4, ty - depth * 0.3, tx + lean, sub - depth * hFrac, 28, '#4a2e1e');
        drawBlossomCloud(ctx, tx + lean, sub - depth * hFrac, 132, depth * 0.16, seed, mapleLeafCols, 18);
      }
    }

    if (span.hasRight) {
      // 우측 석등 (w + 220) + 나무 다리/데크 (w + 860) + 단풍나무들
      if (isInWingRange(w + 220, 70, span)) {
        const lx = w + 220;
        const ly = getSubstrateY(lx, bounds) + 4;
        ctx.fillStyle = '#5e5650';
        ctx.fillRect(lx - 9, ly - 38, 18, 38);
        drawRadialGlow(ctx, lx, ly - 28, 22, 'rgba(255, 204, 118, 0.52)', 'rgba(255, 160, 48, 0)');
        ctx.fillStyle = '#ffd082';
        ctx.fillRect(lx - 5, ly - 32, 10, 12);
        ctx.fillStyle = '#4a443e';
        ctx.beginPath();
        ctx.moveTo(lx - 17, ly - 36);
        ctx.lineTo(lx, ly - 52);
        ctx.lineTo(lx + 17, ly - 36);
        ctx.closePath();
        ctx.fill();
      }
      for (const [tx, lean, hFrac, seed] of [
        [w + 500, -76, 0.62, 5114],
        [w + 920, 88, 0.64, 5115],
        [w + 1320, -64, 0.57, 5116],
      ] as const) {
        if (!isInWingRange(tx, 200, span)) continue;
        const ty = getSubstrateY(tx, bounds) + 4;
        drawGnarledTreeTrunk(ctx, tx, ty, tx + lean * 0.4, ty - depth * 0.3, tx + lean, sub - depth * hFrac, 28, '#4a2e1e');
        drawBlossomCloud(ctx, tx + lean, sub - depth * hFrac, 136, depth * 0.16, seed, mapleLeafCols, 18);
      }
    }
  } else if (theme === 'autumnHalloween') {
    if (span.hasLeft) {
      for (const tx of [-280, -940, -1380]) {
        if (!isInWingRange(tx, 160, span)) continue;
        const ty = getSubstrateY(tx, bounds) + 4;
        drawGnarledTreeTrunk(ctx, tx, ty, tx - 32, ty - depth * 0.3, tx + 24, sub - depth * 0.58, 22, '#281d38');
        drawGnarledTreeTrunk(ctx, tx - 4, ty - depth * 0.34, tx - 48, ty - depth * 0.45, tx - 86, sub - depth * 0.5, 9, '#281d38');
        drawGnarledTreeTrunk(ctx, tx + 10, ty - depth * 0.44, tx + 52, ty - depth * 0.52, tx + 92, sub - depth * 0.56, 8, '#281d38');
      }
      if (isInWingRange(-580, 90, span)) {
        drawGravestone(ctx, -560, getSubstrateY(-560, bounds) + 4, 34, 54, -0.08);
        drawGravestone(ctx, -630, getSubstrateY(-630, bounds) + 4, 28, 44, 0.12);
      }
      if (isInWingRange(-1160, 70, span)) {
        const sx = -1160;
        const sy = getSubstrateY(sx, bounds) + 4;
        ctx.fillStyle = '#3c2b22';
        ctx.fillRect(sx - 3, sy - 76, 6, 78);
        ctx.fillRect(sx - 28, sy - 58, 56, 5);
        ctx.fillStyle = '#d46c22';
        ctx.beginPath();
        ctx.arc(sx, sy - 76, 11, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (span.hasRight) {
      // 우측 연철 묘지 울타리 (w + 180 .. w + 480)
      if (isInWingRange(w + 330, 170, span)) {
        ctx.fillStyle = '#1b1428';
        for (let fx = w + 180; fx <= w + 480; fx += 24) {
          const fy = getSubstrateY(fx, bounds) + 4;
          ctx.fillRect(fx - 2.5, fy - 46, 5, 48);
          ctx.beginPath();
          ctx.moveTo(fx - 4, fy - 46);
          ctx.lineTo(fx, fy - 54);
          ctx.lineTo(fx + 4, fy - 46);
          ctx.closePath();
          ctx.fill();
        }
        ctx.fillRect(w + 174, getSubstrateY(w + 330, bounds) - 34, 312, 4);
        ctx.fillRect(w + 174, getSubstrateY(w + 330, bounds) - 16, 312, 4);
      }
      for (const tx of [w + 680, w + 1240]) {
        if (!isInWingRange(tx, 160, span)) continue;
        const ty = getSubstrateY(tx, bounds) + 4;
        drawGnarledTreeTrunk(ctx, tx, ty, tx + 28, ty - depth * 0.3, tx - 26, sub - depth * 0.58, 22, '#281d38');
        drawGnarledTreeTrunk(ctx, tx + 4, ty - depth * 0.35, tx + 52, ty - depth * 0.45, tx + 88, sub - depth * 0.52, 9, '#281d38');
      }
      if (isInWingRange(w + 960, 80, span)) {
        drawRoundedBoulder(ctx, w + 960, getSubstrateY(w + 960, bounds) + 6, 56, 30, '#3e2d56', '#1e142c');
        drawGravestone(ctx, w + 930, getSubstrateY(w + 930, bounds) + 4, 30, 48, 0.09);
      }
    }
  } else if (theme === 'winterTree') {
    if (span.hasLeft) {
      for (const [tx, tw, th] of [
        [-260, 150, 0.46],
        [-720, 178, 0.54],
        [-1180, 162, 0.48],
      ] as const) {
        if (!isInWingRange(tx, 120, span)) continue;
        const ty = getSubstrateY(tx, bounds) + 4;
        drawSnowyPine(ctx, tx, ty, tw, depth * th, 5, '#0c3c2e', '#1a6c50', '#eef6ff');
        for (const [ox, oy, c] of [
          [tx - tw * 0.16, ty - depth * th * 0.35, '#ff4858'],
          [tx + tw * 0.14, ty - depth * th * 0.44, '#ffd84c'],
          [tx - tw * 0.08, ty - depth * th * 0.64, '#62e0ff'],
        ] as const) {
          ctx.fillStyle = c;
          ctx.beginPath();
          ctx.arc(ox, oy, 4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // 좌측 나무 썰매 (-480)
      if (isInWingRange(-480, 70, span)) {
        const sx = -480;
        const sy = getSubstrateY(sx, bounds) + 4;
        ctx.strokeStyle = '#d4af37';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(sx - 34, sy);
        ctx.lineTo(sx + 28, sy);
        ctx.quadraticCurveTo(sx + 40, sy - 2, sx + 38, sy - 14);
        ctx.stroke();
        ctx.fillStyle = '#9c2c2c';
        ctx.fillRect(sx - 30, sy - 14, 54, 9);
      }
    }

    if (span.hasRight) {
      // 우측 눈사람 (w + 260) + 트윈 크리스마스 트리 + 가로등
      if (isInWingRange(w + 260, 70, span)) {
        const sx = w + 260;
        const sy = getSubstrateY(sx, bounds) + 4;
        ctx.fillStyle = '#eff6ff';
        ctx.beginPath();
        ctx.arc(sx, sy - 18, 18, 0, Math.PI * 2);
        ctx.arc(sx, sy - 44, 13, 0, Math.PI * 2);
        ctx.arc(sx, sy - 64, 9.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#e03c48';
        ctx.fillRect(sx - 10, sy - 54, 20, 4.5);
        ctx.fillStyle = '#f88c28';
        ctx.beginPath();
        ctx.moveTo(sx + 2, sy - 64);
        ctx.lineTo(sx + 13, sy - 62);
        ctx.lineTo(sx + 2, sy - 60);
        ctx.closePath();
        ctx.fill();
      }
      for (const [tx, tw, th] of [
        [w + 600, 174, 0.52],
        [w + 1080, 158, 0.46],
        [w + 1380, 148, 0.42],
      ] as const) {
        if (!isInWingRange(tx, 120, span)) continue;
        const ty = getSubstrateY(tx, bounds) + 4;
        drawSnowyPine(ctx, tx, ty, tw, depth * th, 5, '#0c3c2e', '#1a6c50', '#eef6ff');
      }
    }
  } else {
    // winterVillage
    if (span.hasLeft) {
      if (isInWingRange(-340, 160, span)) {
        drawVillageChalet(ctx, -340, getSubstrateY(-340, bounds) + 6, 204, depth * 0.35, '#c4966c', '#6e2824');
      }
      if (isInWingRange(-660, 100, span)) {
        drawSnowyPine(ctx, -660, getSubstrateY(-660, bounds) + 6, 150, depth * 0.44, 4, '#144c38', '#227652', '#eff8ff');
      }
      if (isInWingRange(-1020, 160, span)) {
        drawVillageChalet(ctx, -1020, getSubstrateY(-1020, bounds) + 6, 192, depth * 0.33, '#886852', '#344c66');
      }
      if (isInWingRange(-1340, 100, span)) {
        drawSnowyPine(ctx, -1340, getSubstrateY(-1340, bounds) + 6, 146, depth * 0.42, 4, '#144c38', '#227652', '#eff8ff');
      }
    }

    if (span.hasRight) {
      for (const lx of [w + 220, w + 760]) {
        if (!isInWingRange(lx, 50, span)) continue;
        const ly = getSubstrateY(lx, bounds) + 4;
        const topY = ly - depth * 0.24;
        ctx.fillStyle = '#24303c';
        ctx.fillRect(lx - 2.5, topY, 5, ly - topY);
        ctx.fillRect(lx - 8, topY - 12, 16, 12);
        drawRadialGlow(ctx, lx, topY - 6, 28, 'rgba(255, 228, 134, 0.72)', 'rgba(255, 206, 92, 0)');
        ctx.fillStyle = '#ffea94';
        ctx.fillRect(lx - 5, topY - 10, 10, 8);
      }
      if (isInWingRange(w + 480, 160, span)) {
        drawVillageChalet(ctx, w + 480, getSubstrateY(w + 480, bounds) + 6, 198, depth * 0.34, '#6a7c92', '#3c4c68');
      }
      if (isInWingRange(w + 980, 100, span)) {
        drawSnowyPine(ctx, w + 980, getSubstrateY(w + 980, bounds) + 6, 158, depth * 0.46, 4, '#144c38', '#227652', '#eff8ff');
      }
      if (isInWingRange(w + 1300, 160, span)) {
        drawVillageChalet(ctx, w + 1300, getSubstrateY(w + 1300, bounds) + 6, 188, depth * 0.32, '#b66852', '#522c24');
      }
    }
  }
}

/* ============================================================================
 * 3. 계절 테마 전경 파노라마 레이어 (Fore)
 * ========================================================================== */

export function drawSeasonalPanoramaFore(
  ctx: CanvasRenderingContext2D,
  bounds: WorldBounds,
  theme: SeasonalAquascapeTheme
): void {
  const span = getWingSpan(bounds);
  if (!span.hasLeft && !span.hasRight) return;
  const { w } = span;

  if (theme === 'springBlossom' || theme === 'springButterfly') {
    const colors =
      theme === 'springBlossom'
        ? ['#ffb6d0', '#ffe4ee', '#ff88b2']
        : ['#ff8fb4', '#ffe258', '#c69cff', '#ffffff'];
    const rng = createSeededRng(theme === 'springBlossom' ? 7151 : 7251);
    for (let i = 0; i < 42; i++) {
      const fx = -1520 + rng() * 1490;
      const r = 4 + rng() * 4.5;
      const c = colors[i % colors.length];
      if (!span.hasLeft || !isInWingRange(fx, 20, span)) continue;
      drawFivePetalFlower(ctx, fx, getSubstrateY(fx, bounds) + rng() * 14, r, c, '#ffe668');
    }
    for (let i = 0; i < 42; i++) {
      const fx = w + 30 + rng() * 1490;
      const r = 4 + rng() * 4.5;
      const c = colors[i % colors.length];
      if (!span.hasRight || !isInWingRange(fx, 20, span)) continue;
      drawFivePetalFlower(ctx, fx, getSubstrateY(fx, bounds) + rng() * 14, r, c, '#ffe668');
    }
  } else if (theme === 'summerBeach' || theme === 'summerResort') {
    for (const [sx, col] of [
      [-310, '#f06844'],
      [-860, '#ff9848'],
      [w + 380, '#ff7854'],
      [w + 1040, '#f06844'],
    ] as const) {
      if (!isInWingRange(sx, 25, span)) continue;
      const sy = getSubstrateY(sx, bounds) + 5;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.scale(1, 0.55);
      ctx.fillStyle = col;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        const r = i % 2 === 0 ? 15 : 6;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // 비치볼 (우측 윙) & 소라 조개 (좌측 윙)
    if (span.hasRight && isInWingRange(w + 160, 24, span)) {
      const bx = w + 160;
      const by = getSubstrateY(bx, bounds) - 6;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(bx, by, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#28a8ff';
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.arc(bx, by, 13, -0.7 * Math.PI, -0.15 * Math.PI);
      ctx.closePath();
      ctx.fill();
    }
  } else if (theme === 'autumnMaple') {
    const leafColors = ['#c82e1e', '#e86824', '#f4a828', '#d84824'];
    const rng = createSeededRng(6151);
    for (let i = 0; i < 48; i++) {
      const lx = -1520 + rng() * 1490;
      const r = 4.5 + rng() * 4.5;
      const rot = rng() * Math.PI * 2;
      const c = leafColors[i % leafColors.length];
      if (!span.hasLeft || !isInWingRange(lx, 20, span)) continue;
      drawMapleLeafShape(ctx, lx, getSubstrateY(lx, bounds) + rng() * 14, r, rot, c);
    }
    for (let i = 0; i < 48; i++) {
      const lx = w + 30 + rng() * 1490;
      const r = 4.5 + rng() * 4.5;
      const rot = rng() * Math.PI * 2;
      const c = leafColors[i % leafColors.length];
      if (!span.hasRight || !isInWingRange(lx, 20, span)) continue;
      drawMapleLeafShape(ctx, lx, getSubstrateY(lx, bounds) + rng() * 14, r, rot, c);
    }
  } else if (theme === 'autumnHalloween') {
    for (const [px, r, v] of [
      [-180, 17, 0],
      [-510, 15, 1],
      [-1040, 19, 0],
      [w + 260, 18, 1],
      [w + 780, 15, 0],
      [w + 1180, 19, 1],
    ] as const) {
      if (!isInWingRange(px, 40, span)) continue;
      drawJackOLanternProp(ctx, px, getSubstrateY(px, bounds) + 7, r, v);
    }
  } else if (theme === 'winterTree' || theme === 'winterVillage') {
    for (const [gx, gw, gh, c1, c2] of [
      [-320, 24, 20, '#d83044', '#ffd858'],
      [-780, 22, 18, '#289868', '#ffffff'],
      [-1140, 26, 22, '#3474d8', '#ffd858'],
      [w + 340, 24, 20, '#2e8c68', '#ffffff'],
      [w + 680, 28, 24, '#d83644', '#ffd858'],
      [w + 1120, 20, 16, '#e89628', '#d83044'],
    ] as const) {
      if (!isInWingRange(gx, 40, span)) continue;
      drawGiftParcel(ctx, gx, getSubstrateY(gx, bounds) + 7, gw, gh, c1, c2);
    }
  }
}
