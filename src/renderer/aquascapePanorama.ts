import { getSubstrateY } from '../engine/layoutSystem';
import { clamp, createSeededRng } from '../engine/math';
import { isSeasonalAquascapeTheme } from '../services/seasonalSpecial';
import type { AquascapeTheme, SeasonPalette, WorldBounds } from '../types/aquarium';
import {
  drawSeasonalPanoramaBack,
  drawSeasonalPanoramaFore,
  drawSeasonalPanoramaMid,
} from './aquascapePanoramaSeasonal';

interface PanoramaSpan {
  w: number;
  surf: number;
  sub: number;
  depth: number;
  minX: number;
  maxX: number;
  hasLeft: boolean;
  hasRight: boolean;
}

interface RockShade {
  top: string;
  mid: string;
  bot: string;
  ridge: string;
  crack: string;
}

function getPanoramaSpan(bounds: WorldBounds): PanoramaSpan {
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

function inView(x: number, pad: number, span: PanoramaSpan): boolean {
  return x >= span.minX - pad && x <= span.maxX + pad;
}

function drawGlowDot(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  inner: string,
  outer: string
): void {
  const g = ctx.createRadialGradient(x, y, Math.max(1, r * 0.08), x, y, r);
  g.addColorStop(0, inner);
  g.addColorStop(1, outer);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function drawAngularRock(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  w: number,
  h: number,
  lean: number,
  shade: RockShade,
  mossColor?: string
): void {
  const topY = baseY - h;
  const g = ctx.createLinearGradient(x, topY, x + lean * 0.25, baseY + 6);
  g.addColorStop(0, shade.top);
  g.addColorStop(0.55, shade.mid);
  g.addColorStop(1, shade.bot);

  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x - w * 0.52, baseY + 6);
  ctx.lineTo(x - w * 0.38 + lean * 0.3, topY + h * 0.34);
  ctx.lineTo(x + lean * 0.85, topY);
  ctx.lineTo(x + w * 0.28 + lean * 0.65, topY + h * 0.24);
  ctx.lineTo(x + w * 0.52, baseY + 6);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = shade.ridge;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - w * 0.32 + lean * 0.3, topY + h * 0.34);
  ctx.lineTo(x + lean * 0.84, topY + 2);
  ctx.lineTo(x + w * 0.22 + lean * 0.62, topY + h * 0.26);
  ctx.stroke();

  ctx.strokeStyle = shade.crack;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(x + lean * 0.4, topY + h * 0.22);
  ctx.lineTo(x - w * 0.08 + lean * 0.15, topY + h * 0.62);
  ctx.lineTo(x + w * 0.12, baseY + 2);
  ctx.stroke();

  if (mossColor) {
    ctx.fillStyle = mossColor;
    ctx.beginPath();
    ctx.ellipse(x + lean * 0.72, topY + h * 0.16, w * 0.24, Math.max(5, h * 0.12), lean * 0.008, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawRoundedStone(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  rx: number,
  ry: number,
  topC: string,
  botC: string,
  mossC?: string
): void {
  const g = ctx.createLinearGradient(x, baseY - ry * 1.4, x, baseY + 6);
  g.addColorStop(0, topC);
  g.addColorStop(1, botC);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(x, baseY - ry * 0.35, rx, ry, 0, Math.PI * 0.92, Math.PI * 2.08);
  ctx.lineTo(x + rx * 0.94, baseY + 6);
  ctx.lineTo(x - rx * 0.94, baseY + 6);
  ctx.closePath();
  ctx.fill();

  if (mossC) {
    ctx.fillStyle = mossC;
    ctx.beginPath();
    ctx.ellipse(x - rx * 0.12, baseY - ry * 0.96, rx * 0.56, ry * 0.26, -0.06, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawDriftwoodArm(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  cx: number,
  cy: number,
  x1: number,
  y1: number,
  wBase: number,
  barkDark: string,
  barkLight: string
): void {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = barkDark;
  ctx.lineWidth = wBase;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo(cx, cy, x1, y1);
  ctx.stroke();

  ctx.strokeStyle = barkLight;
  ctx.lineWidth = Math.max(3, wBase * 0.34);
  ctx.beginPath();
  ctx.moveTo(x0, y0 - wBase * 0.14);
  ctx.quadraticCurveTo(cx, cy - wBase * 0.18, x1, y1 - 2);
  ctx.stroke();
  ctx.restore();
}

function drawFoliageMound(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  rx: number,
  ry: number,
  seed: number,
  darkC: string,
  midC: string,
  lightC: string,
  leafCount = 22
): void {
  const rng = createSeededRng(seed);
  const colors = [darkC, midC, lightC];
  for (let i = 0; i < leafCount; i++) {
    const px = cx + (rng() - 0.5) * rx * 1.75;
    const py = baseY - ry * (0.15 + rng() * 0.85);
    const pr = clamp(Math.min(rx, ry) * (0.24 + rng() * 0.24), 6, 26);
    ctx.fillStyle = colors[i % colors.length];
    ctx.beginPath();
    ctx.ellipse(px, py, pr * 1.12, pr * 0.82, (rng() - 0.5) * 0.7, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawRosetteCluster(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  blades: number,
  seed: number,
  darkC: string,
  lightC: string
): void {
  const rng = createSeededRng(seed);
  ctx.save();
  ctx.translate(x, y);
  for (let i = 0; i < blades; i++) {
    const a = -Math.PI * 0.88 + (i / Math.max(1, blades - 1)) * Math.PI * 0.76 + (rng() - 0.5) * 0.12;
    const len = r * (0.75 + rng() * 0.4);
    ctx.fillStyle = i % 2 === 0 ? darkC : lightC;
    ctx.beginPath();
    ctx.ellipse(Math.cos(a) * len * 0.48, Math.sin(a) * len * 0.48, len * 0.52, r * 0.2, a, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawCoralBranch(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  len: number,
  angle: number,
  thickness: number,
  depthLevel: number,
  stemC: string,
  tipC: string,
  glowTip: boolean,
  rng: () => number
): void {
  const ex = x + Math.cos(angle) * len;
  const ey = y + Math.sin(angle) * len;
  ctx.strokeStyle = depthLevel <= 1 ? tipC : stemC;
  ctx.lineWidth = thickness;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(ex, ey);
  ctx.stroke();

  if (depthLevel <= 1) {
    if (glowTip) {
      drawGlowDot(ctx, ex, ey, thickness * 3.1, tipC, 'rgba(0,0,0,0)');
    }
    ctx.fillStyle = tipC;
    ctx.beginPath();
    ctx.arc(ex, ey, Math.max(2.2, thickness * 0.72), 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  const spread = 0.36 + rng() * 0.18;
  drawCoralBranch(ctx, ex, ey, len * 0.72, angle - spread, thickness * 0.72, depthLevel - 1, stemC, tipC, glowTip, rng);
  drawCoralBranch(ctx, ex, ey, len * 0.72, angle + spread, thickness * 0.72, depthLevel - 1, stemC, tipC, glowTip, rng);
}

function drawReedTuft(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  height: number,
  blades: number,
  bend: number,
  seed: number,
  darkC: string,
  lightC: string
): void {
  const rng = createSeededRng(seed);
  ctx.lineCap = 'round';
  for (let i = 0; i < blades; i++) {
    const sx = x + (i - (blades - 1) * 0.5) * 6.5;
    const h = height * (0.72 + rng() * 0.42);
    const tipX = sx + bend + (rng() - 0.5) * 28;
    const tipY = baseY - h;
    ctx.strokeStyle = i % 2 === 0 ? darkC : lightC;
    ctx.lineWidth = 2.4 + rng() * 1.4;
    ctx.beginPath();
    ctx.moveTo(sx, baseY + 4);
    ctx.quadraticCurveTo(sx + bend * 0.3, baseY - h * 0.55, tipX, tipY);
    ctx.stroke();
  }
}

function drawForestColumn(
  ctx: CanvasRenderingContext2D,
  x: number,
  surf: number,
  sub: number,
  width: number,
  color: string,
  tilt: number
): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x - width * 0.45, surf - 10);
  ctx.lineTo(x + width * 0.45, surf - 10);
  ctx.lineTo(x + width * 0.62 + tilt, sub + 12);
  ctx.lineTo(x - width * 0.62 + tilt, sub + 12);
  ctx.closePath();
  ctx.fill();
}

const STONE_RYUOH: RockShade = {
  top: '#6e7678',
  mid: '#464d4e',
  bot: '#1f2526',
  ridge: 'rgba(202, 214, 212, 0.24)',
  crack: 'rgba(10, 14, 15, 0.68)',
};

const STONE_SEIRYU: RockShade = {
  top: '#5e7074',
  mid: '#3b484a',
  bot: '#172022',
  ridge: 'rgba(196, 218, 216, 0.24)',
  crack: 'rgba(6, 10, 12, 0.72)',
};

const STONE_MOON: RockShade = {
  top: '#4e5466',
  mid: '#2d3242',
  bot: '#141824',
  ridge: 'rgba(176, 206, 240, 0.24)',
  crack: 'rgba(6, 8, 16, 0.78)',
};

const STONE_NEON: RockShade = {
  top: '#3858aa',
  mid: '#203678',
  bot: '#0e1a4a',
  ridge: 'rgba(138, 192, 255, 0.28)',
  crack: 'rgba(4, 10, 34, 0.82)',
};

const STONE_REEF: RockShade = {
  top: '#4c5e74',
  mid: '#2c3a4e',
  bot: '#131d2c',
  ridge: 'rgba(148, 196, 224, 0.22)',
  crack: 'rgba(6, 10, 18, 0.72)',
};

const STONE_ABYSS: RockShade = {
  top: '#244e8a',
  mid: '#132e58',
  bot: '#07142e',
  ridge: 'rgba(104, 194, 255, 0.24)',
  crack: 'rgba(2, 8, 22, 0.82)',
};

const STONE_LAVA: RockShade = {
  top: '#323a3a',
  mid: '#1b2020',
  bot: '#0b0e0e',
  ridge: 'rgba(116, 132, 128, 0.18)',
  crack: 'rgba(4, 6, 6, 0.78)',
};

/* ============================================================================
 * 1. 일반 테마 원경 파노라마 레이어 (Back)
 * ========================================================================== */

export function drawPanoramaScapeBack(
  ctx: CanvasRenderingContext2D,
  bounds: WorldBounds,
  theme: AquascapeTheme,
  palette: SeasonPalette
): void {
  if (theme === 'classic') return;
  if (isSeasonalAquascapeTheme(theme)) {
    drawSeasonalPanoramaBack(ctx, bounds, theme);
    return;
  }

  const span = getPanoramaSpan(bounds);
  if (!span.hasLeft && !span.hasRight) return;
  const { w, surf, sub, depth } = span;

  if (theme === 'coral' || theme === 'neonCoral' || theme === 'deepReef') {
    const ridgeCol =
      theme === 'deepReef'
        ? 'rgba(10, 32, 74, 0.56)'
        : theme === 'neonCoral'
          ? 'rgba(22, 18, 56, 0.52)'
          : 'rgba(18, 66, 94, 0.42)';
    for (const [rx, rw, rh] of [
      [-320, 260, 0.34],
      [-760, 310, 0.42],
      [-1220, 280, 0.3],
      [w + 300, 280, 0.38],
      [w + 780, 300, 0.32],
      [w + 1240, 260, 0.44],
    ] as const) {
      if (!inView(rx, rw, span)) continue;
      ctx.fillStyle = ridgeCol;
      ctx.beginPath();
      ctx.moveTo(rx - rw, sub + 10);
      ctx.quadraticCurveTo(rx - rw * 0.45, sub - depth * rh, rx, sub - depth * (rh * 0.88));
      ctx.quadraticCurveTo(rx + rw * 0.45, sub - depth * (rh * 1.06), rx + rw, sub + 10);
      ctx.closePath();
      ctx.fill();
    }

    if (theme === 'neonCoral' || theme === 'deepReef') {
      const glowC = theme === 'deepReef' ? 'rgba(92, 224, 240, 0.16)' : 'rgba(255, 86, 210, 0.14)';
      for (const gx of [-420, -1040, w + 460, w + 1060]) {
        if (!inView(gx, 160, span)) continue;
        drawGlowDot(ctx, gx, surf + depth * 0.34, 130, glowC, 'rgba(0,0,0,0)');
      }
    }
  } else if (theme === 'wood' || theme === 'forest' || theme === 'paludarium') {
    const colColor =
      theme === 'paludarium'
        ? 'rgba(16, 40, 26, 0.42)'
        : theme === 'forest'
          ? 'rgba(22, 46, 28, 0.38)'
          : 'rgba(38, 34, 24, 0.34)';
    for (const [tx, tw, tilt] of [
      [-260, 56, 16],
      [-640, 74, -22],
      [-1040, 62, 18],
      [-1400, 68, -14],
      [w + 280, 64, -18],
      [w + 680, 76, 20],
      [w + 1080, 58, -16],
      [w + 1420, 70, 14],
    ] as const) {
      if (!inView(tx, 90, span)) continue;
      drawForestColumn(ctx, tx, surf, sub, tw, colColor, tilt);
    }

    if (theme === 'paludarium' || theme === 'forest') {
      for (const mx of [-460, -1160, w + 480, w + 1160]) {
        if (!inView(mx, 180, span)) continue;
        drawGlowDot(ctx, mx, surf + depth * 0.24, 150, 'rgba(218, 244, 206, 0.12)', 'rgba(0,0,0,0)');
      }
    }
  } else if (theme === 'rock' || theme === 'moonStone' || theme === 'neonRock' || theme === 'iwagumi') {
    const silColor =
      theme === 'neonRock'
        ? 'rgba(18, 34, 88, 0.56)'
        : theme === 'moonStone'
          ? 'rgba(22, 28, 46, 0.5)'
          : theme === 'iwagumi'
            ? 'rgba(42, 68, 72, 0.34)'
            : 'rgba(38, 48, 52, 0.42)';
    for (const [px, pw, ph] of [
      [-280, 240, 0.36],
      [-740, 320, 0.48],
      [-1220, 270, 0.32],
      [w + 300, 270, 0.44],
      [w + 760, 250, 0.3],
      [w + 1200, 320, 0.5],
    ] as const) {
      if (!inView(px, pw, span)) continue;
      ctx.fillStyle = silColor;
      ctx.beginPath();
      ctx.moveTo(px - pw * 0.55, sub + 10);
      ctx.lineTo(px - pw * 0.16, sub - depth * (ph * 0.72));
      ctx.lineTo(px + pw * 0.04, sub - depth * ph);
      ctx.lineTo(px + pw * 0.55, sub + 10);
      ctx.closePath();
      ctx.fill();
    }
  } else if (theme === 'planted' || theme === 'dutch') {
    const hedgeBack = theme === 'dutch' ? 'rgba(24, 68, 42, 0.42)' : 'rgba(22, 62, 40, 0.38)';
    for (const [hx, r, hFrac] of [
      [-240, 140, 0.3],
      [-580, 175, 0.38],
      [-980, 155, 0.32],
      [-1360, 165, 0.36],
      [w + 260, 160, 0.34],
      [w + 620, 180, 0.4],
      [w + 1020, 145, 0.3],
      [w + 1380, 170, 0.37],
    ] as const) {
      if (!inView(hx, r + 30, span)) continue;
      ctx.fillStyle = hedgeBack;
      ctx.beginPath();
      ctx.arc(hx, sub - depth * hFrac * 0.45, r, Math.PI, 0);
      ctx.lineTo(hx + r, sub + 10);
      ctx.lineTo(hx - r, sub + 10);
      ctx.closePath();
      ctx.fill();
    }
    void palette;
  } else if (theme === 'meadow') {
    // 멀리 작은 들판 나무 실루엣 (백그라운드 언덕 능선 위)
    for (const [tx, scale] of [
      [-540, 1.0],
      [-1180, 0.88],
      [w + 520, 0.96],
      [w + 1160, 1.08],
    ] as const) {
      if (!inView(tx, 90, span)) continue;
      const ty = sub - depth * 0.24;
      ctx.fillStyle = 'rgba(34, 72, 34, 0.34)';
      ctx.fillRect(tx - 5 * scale, ty - 28 * scale, 10 * scale, 30 * scale);
      ctx.beginPath();
      ctx.arc(tx, ty - 38 * scale, 26 * scale, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (theme === 'reedStream') {
    for (const rx of [-220, -480, -760, -1060, -1340, w + 220, w + 500, w + 800, w + 1100, w + 1380]) {
      if (!inView(rx, 80, span)) continue;
      drawReedTuft(ctx, rx, sub - depth * 0.08, depth * 0.44, 7, rx < 0 ? 18 : -16, Math.abs(rx) + 901, 'rgba(34, 74, 38, 0.35)', 'rgba(58, 108, 48, 0.32)');
    }
  }
}

/* ============================================================================
 * 2. 일반 테마 중경 파노라마 레이어 (Mid)
 * ========================================================================== */

export function drawPanoramaScapeMid(
  ctx: CanvasRenderingContext2D,
  bounds: WorldBounds,
  theme: AquascapeTheme,
  palette: SeasonPalette
): void {
  if (theme === 'classic') return;
  if (isSeasonalAquascapeTheme(theme)) {
    drawSeasonalPanoramaMid(ctx, bounds, theme);
    return;
  }

  const span = getPanoramaSpan(bounds);
  if (!span.hasLeft && !span.hasRight) return;
  const { w, depth } = span;

  if (theme === 'coral') {
    const rng = createSeededRng(8141);
    if (span.hasLeft) {
      if (inView(-260, 140, span)) {
        const y = getSubstrateY(-260, bounds) + 4;
        drawAngularRock(ctx, -260, y, 168, depth * 0.24, -14, STONE_REEF);
        drawCoralBranch(ctx, -290, y - depth * 0.18, 44, -1.72, 7, 3, '#8e3866', '#f28eb8', false, rng);
        drawCoralBranch(ctx, -210, y - depth * 0.16, 38, -1.25, 6, 3, '#2c8a88', '#5fd4c8', false, rng);
      }
      if (inView(-660, 120, span)) {
        const y = getSubstrateY(-660, bounds) + 4;
        drawRoundedStone(ctx, -660, y, 86, 42, '#4c5e74', '#1d2738');
        drawCoralBranch(ctx, -650, y - 34, 48, -1.55, 7, 3, '#b86c22', '#ffaa48', false, rng);
      }
      if (inView(-1080, 150, span)) {
        const y = getSubstrateY(-1080, bounds) + 4;
        drawAngularRock(ctx, -1080, y, 190, depth * 0.28, 16, STONE_REEF);
        drawCoralBranch(ctx, -1100, y - depth * 0.22, 46, -1.62, 7, 3, '#8438a2', '#d074e6', false, rng);
        drawCoralBranch(ctx, -1030, y - depth * 0.2, 36, -1.2, 6, 3, '#c87c12', '#f6d458', false, rng);
      }
    }

    if (span.hasRight) {
      if (inView(w + 280, 150, span)) {
        const y = getSubstrateY(w + 280, bounds) + 4;
        drawRoundedStone(ctx, w + 280, y, 98, 48, '#4c5e74', '#1a2332');
        drawCoralBranch(ctx, w + 260, y - 42, 44, -1.74, 7, 3, '#b88c22', '#f6d458', false, rng);
        drawCoralBranch(ctx, w + 318, y - 38, 40, -1.32, 6, 3, '#a23876', '#e660a8', false, rng);
      }
      if (inView(w + 720, 140, span)) {
        const y = getSubstrateY(w + 720, bounds) + 4;
        drawAngularRock(ctx, w + 720, y, 178, depth * 0.25, -18, STONE_REEF);
        drawCoralBranch(ctx, w + 720, y - depth * 0.2, 50, -1.5, 7, 3, '#2c8a88', '#5fd4c8', false, rng);
      }
      if (inView(w + 1180, 150, span)) {
        const y = getSubstrateY(w + 1180, bounds) + 4;
        drawAngularRock(ctx, w + 1180, y, 195, depth * 0.29, 14, STONE_REEF);
        drawCoralBranch(ctx, w + 1160, y - depth * 0.24, 46, -1.68, 7, 3, '#8e3866', '#ff96c2', false, rng);
      }
    }
  } else if (theme === 'wood') {
    if (span.hasLeft) {
      if (inView(-340, 210, span)) {
        const y0 = getSubstrateY(-520, bounds) + 6;
        drawDriftwoodArm(ctx, -520, y0, -340, y0 - depth * 0.34, -170, y0 - depth * 0.44, 34, '#362214', '#684a32');
        drawDriftwoodArm(ctx, -380, y0 - depth * 0.22, -290, y0 - depth * 0.3, -240, y0 - depth * 0.14, 18, '#362214', '#684a32');
        drawFoliageMound(ctx, -350, y0 - depth * 0.28, 48, 22, 8221, '#1a4c1a', '#3a862c', '#74c848', 14);
      }
      if (inView(-880, 140, span)) {
        drawRoundedStone(ctx, -840, getSubstrateY(-840, bounds) + 6, 78, 38, '#5c5850', '#2b2824', '#3a862c');
        drawRoundedStone(ctx, -930, getSubstrateY(-930, bounds) + 6, 52, 26, '#646058', '#302c28');
      }
      if (inView(-1280, 160, span)) {
        const y = getSubstrateY(-1280, bounds) + 6;
        drawDriftwoodArm(ctx, -1400, y, -1280, y - depth * 0.26, -1140, y - depth * 0.38, 28, '#362214', '#684a32');
        drawFoliageMound(ctx, -1240, y - depth * 0.24, 46, 20, 8222, '#1d561b', '#3a862c', '#5ab236', 12);
      }
    }

    if (span.hasRight) {
      if (inView(w + 320, 170, span)) {
        const y = getSubstrateY(w + 320, bounds) + 6;
        drawDriftwoodArm(ctx, w + 460, y, w + 320, y - depth * 0.32, w + 180, y - depth * 0.4, 32, '#362214', '#684a32');
        drawFoliageMound(ctx, w + 330, y - depth * 0.28, 52, 24, 8223, '#1a4c1a', '#3a862c', '#74c848', 15);
      }
      if (inView(w + 760, 120, span)) {
        drawRoundedStone(ctx, w + 760, getSubstrateY(w + 760, bounds) + 6, 74, 34, '#605b52', '#2d2924', '#408c2e');
      }
      if (inView(w + 1180, 180, span)) {
        const y = getSubstrateY(w + 1180, bounds) + 6;
        drawDriftwoodArm(ctx, w + 1040, y, w + 1180, y - depth * 0.28, w + 1340, y - depth * 0.42, 30, '#362214', '#684a32');
        drawRosetteCluster(ctx, w + 1160, y - depth * 0.2, 24, 8, 8224, '#1d561b', '#5ab236');
      }
    }
  } else if (theme === 'rock') {
    if (span.hasLeft) {
      if (inView(-280, 140, span)) {
        drawAngularRock(ctx, -280, getSubstrateY(-280, bounds) + 6, 175, depth * 0.46, 22, STONE_RYUOH, '#3b8826');
        drawAngularRock(ctx, -400, getSubstrateY(-400, bounds) + 6, 115, depth * 0.24, -14, STONE_RYUOH);
      }
      if (inView(-820, 160, span)) {
        drawAngularRock(ctx, -780, getSubstrateY(-780, bounds) + 6, 195, depth * 0.34, -26, STONE_RYUOH, '#3b8826');
        drawAngularRock(ctx, -910, getSubstrateY(-910, bounds) + 6, 110, depth * 0.2, 12, STONE_RYUOH);
      }
      if (inView(-1280, 140, span)) {
        drawAngularRock(ctx, -1280, getSubstrateY(-1280, bounds) + 6, 165, depth * 0.4, 18, STONE_RYUOH, '#3b8826');
      }
    }

    if (span.hasRight) {
      if (inView(w + 340, 160, span)) {
        drawAngularRock(ctx, w + 340, getSubstrateY(w + 340, bounds) + 6, 185, depth * 0.32, -22, STONE_RYUOH, '#3b8826');
        drawAngularRock(ctx, w + 470, getSubstrateY(w + 470, bounds) + 6, 118, depth * 0.21, 14, STONE_RYUOH);
      }
      if (inView(w + 840, 150, span)) {
        drawAngularRock(ctx, w + 840, getSubstrateY(w + 840, bounds) + 6, 180, depth * 0.48, 24, STONE_RYUOH, '#3b8826');
      }
      if (inView(w + 1280, 140, span)) {
        drawAngularRock(ctx, w + 1280, getSubstrateY(w + 1280, bounds) + 6, 155, depth * 0.34, -18, STONE_RYUOH);
      }
    }
  } else if (theme === 'planted') {
    if (span.hasLeft) {
      if (inView(-260, 140, span)) {
        drawFoliageMound(ctx, -260, getSubstrateY(-260, bounds) + 6, 112, depth * 0.34, 8421, '#541a28', '#982e46', palette.rotalaLeaf, 26);
      }
      if (inView(-580, 140, span)) {
        const y = getSubstrateY(-580, bounds) + 6;
        drawDriftwoodArm(ctx, -680, y, -580, y - depth * 0.28, -460, y - depth * 0.38, 24, '#302014', '#6e4c34');
        drawFoliageMound(ctx, -620, y, 118, depth * 0.28, 8422, '#1c5418', '#429a2e', '#84da48', 24);
      }
      if (inView(-1040, 150, span)) {
        drawFoliageMound(ctx, -1040, getSubstrateY(-1040, bounds) + 6, 128, depth * 0.36, 8423, '#184414', '#388e28', '#78d442', 26);
      }
      if (inView(-1380, 130, span)) {
        drawFoliageMound(ctx, -1380, getSubstrateY(-1380, bounds) + 6, 108, depth * 0.3, 8424, '#541a28', '#a0364c', '#dd5672', 22);
      }
    }

    if (span.hasRight) {
      if (inView(w + 300, 140, span)) {
        drawFoliageMound(ctx, w + 300, getSubstrateY(w + 300, bounds) + 6, 120, depth * 0.32, 8425, '#1c5418', '#429a2e', '#84da48', 24);
      }
      if (inView(w + 680, 150, span)) {
        const y = getSubstrateY(w + 680, bounds) + 6;
        drawDriftwoodArm(ctx, w + 780, y, w + 680, y - depth * 0.3, w + 560, y - depth * 0.42, 24, '#302014', '#6e4c34');
        drawFoliageMound(ctx, w + 700, y, 122, depth * 0.36, 8426, '#541a28', '#982e46', '#dd5672', 26);
      }
      if (inView(w + 1140, 150, span)) {
        drawFoliageMound(ctx, w + 1140, getSubstrateY(w + 1140, bounds) + 6, 132, depth * 0.34, 8427, '#184414', '#388e28', '#78d442', 26);
      }
    }
  } else if (theme === 'dutch') {
    const dutchLeft: ReadonlyArray<readonly [number, number, number, string, string, string, number]> = [
      [-260, 124, 0.34, '#4e0c18', '#981d32', '#df465a', 8621],
      [-620, 136, 0.42, '#6c3214', '#bd6424', '#f0a642', 8622],
      [-1000, 128, 0.3, '#184414', '#388e28', '#78d442', 8623],
      [-1360, 124, 0.38, '#3e0e28', '#841c50', '#d04688', 8624],
    ];
    const dutchRight: ReadonlyArray<readonly [number, number, number, string, string, string, number]> = [
      [w + 260, 132, 0.36, '#184414', '#388e28', '#78d442', 8625],
      [w + 640, 128, 0.42, '#3e0e28', '#841c50', '#d04688', 8626],
      [w + 1020, 136, 0.32, '#4e0c18', '#981d32', '#df465a', 8627],
      [w + 1380, 122, 0.38, '#6c3214', '#bd6424', '#f0a642', 8628],
    ];
    for (const [bx, rx, hFrac, c1, c2, c3, seed] of [...dutchLeft, ...dutchRight]) {
      if (!inView(bx, rx + 25, span)) continue;
      drawFoliageMound(ctx, bx, getSubstrateY(bx, bounds) + 6, rx, depth * hFrac, seed, c1, c2, c3, 28);
    }
  } else if (theme === 'moonStone') {
    if (span.hasLeft) {
      if (inView(-340, 150, span)) {
        drawAngularRock(ctx, -340, getSubstrateY(-340, bounds) + 6, 175, depth * 0.44, 28, STONE_MOON, '#3a7a28');
      }
      if (inView(-780, 140, span)) {
        drawRoundedStone(ctx, -780, getSubstrateY(-780, bounds) + 6, 86, 40, '#444a5c', '#181c28', '#3a7a28');
      }
      if (inView(-1240, 150, span)) {
        drawAngularRock(ctx, -1240, getSubstrateY(-1240, bounds) + 6, 180, depth * 0.4, -22, STONE_MOON, '#3a7a28');
      }
    }

    if (span.hasRight) {
      if (inView(w + 320, 140, span)) {
        drawAngularRock(ctx, w + 320, getSubstrateY(w + 320, bounds) + 6, 165, depth * 0.46, -24, STONE_MOON, '#3a7a28');
      }
      if (inView(w + 780, 150, span)) {
        drawAngularRock(ctx, w + 780, getSubstrateY(w + 780, bounds) + 6, 190, depth * 0.34, 18, STONE_MOON);
      }
      if (inView(w + 1240, 140, span)) {
        drawRoundedStone(ctx, w + 1240, getSubstrateY(w + 1240, bounds) + 6, 92, 42, '#484f62', '#171b26', '#3a7a28');
      }
    }
  } else if (theme === 'forest') {
    if (span.hasLeft) {
      if (inView(-340, 160, span)) {
        const y = getSubstrateY(-340, bounds) + 6;
        drawDriftwoodArm(ctx, -460, y, -350, y - depth * 0.4, -210, span.surf + depth * 0.14, 38, '#281e15', '#584a38');
        drawFoliageMound(ctx, -330, y - depth * 0.18, 66, 30, 8821, '#1e4d18', '#3c8824', '#72c83a', 18);
      }
      if (inView(-840, 140, span)) {
        const y = getSubstrateY(-840, bounds) + 6;
        drawRoundedStone(ctx, -820, y, 76, 36, '#48463e', '#201e1a', '#3c8824');
        drawRosetteCluster(ctx, -840, y - 28, 32, 9, 8822, '#1e5c1a', '#5cb234');
      }
      if (inView(-1260, 160, span)) {
        const y = getSubstrateY(-1260, bounds) + 6;
        drawDriftwoodArm(ctx, -1380, y, -1270, y - depth * 0.34, -1140, span.surf + depth * 0.2, 34, '#281e15', '#584a38');
      }
    }

    if (span.hasRight) {
      if (inView(w + 360, 160, span)) {
        const y = getSubstrateY(w + 360, bounds) + 6;
        drawDriftwoodArm(ctx, w + 480, y, w + 370, y - depth * 0.38, w + 230, span.surf + depth * 0.16, 36, '#281e15', '#584a38');
        drawFoliageMound(ctx, w + 360, y - depth * 0.16, 62, 28, 8823, '#1e4d18', '#3c8824', '#72c83a', 16);
      }
      if (inView(w + 800, 150, span)) {
        const y = getSubstrateY(w + 800, bounds) + 6;
        drawFoliageMound(ctx, w + 800, y, 108, depth * 0.28, 8824, '#184414', '#388e28', '#78d442', 22);
      }
      if (inView(w + 1240, 160, span)) {
        const y = getSubstrateY(w + 1240, bounds) + 6;
        drawDriftwoodArm(ctx, w + 1120, y, w + 1240, y - depth * 0.34, w + 1360, span.surf + depth * 0.22, 34, '#281e15', '#584a38');
      }
    }
  } else if (theme === 'meadow') {
    if (span.hasLeft) {
      // 좌측 소박한 목조 울타리 + 버들 묘목 + 이끼 돌
      if (inView(-340, 130, span)) {
        ctx.fillStyle = '#5c3f28';
        for (const fx of [-420, -340, -260]) {
          const fy = getSubstrateY(fx, bounds) + 4;
          ctx.fillRect(fx - 4, fy - 38, 8, 40);
        }
        ctx.fillRect(-430, getSubstrateY(-340, bounds) - 24, 180, 5);
        ctx.fillRect(-430, getSubstrateY(-340, bounds) - 12, 180, 5);
      }
      if (inView(-880, 150, span)) {
        const y = getSubstrateY(-880, bounds) + 6;
        drawDriftwoodArm(ctx, -880, y, -860, y - depth * 0.26, -820, y - depth * 0.46, 22, '#4a321f', '#725034');
        drawFoliageMound(ctx, -820, y - depth * 0.4, 102, 54, 8921, '#2a721a', '#4eb62c', '#96ee50', 22);
      }
      if (inView(-1300, 110, span)) {
        drawRoundedStone(ctx, -1300, getSubstrateY(-1300, bounds) + 6, 62, 28, '#6c6658', '#3c382e', '#4eb62c');
      }
    }

    if (span.hasRight) {
      if (inView(w + 420, 160, span)) {
        const y = getSubstrateY(w + 420, bounds) + 6;
        drawDriftwoodArm(ctx, w + 420, y, w + 390, y - depth * 0.28, w + 340, y - depth * 0.5, 24, '#4a321f', '#725034');
        drawFoliageMound(ctx, w + 340, y - depth * 0.44, 108, 56, 8922, '#2a721a', '#4eb62c', '#96ee50', 24);
      }
      if (inView(w + 940, 120, span)) {
        drawRoundedStone(ctx, w + 940, getSubstrateY(w + 940, bounds) + 6, 68, 30, '#6a6456', '#3a362c', '#4eb62c');
      }
      if (inView(w + 1320, 130, span)) {
        drawFoliageMound(ctx, w + 1320, getSubstrateY(w + 1320, bounds) + 6, 98, depth * 0.22, 8923, '#2a721a', '#4eb62c', '#96ee50', 18);
      }
    }
  } else if (theme === 'neonCoral' || theme === 'deepReef') {
    const isNeon = theme === 'neonCoral';
    const rock = isNeon ? STONE_NEON : STONE_ABYSS;
    const rng = createSeededRng(isNeon ? 9041 : 9141);
    const leftPalette = isNeon
      ? [
          ['#b81054', '#ff4e92'],
          ['#4c9418', '#a6ea3c'],
          ['#1876b8', '#38f0ff'],
        ]
      : [
          ['#164c56', '#64d6c2'],
          ['#1e386e', '#66a8f0'],
          ['#3c246c', '#b084f2'],
        ];
    const rightPalette = isNeon
      ? [
          ['#a216a8', '#ff64e4'],
          ['#c87c12', '#ffcb42'],
          ['#1876b8', '#28f0e4'],
        ]
      : [
          ['#2c54a8', '#7ee8ff'],
          ['#164c56', '#58c4b4'],
          ['#3c246c', '#8ea8f8'],
        ];

    if (span.hasLeft) {
      for (const [idx, [rx, hFrac, lean]] of [
        [-280, 0.28, -14],
        [-740, 0.24, 18],
        [-1220, 0.3, -16],
      ].entries()) {
        if (!inView(rx, 150, span)) continue;
        const y = getSubstrateY(rx, bounds) + 6;
        drawAngularRock(ctx, rx, y, 178, depth * hFrac, lean, rock);
        const [s1, t1] = leftPalette[idx % leftPalette.length];
        const [s2, t2] = leftPalette[(idx + 1) % leftPalette.length];
        drawCoralBranch(ctx, rx - 32, y - depth * (hFrac * 0.72), 46, -1.78, 7, 3, s1, t1, true, rng);
        drawCoralBranch(ctx, rx + 34, y - depth * (hFrac * 0.66), 40, -1.24, 6, 3, s2, t2, true, rng);
      }
    }

    if (span.hasRight) {
      for (const [idx, [rx, hFrac, lean]] of [
        [w + 300, 0.26, 16],
        [w + 780, 0.31, -18],
        [w + 1240, 0.25, 14],
      ].entries()) {
        if (!inView(rx, 150, span)) continue;
        const y = getSubstrateY(rx, bounds) + 6;
        drawAngularRock(ctx, rx, y, 182, depth * hFrac, lean, rock);
        const [s1, t1] = rightPalette[idx % rightPalette.length];
        const [s2, t2] = rightPalette[(idx + 1) % rightPalette.length];
        drawCoralBranch(ctx, rx - 28, y - depth * (hFrac * 0.7), 44, -1.72, 7, 3, s1, t1, true, rng);
        drawCoralBranch(ctx, rx + 30, y - depth * (hFrac * 0.68), 42, -1.28, 6, 3, s2, t2, true, rng);
      }
    }
  } else if (theme === 'neonRock') {
    if (span.hasLeft) {
      if (inView(-300, 140, span)) {
        const y = getSubstrateY(-300, bounds) + 6;
        drawAngularRock(ctx, -300, y, 170, depth * 0.42, 20, STONE_NEON, '#a826c8');
        drawGlowDot(ctx, -280, y - depth * 0.38, 68, 'rgba(255, 100, 255, 0.22)', 'rgba(0,0,0,0)');
      }
      if (inView(-760, 150, span)) {
        const y = getSubstrateY(-760, bounds) + 6;
        drawAngularRock(ctx, -760, y, 184, depth * 0.32, -16, STONE_NEON, '#2892b4');
        drawGlowDot(ctx, -760, y - depth * 0.28, 64, 'rgba(100, 238, 255, 0.2)', 'rgba(0,0,0,0)');
      }
      if (inView(-1220, 140, span)) {
        drawAngularRock(ctx, -1220, getSubstrateY(-1220, bounds) + 6, 168, depth * 0.38, 16, STONE_NEON, '#a826c8');
      }
    }

    if (span.hasRight) {
      if (inView(w + 320, 150, span)) {
        const y = getSubstrateY(w + 320, bounds) + 6;
        drawAngularRock(ctx, w + 320, y, 180, depth * 0.38, -22, STONE_NEON, '#2892b4');
        drawGlowDot(ctx, w + 300, y - depth * 0.34, 66, 'rgba(100, 238, 255, 0.22)', 'rgba(0,0,0,0)');
      }
      if (inView(w + 780, 150, span)) {
        const y = getSubstrateY(w + 780, bounds) + 6;
        drawAngularRock(ctx, w + 780, y, 190, depth * 0.44, 18, STONE_NEON, '#a826c8');
        drawGlowDot(ctx, w + 790, y - depth * 0.4, 70, 'rgba(255, 100, 255, 0.22)', 'rgba(0,0,0,0)');
      }
      if (inView(w + 1240, 140, span)) {
        drawAngularRock(ctx, w + 1240, getSubstrateY(w + 1240, bounds) + 6, 165, depth * 0.3, -18, STONE_NEON, '#2892b4');
      }
    }
  } else if (theme === 'iwagumi') {
    if (span.hasLeft) {
      if (inView(-380, 170, span)) {
        drawAngularRock(ctx, -360, getSubstrateY(-360, bounds) + 6, 190, depth * 0.38, 28, STONE_SEIRYU);
        drawAngularRock(ctx, -500, getSubstrateY(-500, bounds) + 6, 112, depth * 0.2, 16, STONE_SEIRYU);
      }
      if (inView(-980, 180, span)) {
        drawAngularRock(ctx, -960, getSubstrateY(-960, bounds) + 6, 198, depth * 0.32, -26, STONE_SEIRYU);
        drawAngularRock(ctx, -1100, getSubstrateY(-1100, bounds) + 6, 106, depth * 0.18, -14, STONE_SEIRYU);
      }
      if (inView(-1380, 120, span)) {
        drawAngularRock(ctx, -1380, getSubstrateY(-1380, bounds) + 6, 130, depth * 0.24, 14, STONE_SEIRYU);
      }
    }

    if (span.hasRight) {
      if (inView(w + 380, 170, span)) {
        drawAngularRock(ctx, w + 360, getSubstrateY(w + 360, bounds) + 6, 184, depth * 0.34, -24, STONE_SEIRYU);
        drawAngularRock(ctx, w + 490, getSubstrateY(w + 490, bounds) + 6, 110, depth * 0.19, -12, STONE_SEIRYU);
      }
      if (inView(w + 980, 180, span)) {
        drawAngularRock(ctx, w + 960, getSubstrateY(w + 960, bounds) + 6, 204, depth * 0.4, 26, STONE_SEIRYU);
        drawAngularRock(ctx, w + 1110, getSubstrateY(w + 1110, bounds) + 6, 116, depth * 0.21, 14, STONE_SEIRYU);
      }
      if (inView(w + 1380, 120, span)) {
        drawAngularRock(ctx, w + 1380, getSubstrateY(w + 1380, bounds) + 6, 132, depth * 0.22, -16, STONE_SEIRYU);
      }
    }
  } else if (theme === 'reedStream') {
    if (span.hasLeft) {
      for (const [rx, hFrac, bend, seed] of [
        [-280, 0.48, 22, 9421],
        [-640, 0.56, 28, 9422],
        [-1060, 0.5, 24, 9423],
      ] as const) {
        if (!inView(rx, 140, span)) continue;
        const y = getSubstrateY(rx, bounds) + 6;
        drawReedTuft(ctx, rx, y, depth * hFrac, 9, bend, seed, '#3a6e28', '#86be44');
        drawAngularRock(ctx, rx + 56, y, 116, depth * 0.19, -12, STONE_LAVA, '#4e9c2c');
      }
    }

    if (span.hasRight) {
      for (const [rx, hFrac, bend, seed] of [
        [w + 320, 0.52, -24, 9424],
        [w + 740, 0.46, -20, 9425],
        [w + 1180, 0.54, -26, 9426],
      ] as const) {
        if (!inView(rx, 140, span)) continue;
        const y = getSubstrateY(rx, bounds) + 6;
        drawAngularRock(ctx, rx - 48, y, 124, depth * 0.21, 14, STONE_LAVA, '#4e9c2c');
        drawReedTuft(ctx, rx, y, depth * hFrac, 9, bend, seed, '#3a6e28', '#86be44');
      }
    }
  } else if (theme === 'paludarium') {
    if (span.hasLeft) {
      for (const [tx, lean, seed, withRed] of [
        [-280, 26, 9521, true],
        [-760, -20, 9522, false],
        [-1240, 24, 9523, true],
      ] as const) {
        if (!inView(tx, 160, span)) continue;
        const y = getSubstrateY(tx, bounds) + 6;
        drawDriftwoodArm(ctx, tx, y, tx + lean, y - depth * 0.38, tx - lean * 0.4, span.surf - 8, 36, '#180e07', '#442b18');
        drawRosetteCluster(ctx, tx + lean * 0.5, y - depth * 0.22, 34, 9, seed, '#143c12', '#70ce36');
        if (withRed) {
          drawRosetteCluster(ctx, tx + lean * 0.4, y - depth * 0.46, 26, 7, seed + 5, '#58141c', '#de4866');
        }
      }
    }

    if (span.hasRight) {
      for (const [tx, lean, seed, withRed] of [
        [w + 320, -24, 9524, false],
        [w + 780, 22, 9525, true],
        [w + 1240, -20, 9526, true],
      ] as const) {
        if (!inView(tx, 160, span)) continue;
        const y = getSubstrateY(tx, bounds) + 6;
        drawDriftwoodArm(ctx, tx, y, tx + lean, y - depth * 0.36, tx - lean * 0.5, span.surf - 8, 36, '#180e07', '#442b18');
        drawRosetteCluster(ctx, tx + lean * 0.5, y - depth * 0.24, 34, 9, seed, '#143c12', '#70ce36');
        if (withRed) {
          drawRosetteCluster(ctx, tx + lean * 0.35, y - depth * 0.48, 28, 8, seed + 5, '#58141c', '#de4866');
        }
      }
    }
  }
}

/* ============================================================================
 * 3. 일반 테마 전경 파노라마 레이어 (Fore)
 * ========================================================================== */

export function drawPanoramaScapeFore(
  ctx: CanvasRenderingContext2D,
  bounds: WorldBounds,
  theme: AquascapeTheme,
  palette: SeasonPalette
): void {
  if (theme === 'classic') return;
  if (isSeasonalAquascapeTheme(theme)) {
    drawSeasonalPanoramaFore(ctx, bounds, theme);
    return;
  }

  const span = getPanoramaSpan(bounds);
  if (!span.hasLeft && !span.hasRight) return;
  const { w } = span;

  if (theme === 'coral' || theme === 'neonCoral' || theme === 'deepReef') {
    const rng = createSeededRng(theme === 'deepReef' ? 9181 : theme === 'neonCoral' ? 9081 : 8181);
    const stemC = theme === 'deepReef' ? '#1c4268' : theme === 'neonCoral' ? '#9c1c36' : '#8e3866';
    const tipC = theme === 'deepReef' ? '#64d6c2' : theme === 'neonCoral' ? '#ff4e92' : '#f28eb8';
    const spots = [-180, -520, -960, -1380, w + 200, w + 560, w + 980, w + 1400];
    for (const sx of spots) {
      if (!inView(sx, 45, span)) continue;
      drawCoralBranch(ctx, sx, getSubstrateY(sx, bounds) + 6, 22, -Math.PI * 0.5, 4, 2, stemC, tipC, theme !== 'coral', rng);
    }
    return;
  }

  if (theme === 'dutch' || theme === 'planted') {
    const fgPositions = [-160, -440, -760, -1120, -1420, w + 180, w + 480, w + 820, w + 1180, w + 1440];
    for (let i = 0; i < fgPositions.length; i++) {
      const fx = fgPositions[i];
      if (!inView(fx, 40, span)) continue;
      const redTone = i % 2 === 0;
      drawRosetteCluster(
        ctx,
        fx,
        getSubstrateY(fx, bounds) + 5,
        18 + (i % 3) * 4,
        7,
        9601 + i,
        redTone ? '#6c3428' : '#1d561b',
        redTone ? palette.rotalaLeaf : '#6cd048'
      );
    }
    return;
  }

  if (theme === 'iwagumi' || theme === 'meadow' || theme === 'reedStream') {
    const tuftSpots = [-180, -390, -640, -920, -1200, -1460, w + 170, w + 410, w + 680, w + 960, w + 1240, w + 1470];
    const light = theme === 'iwagumi' ? '#9af248' : theme === 'meadow' ? '#8ee848' : '#80c642';
    const dark = theme === 'iwagumi' ? '#2c7e14' : theme === 'meadow' ? '#2a721a' : '#2e681c';
    for (let i = 0; i < tuftSpots.length; i++) {
      const tx = tuftSpots[i];
      if (!inView(tx, 35, span)) continue;
      drawReedTuft(ctx, tx, getSubstrateY(tx, bounds) + 6, 24 + (i % 3) * 8, 5, (i % 2 === 0 ? 1 : -1) * 8, 9701 + i, dark, light);
    }
    return;
  }

  // wood, rock, moonStone, forest, neonRock, paludarium
  const pebblePositions = [-210, -490, -820, -1160, w + 220, w + 520, w + 860, w + 1200];
  const mossC =
    theme === 'neonRock'
      ? '#ff66ff'
      : theme === 'paludarium' || theme === 'forest'
        ? '#5cb234'
        : '#48983a';
  for (let i = 0; i < pebblePositions.length; i++) {
    const px = pebblePositions[i];
    if (!inView(px, 45, span)) continue;
    drawRoundedStone(ctx, px, getSubstrateY(px, bounds) + 7, 22 + (i % 3) * 6, 11 + (i % 2) * 4, '#565c62', '#202428', i % 2 === 0 ? mossC : undefined);
  }
}
