import { getSubstrateY } from '../engine/layoutSystem';
import { clamp, createSeededRng, lerp } from '../engine/math';
import {
  drawExtraPixelThemeBackdrop,
  drawExtraPixelThemeSandOverlay,
  drawExtraThemeBackdropAtmosphere,
  drawExtraThemeScapeBack,
  drawExtraThemeScapeFore,
  drawExtraThemeScapeMid,
  getExtraPixelThemePalette,
  getExtraThemeSubstrateColors,
  getExtraThemeWaterColors,
  isExtraAquascapeTheme,
} from './aquascapeExtraThemes';
import {
  drawGalleryPixelThemeBackdrop,
  drawGalleryPixelThemeSandOverlay,
  drawGalleryThemeBackdropAtmosphere,
  drawGalleryThemeScapeBack,
  drawGalleryThemeScapeFore,
  drawGalleryThemeScapeMid,
  getGalleryPixelThemePalette,
  getGalleryThemeSubstrateColors,
  getGalleryThemeWaterColors,
  isGalleryAquascapeTheme,
} from './aquascapeGalleryThemes';
import type {
  AquascapeTheme,
  SeasonPalette,
  WorldBounds,
} from '../types/aquarium';

export interface ThemeWaterColors {
  waterTop: string;
  waterMid: string;
  waterDeep: string;
  waterBottom: string;
  topGlowRgb: [number, number, number];
}

export interface ThemeSubstrateColors {
  sandBack: string;
  sandTop: string;
  sandMid: string;
  sandDeep: string;
  sandBottom: string;
  sandRim: string;
  grainLightRgb: string;
  grainDarkRgb: string;
  pebbleLight: string;
  pebbleDark: string;
}

/**
 * 어항 디자인별 수조 물색 및 상단 조명 글로우 색상을 반환한다.
 * classic은 기존 4계절 팔레트를 그대로 유지한다.
 */
export function getThemeWaterColors(
  theme: AquascapeTheme,
  palette: SeasonPalette
): ThemeWaterColors {
  if (isExtraAquascapeTheme(theme)) {
    return getExtraThemeWaterColors(theme);
  }
  if (isGalleryAquascapeTheme(theme)) {
    return getGalleryThemeWaterColors(theme);
  }
  if (theme === 'coral') {
    return {
      waterTop: '#081d34',
      waterMid: '#051224',
      waterDeep: '#030916',
      waterBottom: '#01050c',
      topGlowRgb: [64, 152, 224],
    };
  }
  if (theme === 'wood') {
    return {
      waterTop: '#0d2e28',
      waterMid: '#081f1b',
      waterDeep: '#041210',
      waterBottom: '#020808',
      topGlowRgb: [132, 198, 178],
    };
  }
  if (theme === 'rock') {
    return {
      waterTop: '#0a1c26',
      waterMid: '#06121a',
      waterDeep: '#030a0f',
      waterBottom: '#020508',
      topGlowRgb: [120, 176, 194],
    };
  }
  if (theme === 'planted') {
    return {
      waterTop: '#0a1c1e',
      waterMid: '#061214',
      waterDeep: '#030a0c',
      waterBottom: '#010507',
      topGlowRgb: [134, 196, 172],
    };
  }
  return {
    waterTop: palette.waterTop,
    waterMid: palette.waterMid,
    waterDeep: palette.waterDeep,
    waterBottom: palette.waterBottom,
    topGlowRgb: palette.topGlowRgb,
  };
}

/**
 * 어항 디자인별 바닥재(소일, 산호사, 화장사, 자연사) 색상을 반환한다.
 */
export function getThemeSubstrateColors(
  theme: AquascapeTheme,
  palette: SeasonPalette
): ThemeSubstrateColors {
  if (isExtraAquascapeTheme(theme)) {
    return getExtraThemeSubstrateColors(theme);
  }
  if (isGalleryAquascapeTheme(theme)) {
    return getGalleryThemeSubstrateColors(theme);
  }
  if (theme === 'coral') {
    return {
      sandBack: '#7b786c',
      sandTop: '#d8d0bc',
      sandMid: '#b5ad98',
      sandDeep: '#7f7867',
      sandBottom: '#433e34',
      sandRim: 'rgba(246, 240, 222, 0.34)',
      grainLightRgb: 'rgba(250, 244, 226,',
      grainDarkRgb: 'rgba(64, 58, 48,',
      pebbleLight: 'rgba(176, 168, 150, 0.62)',
      pebbleDark: 'rgba(122, 114, 98, 0.66)',
    };
  }
  if (theme === 'rock') {
    return {
      sandBack: '#534c40',
      sandTop: '#bda882',
      sandMid: '#948160',
      sandDeep: '#5e513c',
      sandBottom: '#2d261c',
      sandRim: 'rgba(232, 214, 178, 0.3)',
      grainLightRgb: 'rgba(232, 216, 182,',
      grainDarkRgb: 'rgba(54, 46, 36,',
      pebbleLight: 'rgba(124, 128, 122, 0.56)',
      pebbleDark: 'rgba(72, 74, 70, 0.62)',
    };
  }
  if (theme === 'wood') {
    return {
      sandBack: '#1f281f',
      sandTop: '#4c4433',
      sandMid: '#373125',
      sandDeep: '#242018',
      sandBottom: '#13120e',
      sandRim: 'rgba(132, 164, 108, 0.24)',
      grainLightRgb: 'rgba(148, 136, 104,',
      grainDarkRgb: 'rgba(14, 14, 11,',
      pebbleLight: 'rgba(78, 86, 70, 0.55)',
      pebbleDark: 'rgba(42, 46, 38, 0.65)',
    };
  }
  if (theme === 'planted') {
    return {
      sandBack: '#1d2b1c',
      sandTop: '#3f3829',
      sandMid: '#2d281d',
      sandDeep: '#1d1a13',
      sandBottom: '#100f0b',
      sandRim: 'rgba(148, 198, 92, 0.26)',
      grainLightRgb: 'rgba(136, 124, 92,',
      grainDarkRgb: 'rgba(12, 12, 10,',
      pebbleLight: 'rgba(66, 74, 58, 0.52)',
      pebbleDark: 'rgba(34, 38, 30, 0.62)',
    };
  }
  return {
    sandBack: palette.sandBack,
    sandTop: palette.sandTop,
    sandMid: palette.sandMid,
    sandDeep: palette.sandDeep,
    sandBottom: palette.sandBottom,
    sandRim: palette.sandRim,
    grainLightRgb: 'rgba(182, 168, 134,',
    grainDarkRgb: 'rgba(28, 25, 20,',
    pebbleLight: 'rgba(92, 98, 94, 0.58)',
    pebbleDark: 'rgba(64, 62, 54, 0.62)',
  };
}

/**
 * 수조 테마 특유의 배경 빛 분위기(유목 숲의 빛 창, 산호초의 심해 액티닉 글로우 등)를 그린다.
 */
export function drawThemeBackdropAtmosphere(
  ctx: CanvasRenderingContext2D,
  bounds: WorldBounds,
  theme: AquascapeTheme
): void {
  if (theme === 'classic') return;
  if (isExtraAquascapeTheme(theme)) {
    drawExtraThemeBackdropAtmosphere(ctx, bounds, theme);
    return;
  }
  if (isGalleryAquascapeTheme(theme)) {
    drawGalleryThemeBackdropAtmosphere(ctx, bounds, theme);
    return;
  }
  const w = bounds.width;
  const h = bounds.height;
  const surf = bounds.waterSurfaceY;

  if (theme === 'wood') {
    // 좌측 상단에서 비치는 은은한 숲속 수면 빛 창
    const windowGrad = ctx.createRadialGradient(
      w * 0.34,
      surf + h * 0.08,
      12,
      w * 0.36,
      surf + h * 0.22,
      Math.max(w, h) * 0.42
    );
    windowGrad.addColorStop(0, 'rgba(176, 212, 202, 0.34)');
    windowGrad.addColorStop(0.45, 'rgba(96, 148, 138, 0.14)');
    windowGrad.addColorStop(1, 'rgba(8, 28, 24, 0)');
    ctx.fillStyle = windowGrad;
    ctx.fillRect(0, surf, w, h - surf);
  } else if (theme === 'coral') {
    const reefGlow = ctx.createRadialGradient(
      w * 0.52,
      surf + h * 0.16,
      16,
      w * 0.5,
      surf + h * 0.38,
      Math.max(w, h) * 0.55
    );
    reefGlow.addColorStop(0, 'rgba(54, 152, 232, 0.18)');
    reefGlow.addColorStop(0.5, 'rgba(26, 82, 156, 0.09)');
    reefGlow.addColorStop(1, 'rgba(2, 10, 22, 0)');
    ctx.fillStyle = reefGlow;
    ctx.fillRect(0, surf, w, h - surf);
  } else if (theme === 'rock') {
    const canyonGlow = ctx.createRadialGradient(
      w * 0.48,
      surf + h * 0.1,
      14,
      w * 0.48,
      surf + h * 0.35,
      Math.max(w, h) * 0.48
    );
    canyonGlow.addColorStop(0, 'rgba(138, 198, 214, 0.15)');
    canyonGlow.addColorStop(0.55, 'rgba(42, 82, 98, 0.07)');
    canyonGlow.addColorStop(1, 'rgba(4, 12, 18, 0)');
    ctx.fillStyle = canyonGlow;
    ctx.fillRect(0, surf, w, h - surf);
  } else if (theme === 'planted') {
    const spotGlow = ctx.createRadialGradient(
      w * 0.5,
      surf + h * 0.08,
      10,
      w * 0.5,
      surf + h * 0.3,
      Math.max(w, h) * 0.44
    );
    spotGlow.addColorStop(0, 'rgba(164, 214, 192, 0.14)');
    spotGlow.addColorStop(0.55, 'rgba(34, 78, 72, 0.06)');
    spotGlow.addColorStop(1, 'rgba(3, 10, 12, 0)');
    ctx.fillStyle = spotGlow;
    ctx.fillRect(0, surf, w, h - surf);
  }
}

/* ============================================================================
 * 공통 프로시저럴 기하·텍스처 헬퍼 (shadowBlur 및 ctx.filter 사용 금지)
 * ========================================================================== */

function drawRockPoly(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  w: number,
  h: number,
  seed: number,
  colors: {
    top: string;
    mid: string;
    bot: string;
    ridge: string;
    crack: string;
    mossDark?: string;
    mossMid?: string;
    mossLight?: string;
    porous?: boolean;
  }
): void {
  const rng = createSeededRng(seed);
  const rx = w * 0.5;

  const pts: Array<{ x: number; y: number }> = [
    { x: cx - rx * (0.94 + rng() * 0.1), y: baseY + h * 0.04 },
    { x: cx - rx * (0.86 + rng() * 0.08), y: baseY - h * (0.34 + rng() * 0.1) },
    { x: cx - rx * (0.62 + rng() * 0.12), y: baseY - h * (0.68 + rng() * 0.12) },
    { x: cx - rx * (0.28 + rng() * 0.12), y: baseY - h * (0.9 + rng() * 0.1) },
    { x: cx + rx * (0.04 + (rng() - 0.5) * 0.14), y: baseY - h * (0.96 + rng() * 0.06) },
    { x: cx + rx * (0.36 + rng() * 0.12), y: baseY - h * (0.84 + rng() * 0.1) },
    { x: cx + rx * (0.68 + rng() * 0.12), y: baseY - h * (0.58 + rng() * 0.12) },
    { x: cx + rx * (0.9 + rng() * 0.08), y: baseY - h * (0.26 + rng() * 0.1) },
    { x: cx + rx * (0.96 + rng() * 0.08), y: baseY + h * 0.05 },
  ];

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) {
    ctx.lineTo(pts[i].x, pts[i].y);
  }
  ctx.closePath();

  const grad = ctx.createLinearGradient(cx - rx * 0.3, baseY - h, cx + rx * 0.35, baseY);
  grad.addColorStop(0, colors.top);
  grad.addColorStop(0.55, colors.mid);
  grad.addColorStop(1, colors.bot);
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.clip();

  // 사선 방향 단층 능선 하이라이트 면
  ctx.fillStyle = colors.ridge;
  for (let i = 0; i < 4; i++) {
    const sx = cx - rx * 0.55 + i * rx * 0.34;
    const sy = baseY - h * (0.88 - i * 0.12);
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + rx * 0.24, sy + h * 0.18);
    ctx.lineTo(sx + rx * 0.14, sy + h * 0.55);
    ctx.lineTo(sx - rx * 0.08, sy + h * 0.32);
    ctx.closePath();
    ctx.fill();
  }

  // 깊은 균열 음영선
  ctx.strokeStyle = colors.crack;
  ctx.lineWidth = Math.max(1.2, w * 0.015);
  ctx.lineCap = 'round';
  for (let c = 0; c < 4; c++) {
    const startX = cx + (rng() - 0.5) * rx * 1.1;
    const startY = baseY - h * (0.35 + rng() * 0.45);
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.lineTo(startX + (rng() - 0.35) * rx * 0.4, startY + h * (0.14 + rng() * 0.2));
    ctx.lineTo(startX + (rng() - 0.2) * rx * 0.55, startY + h * (0.32 + rng() * 0.22));
    ctx.stroke();
  }

  // 표면 스페클 및 기공 디테일
  const speckCount = Math.min(180, Math.round((w * h) / 70));
  for (let i = 0; i < speckCount; i++) {
    const px = cx + (rng() - 0.5) * w * 0.94;
    const py = baseY - rng() * h * 0.92;
    const sr = 0.7 + rng() * (colors.porous ? 2.2 : 1.4);
    ctx.fillStyle =
      rng() < 0.55
        ? colors.crack
        : colors.porous && rng() < 0.38
          ? 'rgba(138, 72, 134, 0.32)'
          : 'rgba(180, 194, 188, 0.12)';
    ctx.beginPath();
    ctx.arc(px, py, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  // 바위 상부 이끼 패치
  if (colors.mossDark && colors.mossMid && colors.mossLight) {
    const patchCount = 5;
    for (let m = 0; m < patchCount; m++) {
      const mx = cx + (m / (patchCount - 1) - 0.5) * rx * 1.15;
      const my = baseY - h * (0.48 + rng() * 0.38);
      const mr = rx * (0.16 + rng() * 0.14);
      drawMossCushion(ctx, mx, my, mr, seed + m * 31, colors.mossDark, colors.mossMid, colors.mossLight);
    }
  }

  ctx.restore();
}

function drawMossCushion(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  seed: number,
  darkColor: string,
  midColor: string,
  lightColor: string
): void {
  const rng = createSeededRng(seed);
  ctx.fillStyle = darkColor;
  ctx.beginPath();
  ctx.ellipse(cx, cy, radius * 1.12, radius * 0.72, (rng() - 0.5) * 0.4, 0, Math.PI * 2);
  ctx.fill();

  const tufts = Math.max(8, Math.round(radius * 0.7));
  for (let i = 0; i < tufts; i++) {
    const ang = rng() * Math.PI * 2;
    const dist = Math.sqrt(rng()) * radius * 0.85;
    const tx = cx + Math.cos(ang) * dist;
    const ty = cy + Math.sin(ang) * dist * 0.58 - radius * 0.12;
    const tr = Math.max(1.5, radius * (0.14 + rng() * 0.14));
    ctx.fillStyle = rng() < 0.58 ? midColor : lightColor;
    ctx.beginPath();
    ctx.arc(tx, ty, tr, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawWoodLimb(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  cx: number,
  cy: number,
  x1: number,
  y1: number,
  wStart: number,
  wEnd: number,
  darkColor: string,
  midColor: string,
  grainColor: string
): void {
  const steps = 16;
  const leftPts: Array<{ x: number; y: number }> = [];
  const rightPts: Array<{ x: number; y: number }> = [];
  const centerPts: Array<{ x: number; y: number }> = [];

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const mt = 1 - t;
    const px = mt * mt * x0 + 2 * mt * t * cx + t * t * x1;
    const py = mt * mt * y0 + 2 * mt * t * cy + t * t * y1;
    const tx = 2 * mt * (cx - x0) + 2 * t * (x1 - cx);
    const ty = 2 * mt * (cy - y0) + 2 * t * (y1 - cy);
    const len = Math.max(0.001, Math.hypot(tx, ty));
    const nx = -ty / len;
    const ny = tx / len;
    const hw = lerp(wStart, wEnd, t) * 0.5;
    centerPts.push({ x: px, y: py });
    leftPts.push({ x: px + nx * hw, y: py + ny * hw });
    rightPts.push({ x: px - nx * hw, y: py - ny * hw });
  }

  const grad = ctx.createLinearGradient(x0, y0 - wStart, x1, y1 + wEnd);
  grad.addColorStop(0, midColor);
  grad.addColorStop(1, darkColor);

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(leftPts[0].x, leftPts[0].y);
  for (let i = 1; i < leftPts.length; i++) {
    ctx.lineTo(leftPts[i].x, leftPts[i].y);
  }
  for (let i = rightPts.length - 1; i >= 0; i--) {
    ctx.lineTo(rightPts[i].x, rightPts[i].y);
  }
  ctx.closePath();
  ctx.fill();

  // 나무껍질 결 하이라이트
  ctx.strokeStyle = grainColor;
  ctx.lineWidth = Math.max(1, wStart * 0.08);
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 1; i < centerPts.length - 1; i++) {
    const offset = Math.sin(i * 0.8) * lerp(wStart, wEnd, i / steps) * 0.14;
    const px = centerPts[i].x;
    const py = centerPts[i].y + offset - lerp(wStart, wEnd, i / steps) * 0.12;
    if (i === 1) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();
}

function drawFoliageMound(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  rx: number,
  h: number,
  seed: number,
  darkColor: string,
  midColor: string,
  lightColor: string,
  leafRadius = 4.2
): void {
  const rng = createSeededRng(seed);
  // 바탕 어두운 볼륨
  const baseGrad = ctx.createLinearGradient(cx, baseY - h, cx, baseY);
  baseGrad.addColorStop(0, midColor);
  baseGrad.addColorStop(1, darkColor);
  ctx.fillStyle = baseGrad;
  ctx.beginPath();
  ctx.moveTo(cx - rx, baseY + 6);
  ctx.quadraticCurveTo(cx - rx * 0.9, baseY - h * 0.85, cx, baseY - h);
  ctx.quadraticCurveTo(cx + rx * 0.9, baseY - h * 0.85, cx + rx, baseY + 6);
  ctx.closePath();
  ctx.fill();

  // 작은 잎 클러스터 터치
  const count = Math.min(240, Math.max(26, Math.round((rx * h) / 28)));
  for (let i = 0; i < count; i++) {
    const tY = rng();
    const span = rx * (0.25 + Math.sin(tY * Math.PI * 0.85) * 0.78);
    const lx = cx + (rng() * 2 - 1) * span;
    const ly = baseY - tY * h * 0.96;
    const isTop = tY > 0.56;
    ctx.fillStyle =
      rng() < (isTop ? 0.55 : 0.22)
        ? lightColor
        : rng() < 0.65
          ? midColor
          : darkColor;
    const lr = leafRadius * (0.65 + rng() * 0.65);
    ctx.beginPath();
    ctx.ellipse(lx, ly, lr * 1.15, lr * 0.68, (rng() - 0.5) * 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawLeafRosette(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  leafCount: number,
  seed: number,
  darkColor: string,
  lightColor: string
): void {
  const rng = createSeededRng(seed);
  for (let i = 0; i < leafCount; i++) {
    const angle = -Math.PI * 0.88 + (i / Math.max(1, leafCount - 1)) * Math.PI * 0.76 + (rng() - 0.5) * 0.14;
    const len = size * (0.75 + rng() * 0.42);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.fillStyle = i % 2 === 0 ? lightColor : darkColor;
    ctx.beginPath();
    ctx.ellipse(len * 0.5, 0, len * 0.5, len * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawSeaFanBranch(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  len: number,
  depth: number,
  rng: () => number
): void {
  if (depth <= 0 || len < 3) return;
  const ex = x + Math.cos(angle) * len;
  const ey = y + Math.sin(angle) * len;

  ctx.strokeStyle = depth > 3 ? '#9a542d' : depth > 1 ? '#c86f34' : '#e2984e';
  ctx.lineWidth = Math.max(0.75, depth * 0.68);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(ex, ey);
  ctx.stroke();

  const spread = 0.28 + rng() * 0.16;
  drawSeaFanBranch(ctx, ex, ey, angle - spread, len * (0.72 + rng() * 0.08), depth - 1, rng);
  drawSeaFanBranch(ctx, ex, ey, angle + spread, len * (0.72 + rng() * 0.08), depth - 1, rng);
  if (depth >= 3 && rng() < 0.45) {
    drawSeaFanBranch(ctx, ex, ey, angle + (rng() - 0.5) * 0.18, len * 0.65, depth - 2, rng);
  }
}

function drawBranchingCoral(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  len: number,
  width: number,
  depth: number,
  baseColor: string,
  tipColor: string,
  rng: () => number
): void {
  if (depth <= 0 || len < 4) return;
  const ex = x + Math.cos(angle) * len;
  const ey = y + Math.sin(angle) * len;

  ctx.strokeStyle = depth <= 2 ? tipColor : baseColor;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo((x + ex) * 0.5 + (rng() - 0.5) * 4, (y + ey) * 0.5, ex, ey);
  ctx.stroke();

  if (depth === 1) {
    ctx.fillStyle = tipColor;
    ctx.beginPath();
    ctx.arc(ex, ey, Math.max(1.2, width * 0.58), 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  const branchCount = depth === 4 ? 3 : 2;
  for (let i = 0; i < branchCount; i++) {
    const offset =
      branchCount === 3 ? (i - 1) * 0.42 : (i === 0 ? -1 : 1) * (0.3 + rng() * 0.18);
    drawBranchingCoral(
      ctx,
      ex,
      ey,
      angle + offset,
      len * (0.68 + rng() * 0.1),
      Math.max(1.8, width * 0.66),
      depth - 1,
      baseColor,
      tipColor,
      rng
    );
  }
}

function drawBrainCoralDome(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  baseColor: string,
  ridgeColor: string,
  grooveColor: string,
  seed: number
): void {
  const rng = createSeededRng(seed);
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, Math.PI * 0.92, Math.PI * 2.08);
  ctx.quadraticCurveTo(cx, cy + ry * 0.35, cx - rx, cy);
  ctx.closePath();

  const grad = ctx.createRadialGradient(cx - rx * 0.25, cy - ry * 0.4, rx * 0.1, cx, cy, rx * 1.1);
  grad.addColorStop(0, ridgeColor);
  grad.addColorStop(0.65, baseColor);
  grad.addColorStop(1, grooveColor);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.clip();

  // 구불구불한 뇌산호 홈 패턴
  ctx.strokeStyle = grooveColor;
  ctx.lineWidth = Math.max(1.2, rx * 0.06);
  ctx.lineCap = 'round';
  for (let r = -2; r <= 2; r++) {
    const yBase = cy - ry * 0.25 + r * ry * 0.24;
    ctx.beginPath();
    for (let s = 0; s <= 10; s++) {
      const px = cx - rx + (s / 10) * rx * 2;
      const py = yBase + Math.sin(s * 1.4 + r + rng() * 0.8) * ry * 0.14;
      if (s === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function drawCoralPolypsCluster(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  count: number,
  seed: number,
  stemColor: string,
  tipColor: string,
  bubbleStyle = false
): void {
  const rng = createSeededRng(seed);
  for (let i = 0; i < count; i++) {
    const ang = -Math.PI * 0.96 + (i / Math.max(1, count - 1)) * Math.PI * 0.92 + (rng() - 0.5) * 0.18;
    const dist = 0.28 + rng() * 0.72;
    const tx = cx + Math.cos(ang) * rx * dist;
    const ty = cy + Math.sin(ang) * ry * dist;

    if (bubbleStyle) {
      const br = Math.max(2.6, rx * (0.14 + rng() * 0.12));
      ctx.fillStyle = stemColor;
      ctx.beginPath();
      ctx.arc(tx, ty, br, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = tipColor;
      ctx.beginPath();
      ctx.arc(tx - br * 0.22, ty - br * 0.24, br * 0.64, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.strokeStyle = stemColor;
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * rx * 0.2, cy + ry * 0.15);
      ctx.quadraticCurveTo((cx + tx) * 0.5, (cy + ty) * 0.5 - 4, tx, ty);
      ctx.stroke();

      ctx.fillStyle = tipColor;
      ctx.beginPath();
      ctx.ellipse(tx, ty, 3.8, 2.5, ang + Math.PI * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/* ============================================================================
 * 사실적 모드 오프스크린 3레이어 스케이프 빌더 (Back / Mid / Fore)
 * ========================================================================== */

export function drawThemeScapeBack(
  ctx: CanvasRenderingContext2D,
  bounds: WorldBounds,
  theme: AquascapeTheme,
  palette: SeasonPalette
): void {
  if (theme === 'classic') return;
  if (isExtraAquascapeTheme(theme)) {
    drawExtraThemeScapeBack(ctx, bounds, theme, palette);
    return;
  }
  if (isGalleryAquascapeTheme(theme)) {
    drawGalleryThemeScapeBack(ctx, bounds, theme, palette);
    return;
  }
  const w = bounds.width;
  const h = bounds.height;
  const surf = bounds.waterSurfaceY;
  const sub = bounds.substrateBaseY;
  const depth = Math.max(120, sub - surf);

  if (theme === 'coral') {
    // 좌우 원경 라이브락 암벽
    drawRockPoly(ctx, w * 0.12, sub + 10, w * 0.32, depth * 0.62, 1101, {
      top: '#323648',
      mid: '#202436',
      bot: '#101420',
      ridge: 'rgba(130, 102, 166, 0.18)',
      crack: 'rgba(6, 10, 18, 0.65)',
      porous: true,
    });
    drawRockPoly(ctx, w * 0.86, sub + 10, w * 0.36, depth * 0.72, 1102, {
      top: '#363b4c',
      mid: '#222638',
      bot: '#111522',
      ridge: 'rgba(148, 106, 174, 0.2)',
      crack: 'rgba(6, 10, 18, 0.68)',
      porous: true,
    });
    drawRockPoly(ctx, w * 0.46, sub + 8, w * 0.34, depth * 0.56, 1103, {
      top: '#2b3244',
      mid: '#1b2030',
      bot: '#0d121d',
      ridge: 'rgba(110, 146, 176, 0.15)',
      crack: 'rgba(6, 10, 18, 0.62)',
      porous: true,
    });

    // 중앙-좌측 가느다란 부채산호(Sea Fan)
    const fanRng = createSeededRng(1199);
    drawSeaFanBranch(
      ctx,
      w * 0.37,
      sub - depth * 0.16,
      -Math.PI * 0.54,
      depth * 0.14,
      5,
      fanRng
    );
    drawSeaFanBranch(
      ctx,
      w * 0.38,
      sub - depth * 0.16,
      -Math.PI * 0.42,
      depth * 0.12,
      4,
      fanRng
    );
  } else if (theme === 'wood') {
    // 좌우 정글 실루엣 + 분홍/와인 로탈라 포인트 (상단 빛 창을 위해 중앙 0.24~0.50 개방)
    drawFoliageMound(
      ctx,
      w * 0.08,
      sub + 8,
      w * 0.18,
      depth * 0.72,
      2101,
      '#132b1c',
      '#245432',
      '#4f8c49',
      4.5
    );
    drawFoliageMound(
      ctx,
      w * 0.15,
      sub - depth * 0.18,
      w * 0.11,
      depth * 0.48,
      2102,
      '#4f1d2c',
      '#8b354b',
      '#d87e92',
      4.0
    );
    drawFoliageMound(
      ctx,
      w * 0.72,
      sub + 8,
      w * 0.24,
      depth * 0.76,
      2103,
      '#102819',
      '#215230',
      palette.fernLight,
      4.8
    );
    drawFoliageMound(
      ctx,
      w * 0.92,
      sub + 8,
      w * 0.16,
      depth * 0.68,
      2104,
      '#4a1b2a',
      '#843248',
      '#cf748b',
      4.2
    );
  } else if (theme === 'rock') {
    // 능선 너머 살짝 비치는 수초 포인트
    drawFoliageMound(
      ctx,
      w * 0.24,
      sub - depth * 0.32,
      w * 0.13,
      depth * 0.38,
      3101,
      '#224626',
      '#42843a',
      '#7bc252',
      3.5
    );
    drawFoliageMound(
      ctx,
      w * 0.70,
      sub - depth * 0.3,
      w * 0.14,
      depth * 0.42,
      3102,
      '#4d1f2e',
      '#8e3a4f',
      '#d66f86',
      3.5
    );

    // 좌우로 높고 중앙 V자 협곡을 여는 원경 화산석 봉우리
    drawRockPoly(ctx, w * 0.12, sub + 8, w * 0.30, depth * 0.82, 3110, {
      top: '#38433c',
      mid: '#232c27',
      bot: '#111714',
      ridge: 'rgba(134, 152, 138, 0.18)',
      crack: 'rgba(6, 10, 9, 0.68)',
      mossDark: '#162d18',
      mossMid: '#295629',
      mossLight: '#4e8a3e',
    });
    drawRockPoly(ctx, w * 0.33, sub + 8, w * 0.22, depth * 0.58, 3111, {
      top: '#323c36',
      mid: '#1f2823',
      bot: '#101513',
      ridge: 'rgba(122, 140, 128, 0.16)',
      crack: 'rgba(6, 10, 9, 0.66)',
      mossDark: '#162d18',
      mossMid: '#2a5a2a',
      mossLight: '#549442',
    });
    drawRockPoly(ctx, w * 0.64, sub + 8, w * 0.24, depth * 0.64, 3112, {
      top: '#36413a',
      mid: '#222b26',
      bot: '#111714',
      ridge: 'rgba(130, 148, 136, 0.16)',
      crack: 'rgba(6, 10, 9, 0.66)',
      mossDark: '#162d18',
      mossMid: '#2b5829',
      mossLight: '#569644',
    });
    drawRockPoly(ctx, w * 0.89, sub + 8, w * 0.30, depth * 0.86, 3113, {
      top: '#3b463f',
      mid: '#262f2a',
      bot: '#121815',
      ridge: 'rgba(142, 160, 148, 0.2)',
      crack: 'rgba(6, 10, 9, 0.7)',
      mossDark: '#162d18',
      mossMid: '#2b5829',
      mossLight: '#5ca048',
    });
  } else if (theme === 'planted') {
    // 사진 1 참고: 좌측 적동·와인빛 수초 언덕 + 우측 풍성한 민트·올리브빛 수초 언덕 (중앙 V자 오픈)
    drawFoliageMound(
      ctx,
      w * 0.12,
      sub + 6,
      w * 0.20,
      depth * 0.86,
      4101,
      '#4a1e24',
      '#843c3d',
      '#c8736c',
      4.4
    );
    drawFoliageMound(
      ctx,
      w * 0.30,
      sub + 6,
      w * 0.19,
      depth * 0.72,
      4102,
      '#462426',
      '#7a463d',
      '#bc8473',
      4.0
    );
    drawFoliageMound(
      ctx,
      w * 0.43,
      sub + 6,
      w * 0.12,
      depth * 0.56,
      4103,
      '#1e3a20',
      '#466c36',
      '#849c54',
      3.6
    );
    drawFoliageMound(
      ctx,
      w * 0.64,
      sub + 6,
      w * 0.19,
      depth * 0.74,
      4104,
      '#1c4428',
      '#447d4a',
      '#9bc88b',
      4.2
    );
    drawFoliageMound(
      ctx,
      w * 0.85,
      sub + 6,
      w * 0.23,
      depth * 0.88,
      4105,
      '#1d4026',
      '#406e3f',
      palette.rotalaLeaf,
      4.5
    );
  }
  void h;
}

export function drawThemeScapeMid(
  ctx: CanvasRenderingContext2D,
  bounds: WorldBounds,
  theme: AquascapeTheme,
  palette: SeasonPalette
): void {
  if (theme === 'classic') return;
  if (isExtraAquascapeTheme(theme)) {
    drawExtraThemeScapeMid(ctx, bounds, theme, palette);
    return;
  }
  if (isGalleryAquascapeTheme(theme)) {
    drawGalleryThemeScapeMid(ctx, bounds, theme, palette);
    return;
  }
  const w = bounds.width;
  const sub = bounds.substrateBaseY;
  const depth = Math.max(120, sub - bounds.waterSurfaceY);

  if (theme === 'coral') {
    const rng = createSeededRng(1255);

    // 1. 좌측·중앙 암초 기반
    drawRockPoly(ctx, w * 0.15, sub + 8, w * 0.28, depth * 0.52, 1201, {
      top: '#4a4f5e',
      mid: '#313542',
      bot: '#1a1e28',
      ridge: 'rgba(156, 134, 178, 0.2)',
      crack: 'rgba(8, 12, 20, 0.7)',
      porous: true,
    });
    drawRockPoly(ctx, w * 0.40, sub + 8, w * 0.24, depth * 0.42, 1202, {
      top: '#474e59',
      mid: '#2e343e',
      bot: '#171b23',
      ridge: 'rgba(136, 162, 168, 0.18)',
      crack: 'rgba(8, 12, 20, 0.7)',
      porous: true,
    });

    // 2. 중앙-우측 산호 동굴 아치 (어두운 동굴 내부 + 양쪽 돌기둥 + 상단 브릿지)
    drawRockPoly(ctx, w * 0.57, sub + 8, w * 0.15, depth * 0.54, 1203, {
      top: '#525864',
      mid: '#333842',
      bot: '#171b22',
      ridge: 'rgba(168, 172, 178, 0.18)',
      crack: 'rgba(6, 10, 16, 0.74)',
      porous: true,
    });
    drawRockPoly(ctx, w * 0.73, sub + 8, w * 0.17, depth * 0.58, 1204, {
      top: '#565b68',
      mid: '#363b45',
      bot: '#181c24',
      ridge: 'rgba(176, 172, 176, 0.2)',
      crack: 'rgba(6, 10, 16, 0.76)',
      porous: true,
    });

    // 동굴 어두운 공동
    const caveX = w * 0.645;
    const caveY = getSubstrateY(caveX, bounds) + 4;
    ctx.fillStyle = '#03060d';
    ctx.beginPath();
    ctx.moveTo(caveX - w * 0.068, caveY);
    ctx.quadraticCurveTo(caveX - w * 0.055, caveY - depth * 0.28, caveX, caveY - depth * 0.30);
    ctx.quadraticCurveTo(caveX + w * 0.058, caveY - depth * 0.27, caveX + w * 0.068, caveY);
    ctx.closePath();
    ctx.fill();

    // 동굴 상단 브릿지 아치 바위
    drawRockPoly(ctx, w * 0.64, caveY - depth * 0.22, w * 0.24, depth * 0.24, 1205, {
      top: '#5b606c',
      mid: '#3b404c',
      bot: '#1d212a',
      ridge: 'rgba(182, 178, 186, 0.22)',
      crack: 'rgba(8, 10, 16, 0.72)',
      porous: true,
    });

    // 3. 우측 높은 산호 선반 + 엘크혼 가지산호
    drawRockPoly(ctx, w * 0.87, sub + 8, w * 0.26, depth * 0.56, 1206, {
      top: '#4e525f',
      mid: '#303440',
      bot: '#171a22',
      ridge: 'rgba(164, 148, 168, 0.2)',
      crack: 'rgba(6, 10, 16, 0.72)',
      porous: true,
    });

    // 우측 상단 황금빛-황토 엘크혼 가지산호
    drawBranchingCoral(
      ctx,
      w * 0.85,
      sub - depth * 0.44,
      -Math.PI * 0.5,
      depth * 0.14,
      9,
      4,
      '#9c7432',
      '#d8b668',
      rng
    );
    // 중앙-좌측 노랑-라임 가지산호
    drawBranchingCoral(
      ctx,
      w * 0.52,
      sub - depth * 0.24,
      -Math.PI * 0.5,
      depth * 0.11,
      6.5,
      4,
      '#6d7829',
      '#c6d458',
      rng
    );
    // 핫마젠타 버즈네스트 산호
    drawBranchingCoral(
      ctx,
      w * 0.70,
      sub - depth * 0.48,
      -Math.PI * 0.48,
      depth * 0.08,
      4.5,
      3,
      '#922258',
      '#e4529a',
      rng
    );

    // 4. 동굴 위 흰 콜리플라워 산호 덩어리
    const cauliX = w * 0.57;
    const cauliY = sub - depth * 0.50;
    for (let i = 0; i < 24; i++) {
      const ang = (i / 24) * Math.PI * 2;
      const d = (0.2 + rng() * 0.75) * w * 0.042;
      ctx.fillStyle = i % 3 === 0 ? '#d8d4cc' : i % 3 === 1 ? '#f2efe8' : '#b2aba0';
      ctx.beginPath();
      ctx.arc(cauliX + Math.cos(ang) * d, cauliY + Math.sin(ang) * d * 0.65, 5 + rng() * 6, 0, Math.PI * 2);
      ctx.fill();
    }

    // 5. 좌측 라벤더-살구 컵산호 & 형광 연두 해머산호 & 주황 뇌산호
    drawCoralPolypsCluster(ctx, w * 0.14, sub - depth * 0.46, w * 0.065, depth * 0.08, 16, 1210, '#6e5274', '#d8b2cc', true);
    drawCoralPolypsCluster(ctx, w * 0.34, sub - depth * 0.44, w * 0.055, depth * 0.09, 14, 1211, '#32683a', '#a6f25e', false);
    drawBrainCoralDome(ctx, w * 0.24, sub - depth * 0.24, w * 0.07, depth * 0.11, '#8c442c', '#d8764c', '#4c1e12', 1212);

    // 6. 우측 파스텔 핑크 버블산호 & 벽돌색 뇌산호
    drawCoralPolypsCluster(ctx, w * 0.76, sub - depth * 0.34, w * 0.048, depth * 0.065, 16, 1213, '#8b5e76', '#e8bfd6', true);
    drawBrainCoralDome(ctx, w * 0.87, sub - depth * 0.24, w * 0.052, depth * 0.08, '#7a3c34', '#c0685a', '#3d1915', 1214);

    // 7. 중앙-좌측 대형 초록 판산호 / 카펫 산호 (사진 8 중앙 에메랄드 시그니처)
    const greenDiscX = w * 0.44;
    const greenDiscY = sub - depth * 0.14;
    const gGrad = ctx.createRadialGradient(
      greenDiscX - w * 0.02,
      greenDiscY - depth * 0.04,
      w * 0.015,
      greenDiscX,
      greenDiscY,
      w * 0.085
    );
    gGrad.addColorStop(0, '#96e68a');
    gGrad.addColorStop(0.55, '#52a658');
    gGrad.addColorStop(1, '#255c32');
    ctx.fillStyle = gGrad;
    ctx.beginPath();
    ctx.moveTo(greenDiscX - w * 0.075, greenDiscY);
    ctx.bezierCurveTo(
      greenDiscX - w * 0.08,
      greenDiscY - depth * 0.14,
      greenDiscX + w * 0.08,
      greenDiscY - depth * 0.15,
      greenDiscX + w * 0.078,
      greenDiscY + depth * 0.02
    );
    ctx.bezierCurveTo(
      greenDiscX + w * 0.03,
      greenDiscY + depth * 0.09,
      greenDiscX - w * 0.04,
      greenDiscY + depth * 0.07,
      greenDiscX - w * 0.075,
      greenDiscY
    );
    ctx.closePath();
    ctx.fill();
  } else if (theme === 'wood') {
    const baseLeftY = getSubstrateY(w * 0.28, bounds);
    const baseRightY = getSubstrateY(w * 0.66, bounds);

    // 하부 어두운 동굴 그림자 (통나무 아래 아늑한 은신처)
    ctx.fillStyle = 'rgba(4, 10, 8, 0.72)';
    ctx.beginPath();
    ctx.moveTo(w * 0.30, baseLeftY + 6);
    ctx.quadraticCurveTo(w * 0.46, baseLeftY - depth * 0.28, w * 0.62, baseRightY + 6);
    ctx.closePath();
    ctx.fill();

    // 굵은 메인 통나무 및 뒷가지 아치
    drawWoodLimb(
      ctx,
      w * 0.22,
      baseLeftY - depth * 0.04,
      w * 0.44,
      sub - depth * 0.42,
      w * 0.68,
      sub - depth * 0.56,
      depth * 0.13,
      depth * 0.055,
      '#1e140c',
      '#463120',
      'rgba(128, 98, 68, 0.28)'
    );
    drawWoodLimb(
      ctx,
      w * 0.68,
      baseRightY + 4,
      w * 0.56,
      sub - depth * 0.26,
      w * 0.46,
      sub - depth * 0.34,
      depth * 0.10,
      depth * 0.04,
      '#1a110a',
      '#3c291b',
      'rgba(116, 88, 60, 0.24)'
    );

    // 좌하단·우하단 보조 뿌리 가지
    drawWoodLimb(
      ctx,
      w * 0.36,
      baseLeftY - depth * 0.12,
      w * 0.25,
      baseLeftY - depth * 0.04,
      w * 0.14,
      getSubstrateY(w * 0.14, bounds) + 4,
      depth * 0.06,
      depth * 0.025,
      '#1b120b',
      '#3f2c1d',
      'rgba(120, 92, 64, 0.24)'
    );
    drawWoodLimb(
      ctx,
      w * 0.56,
      sub - depth * 0.08,
      w * 0.64,
      sub - depth * 0.02,
      w * 0.72,
      getSubstrateY(w * 0.72, bounds) + 4,
      depth * 0.045,
      depth * 0.018,
      '#1a110a',
      '#3a2719',
      'rgba(112, 86, 60, 0.22)'
    );

    // 수면 가까이 뻗어 얽히는 가느다란 가지유목 아치 (7개)
    const twigs = [
      [0.44, 0.42, 0.35, 0.62, 0.24, 0.52, 11, 3.5],
      [0.52, 0.46, 0.60, 0.74, 0.45, 0.82, 10, 3.0],
      [0.64, 0.54, 0.73, 0.78, 0.84, 0.68, 12, 3.8],
      [0.62, 0.52, 0.54, 0.76, 0.66, 0.88, 9, 2.8],
      [0.48, 0.44, 0.56, 0.66, 0.75, 0.80, 9, 2.8],
      [0.36, 0.34, 0.30, 0.52, 0.42, 0.64, 8, 2.5],
      [0.70, 0.56, 0.76, 0.68, 0.82, 0.46, 8, 2.5],
    ];
    for (const [x0r, y0r, cxr, cyr, x1r, y1r, ws, we] of twigs) {
      drawWoodLimb(
        ctx,
        w * x0r,
        sub - depth * y0r,
        w * cxr,
        sub - depth * cyr,
        w * x1r,
        sub - depth * y1r,
        ws,
        we,
        '#251910',
        '#563d28',
        'rgba(148, 118, 86, 0.3)'
      );
    }

    // 유목 위 크리스마스 이끼 쿠션 & 클로버형 노치도메 군락
    drawMossCushion(ctx, w * 0.36, sub - depth * 0.28, w * 0.05, 2201, '#19381c', '#357034', '#6ab04c');
    drawMossCushion(ctx, w * 0.52, sub - depth * 0.36, w * 0.055, 2202, '#19381c', '#367434', '#6eb84e');
    drawMossCushion(ctx, w * 0.22, baseLeftY - depth * 0.06, w * 0.042, 2203, '#17341a', '#30662e', '#5ea644');

    // 밝은 연두 클로버(노치도메) 군락
    const cloverRng = createSeededRng(2290);
    for (let i = 0; i < 36; i++) {
      const lx = w * (0.42 + cloverRng() * 0.20);
      const ly = sub - depth * (0.14 + cloverRng() * 0.34);
      ctx.fillStyle = cloverRng() < 0.55 ? '#64b84b' : '#408b36';
      ctx.beginPath();
      ctx.arc(lx, ly, 3 + cloverRng() * 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
    drawLeafRosette(ctx, w * 0.48, sub - depth * 0.34, 15, 7, 2210, palette.fernDark, palette.fernLight);
  } else if (theme === 'rock') {
    // 웅장한 전후 다층 화산석/청룡석 절벽 군락 (중앙 V자 협곡 및 모래길 개방)
    drawRockPoly(ctx, w * 0.08, sub + 8, w * 0.22, depth * 0.74, 3201, {
      top: '#424c44',
      mid: '#29322c',
      bot: '#131916',
      ridge: 'rgba(156, 174, 160, 0.2)',
      crack: 'rgba(6, 10, 9, 0.72)',
      mossDark: '#1a361b',
      mossMid: '#366e32',
      mossLight: '#68ad4b',
    });
    drawRockPoly(ctx, w * 0.25, sub + 8, w * 0.20, depth * 0.54, 3202, {
      top: '#48524a',
      mid: '#2d3630',
      bot: '#151b18',
      ridge: 'rgba(164, 182, 168, 0.22)',
      crack: 'rgba(6, 10, 9, 0.72)',
      mossDark: '#1b381c',
      mossMid: '#3a7436',
      mossLight: '#6fb64f',
    });
    drawRockPoly(ctx, w * 0.57, sub + 8, w * 0.20, depth * 0.52, 3203, {
      top: '#454f47',
      mid: '#2b342e',
      bot: '#141a17',
      ridge: 'rgba(158, 176, 162, 0.2)',
      crack: 'rgba(6, 10, 9, 0.72)',
      mossDark: '#1a361b',
      mossMid: '#387034',
      mossLight: '#6ab04c',
    });
    drawRockPoly(ctx, w * 0.74, sub + 8, w * 0.24, depth * 0.62, 3204, {
      top: '#4c564e',
      mid: '#313a34',
      bot: '#161d1a',
      ridge: 'rgba(170, 188, 174, 0.22)',
      crack: 'rgba(6, 10, 9, 0.74)',
      mossDark: '#1c3b1e',
      mossMid: '#3e7c38',
      mossLight: '#78bf56',
    });
    drawRockPoly(ctx, w * 0.92, sub + 8, w * 0.22, depth * 0.78, 3205, {
      top: '#465048',
      mid: '#2c352f',
      bot: '#141a17',
      ridge: 'rgba(160, 178, 164, 0.2)',
      crack: 'rgba(6, 10, 9, 0.72)',
      mossDark: '#1a361b',
      mossMid: '#397435',
      mossLight: '#6eb44f',
    });

    // 좌하단 바위 사이 어두운 보조 유목 뿌리
    drawWoodLimb(
      ctx,
      w * 0.16,
      sub - depth * 0.18,
      w * 0.20,
      sub - depth * 0.08,
      w * 0.24,
      getSubstrateY(w * 0.24, bounds) + 4,
      depth * 0.055,
      depth * 0.02,
      '#1e140d',
      '#463020',
      'rgba(126, 98, 70, 0.26)'
    );

    // 암석 틈새 아누비아스/부세 로제트 잎
    drawLeafRosette(ctx, w * 0.14, sub - depth * 0.34, 14, 7, 3220, '#215426', '#5cb449');
    drawLeafRosette(ctx, w * 0.28, sub - depth * 0.22, 12, 6, 3221, '#205024', '#56ac45');
    drawLeafRosette(ctx, w * 0.66, sub - depth * 0.26, 13, 6, 3222, '#225828', '#62bc4e');
    drawLeafRosette(ctx, w * 0.84, sub - depth * 0.36, 15, 7, 3223, '#225828', '#66c052');
  } else if (theme === 'planted') {
    // 수초 사이 은은히 비치는 어두운 유목 가지
    drawWoodLimb(
      ctx,
      w * 0.34,
      getSubstrateY(w * 0.34, bounds),
      w * 0.38,
      sub - depth * 0.28,
      w * 0.45,
      sub - depth * 0.44,
      depth * 0.05,
      depth * 0.018,
      '#1c130c',
      '#3f2b1c',
      'rgba(116, 88, 60, 0.24)'
    );
    drawWoodLimb(
      ctx,
      w * 0.72,
      getSubstrateY(w * 0.72, bounds),
      w * 0.76,
      sub - depth * 0.24,
      w * 0.82,
      sub - depth * 0.36,
      depth * 0.045,
      depth * 0.016,
      '#1c130c',
      '#3f2b1c',
      'rgba(116, 88, 60, 0.24)'
    );

    // 핫마젠타·루비 알테난테라 & 피치-브론즈 루드위지아 덤불 (사진 1의 화려한 적색 보석 군락)
    drawFoliageMound(ctx, w * 0.14, sub - depth * 0.16, w * 0.09, depth * 0.34, 4201, '#58122f', '#a61c54', '#ef4488', 4.0);
    drawFoliageMound(ctx, w * 0.26, sub - depth * 0.12, w * 0.10, depth * 0.32, 4202, '#621432', '#b01e58', '#f24c90', 3.8);
    drawFoliageMound(ctx, w * 0.56, sub - depth * 0.18, w * 0.085, depth * 0.30, 4203, '#5c1434', '#ab205b', '#ea4b92', 3.6);
    drawFoliageMound(ctx, w * 0.74, sub - depth * 0.12, w * 0.11, depth * 0.34, 4204, '#5a2b24', '#9e5446', '#dc907a', 4.0);

    // 3개의 짙은 벨벳 이끼 언덕 기둥 (사진 1 시그니처)
    drawFoliageMound(ctx, w * 0.06, sub + 6, w * 0.08, depth * 0.36, 4210, '#132612', '#264f1c', '#4b8232', 4.0);
    drawFoliageMound(ctx, w * 0.51, sub + 6, w * 0.09, depth * 0.44, 4211, '#122411', '#234a1a', '#447a2e', 4.2);
    drawFoliageMound(ctx, w * 0.89, sub + 6, w * 0.085, depth * 0.48, 4212, '#132612', '#264e1b', '#498032', 4.2);

    // 전경 좌우 적동 블릭사 및 로제트 포인트
    drawLeafRosette(ctx, w * 0.36, sub - depth * 0.06, 15, 7, 4220, '#3a5628', palette.fernLight);
    drawLeafRosette(ctx, w * 0.70, sub - depth * 0.06, 16, 7, 4221, '#68382c', '#b46e54');
  }
}

export function drawThemeScapeFore(
  ctx: CanvasRenderingContext2D,
  bounds: WorldBounds,
  theme: AquascapeTheme,
  palette: SeasonPalette
): void {
  if (theme === 'classic') return;
  if (isExtraAquascapeTheme(theme)) {
    drawExtraThemeScapeFore(ctx, bounds, theme, palette);
    return;
  }
  if (isGalleryAquascapeTheme(theme)) {
    drawGalleryThemeScapeFore(ctx, bounds, theme, palette);
    return;
  }
  const w = bounds.width;
  const depth = Math.max(120, bounds.substrateBaseY - bounds.waterSurfaceY);

  if (theme === 'coral') {
    // 1. 전경 산호사 위 테라코타 불가사리 (u = 0.20)
    const starX = w * 0.20;
    const starY = getSubstrateY(starX, bounds) + 5;
    const starR = clamp(w * 0.024, 12, 24);
    ctx.save();
    ctx.translate(starX, starY);
    ctx.scale(1, 0.52);
    ctx.fillStyle = '#c45c36';
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const ang = (i / 10) * Math.PI * 2 - 0.3;
      const r = i % 2 === 0 ? starR : starR * 0.36;
      const px = Math.cos(ang) * r;
      const py = Math.sin(ang) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e89062';
    for (let i = 0; i < 5; i++) {
      const ang = (i / 5) * Math.PI * 2 - 0.3;
      ctx.beginPath();
      ctx.arc(Math.cos(ang) * starR * 0.48, Math.sin(ang) * starR * 0.48, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 2. 연분홍-살구빛 소라 껍데기 (u = 0.29)
    const conchX = w * 0.29;
    const conchY = getSubstrateY(conchX, bounds) + 3;
    const conchRx = clamp(w * 0.025, 13, 25);
    const conchGrad = ctx.createRadialGradient(conchX - 3, conchY - 4, 2, conchX, conchY, conchRx);
    conchGrad.addColorStop(0, '#f2cbc0');
    conchGrad.addColorStop(0.55, '#c48678');
    conchGrad.addColorStop(1, '#58342e');
    ctx.fillStyle = conchGrad;
    ctx.beginPath();
    ctx.ellipse(conchX, conchY, conchRx, conchRx * 0.55, -0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#361614';
    ctx.beginPath();
    ctx.ellipse(conchX + conchRx * 0.28, conchY + 1, conchRx * 0.42, conchRx * 0.22, -0.1, 0, Math.PI * 2);
    ctx.fill();

    // 3. 전경 형광 에메랄드 트라키필리아 산호 (u = 0.56)
    drawBrainCoralDome(
      ctx,
      w * 0.56,
      getSubstrateY(w * 0.56, bounds) + 4,
      clamp(w * 0.036, 18, 36),
      clamp(depth * 0.045, 12, 24),
      '#289e48',
      '#7ef278',
      '#125024',
      1301
    );

    // 4. 전경 민트-라벤더 엘레강스 산호 (u = 0.76)
    drawCoralPolypsCluster(
      ctx,
      w * 0.76,
      getSubstrateY(w * 0.76, bounds) + 3,
      clamp(w * 0.032, 16, 30),
      clamp(depth * 0.04, 10, 20),
      12,
      1302,
      '#4f787e',
      '#a8efe0',
      true
    );
  } else if (theme === 'wood') {
    const rng = createSeededRng(2301);
    const tuftCount = Math.min(360, Math.round(w * 0.32));
    for (let i = 0; i < tuftCount; i++) {
      const u = rng();
      // 중앙-우측(0.50~0.62)에 소량의 밝은 자연 자갈 틈을 살짝 남김
      if (u > 0.50 && u < 0.62 && rng() < 0.72) continue;
      const x = u * w;
      const y = getSubstrateY(x, bounds) + rng() * 14 - 2;
      const r = 2.2 + rng() * 2.8;
      ctx.fillStyle =
        rng() < 0.45 ? '#3e7830' : rng() < 0.78 ? '#285220' : '#65a244';
      ctx.beginPath();
      ctx.ellipse(x, y, r * 1.2, r * 0.7, (rng() - 0.5) * 0.8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (theme === 'rock') {
    // 중앙 모래길(0.22..0.56)은 비워두고 좌우 기슭에만 작은 이끼 돌과 자갈을 깔아줌
    const rng = createSeededRng(3301);
    const spots = [0.06, 0.13, 0.19, 0.58, 0.65, 0.75, 0.86, 0.94];
    for (let i = 0; i < spots.length; i++) {
      const x = spots[i] * w;
      const y = getSubstrateY(x, bounds) + 3;
      drawMossCushion(ctx, x, y, clamp(w * 0.025, 10, 22), 3310 + i, '#183018', '#33642e', '#5ca042');
    }
    for (let i = 0; i < 65; i++) {
      const u = i % 2 === 0 ? rng() * 0.21 : 0.57 + rng() * 0.43;
      const px = u * w;
      const py = getSubstrateY(px, bounds) + 2 + rng() * 10;
      ctx.fillStyle = rng() < 0.5 ? 'rgba(72, 78, 72, 0.72)' : 'rgba(54, 86, 46, 0.68)';
      ctx.beginPath();
      ctx.ellipse(px, py, 3 + rng() * 4, 2 + rng() * 2.5, (rng() - 0.5) * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (theme === 'planted') {
    // 화사한 연두빛 몬테카를로/큐바펄 전경 융단
    const rng = createSeededRng(4301);
    const leafCount = Math.min(540, Math.round(w * 0.48));
    for (let i = 0; i < leafCount; i++) {
      const x = rng() * w;
      const y = getSubstrateY(x, bounds) - 2 + rng() * 16;
      const r = 1.9 + rng() * 2.6;
      const pick = rng();
      ctx.fillStyle =
        pick < 0.38
          ? '#82c846'
          : pick < 0.74
            ? '#5a9e34'
            : pick < 0.92
              ? '#346a22'
              : '#a2de60';
      ctx.beginPath();
      ctx.ellipse(x, y, r * 1.15, r * 0.72, (rng() - 0.5) * 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
    // 좌우 끝 붉은 블릭사·로제트 포인트
    drawLeafRosette(ctx, w * 0.05, getSubstrateY(w * 0.05, bounds) + 2, 16, 7, 4310, '#6c3428', '#b9644b');
    drawLeafRosette(ctx, w * 0.94, getSubstrateY(w * 0.94, bounds) + 2, 16, 7, 4311, '#68382c', palette.rotalaLeaf);
  }
}

/* ============================================================================
 * 픽셀 모드 테마 팔레트 및 저해상도 캔버스 헬퍼
 * ========================================================================== */

export function getPixelThemePalette(
  theme: AquascapeTheme,
  palette: SeasonPalette
): {
  waterBands: [string, string, string, string];
  sandBands: [string, string, string];
} {
  if (isExtraAquascapeTheme(theme)) {
    return getExtraPixelThemePalette(theme);
  }
  if (isGalleryAquascapeTheme(theme)) {
    return getGalleryPixelThemePalette(theme);
  }
  if (theme === 'coral') {
    return {
      waterBands: ['#081d34', '#051224', '#030a16', '#01050c'],
      sandBands: ['#d8d0bc', '#b0a894', '#726a58'],
    };
  }
  if (theme === 'wood') {
    return {
      waterBands: ['#0d2e28', '#081f1b', '#041210', '#020808'],
      sandBands: ['#4c4433', '#342f23', '#1e1b14'],
    };
  }
  if (theme === 'rock') {
    return {
      waterBands: ['#0a1c26', '#06121a', '#030a0f', '#020508'],
      sandBands: ['#bda882', '#907d5c', '#584b36'],
    };
  }
  if (theme === 'planted') {
    return {
      waterBands: ['#0a1c1e', '#061214', '#030a0c', '#010507'],
      sandBands: ['#4d742c', '#364d21', '#202218'],
    };
  }
  return {
    waterBands: palette.pixelPalette.waterBands,
    sandBands: palette.pixelPalette.sandBands,
  };
}

export function drawPixelThemeBackdrop(
  ctx: CanvasRenderingContext2D,
  lowW: number,
  lowH: number,
  surfacePx: number,
  sandPx: number,
  theme: AquascapeTheme
): void {
  if (theme === 'classic') return;
  if (isExtraAquascapeTheme(theme)) {
    drawExtraPixelThemeBackdrop(ctx, lowW, lowH, surfacePx, sandPx, theme);
    return;
  }
  if (isGalleryAquascapeTheme(theme)) {
    drawGalleryPixelThemeBackdrop(ctx, lowW, lowH, surfacePx, sandPx, theme);
    return;
  }
  const depth = Math.max(20, sandPx - surfacePx);

  if (theme === 'coral') {
    // 좌우 암초 및 동굴 실루엣
    ctx.fillStyle = '#242938';
    ctx.fillRect(0, sandPx - Math.round(depth * 0.48), Math.round(lowW * 0.26), Math.round(depth * 0.54));
    ctx.fillRect(Math.round(lowW * 0.72), sandPx - Math.round(depth * 0.56), Math.round(lowW * 0.28), Math.round(depth * 0.62));
    ctx.fillRect(Math.round(lowW * 0.38), sandPx - Math.round(depth * 0.36), Math.round(lowW * 0.36), Math.round(depth * 0.4));
    // 동굴 아치 공백
    ctx.fillStyle = '#02060e';
    ctx.fillRect(Math.round(lowW * 0.60), sandPx - Math.round(depth * 0.24), Math.round(lowW * 0.09), Math.round(depth * 0.26));
    // 다채로운 산호 실루엣 포인트
    ctx.fillStyle = '#d8b668';
    ctx.fillRect(Math.round(lowW * 0.84), sandPx - Math.round(depth * 0.64), 3, 12);
    ctx.fillRect(Math.round(lowW * 0.82), sandPx - Math.round(depth * 0.60), 7, 3);
    ctx.fillStyle = '#58b45c';
    ctx.fillRect(Math.round(lowW * 0.40), sandPx - Math.round(depth * 0.18), Math.round(lowW * 0.1), 8);
    ctx.fillStyle = '#eae6de';
    ctx.fillRect(Math.round(lowW * 0.54), sandPx - Math.round(depth * 0.52), 10, 6);
    ctx.fillStyle = '#c87038';
    ctx.fillRect(Math.round(lowW * 0.34), sandPx - Math.round(depth * 0.48), 5, 9);
    ctx.fillStyle = '#e0609a';
    ctx.fillRect(Math.round(lowW * 0.69), sandPx - Math.round(depth * 0.54), 5, 5);
  } else if (theme === 'wood') {
    // 좌상단 빛 창
    ctx.fillStyle = 'rgba(130, 184, 170, 0.22)';
    ctx.fillRect(Math.round(lowW * 0.24), surfacePx + 2, Math.round(lowW * 0.24), Math.round(depth * 0.45));
    // 유목 아치 & 가지
    ctx.fillStyle = '#382618';
    ctx.fillRect(Math.round(lowW * 0.26), sandPx - Math.round(depth * 0.25), Math.round(lowW * 0.36), Math.round(depth * 0.22));
    ctx.fillRect(Math.round(lowW * 0.44), sandPx - Math.round(depth * 0.52), Math.round(lowW * 0.24), 4);
    ctx.fillRect(Math.round(lowW * 0.62), sandPx - Math.round(depth * 0.66), Math.round(lowW * 0.16), 3);
    // 이끼와 좌우 핑크 수초
    ctx.fillStyle = '#387234';
    ctx.fillRect(Math.round(lowW * 0.35), sandPx - Math.round(depth * 0.30), 12, 4);
    ctx.fillStyle = '#9e4458';
    ctx.fillRect(0, sandPx - Math.round(depth * 0.58), Math.round(lowW * 0.14), Math.round(depth * 0.45));
    ctx.fillRect(Math.round(lowW * 0.86), sandPx - Math.round(depth * 0.56), Math.round(lowW * 0.14), Math.round(depth * 0.45));
  } else if (theme === 'rock') {
    // 좌우 바위 봉우리 & 중앙 협곡 오픈
    ctx.fillStyle = '#252f29';
    ctx.fillRect(0, sandPx - Math.round(depth * 0.78), Math.round(lowW * 0.18), Math.round(depth * 0.84));
    ctx.fillRect(Math.round(lowW * 0.16), sandPx - Math.round(depth * 0.54), Math.round(lowW * 0.18), Math.round(depth * 0.60));
    ctx.fillRect(Math.round(lowW * 0.54), sandPx - Math.round(depth * 0.56), Math.round(lowW * 0.20), Math.round(depth * 0.62));
    ctx.fillRect(Math.round(lowW * 0.74), sandPx - Math.round(depth * 0.80), Math.round(lowW * 0.26), Math.round(depth * 0.86));
    // 능선 이끼
    ctx.fillStyle = '#4c8e3e';
    ctx.fillRect(Math.round(lowW * 0.18), sandPx - Math.round(depth * 0.55), 10, 3);
    ctx.fillRect(Math.round(lowW * 0.72), sandPx - Math.round(depth * 0.62), 12, 3);
  } else if (theme === 'planted') {
    // 좌측 붉은-와인 언덕 & 우측 민트 언덕
    ctx.fillStyle = '#783438';
    ctx.fillRect(0, sandPx - Math.round(depth * 0.78), Math.round(lowW * 0.38), Math.round(depth * 0.82));
    ctx.fillStyle = '#589c6a';
    ctx.fillRect(Math.round(lowW * 0.56), sandPx - Math.round(depth * 0.78), Math.round(lowW * 0.44), Math.round(depth * 0.82));
    // 마젠타 수초 포인트 & 이끼 기둥
    ctx.fillStyle = '#c82e6e';
    ctx.fillRect(Math.round(lowW * 0.12), sandPx - Math.round(depth * 0.44), 14, 14);
    ctx.fillRect(Math.round(lowW * 0.52), sandPx - Math.round(depth * 0.40), 10, 10);
    ctx.fillStyle = '#224a1a';
    ctx.fillRect(Math.round(lowW * 0.47), sandPx - Math.round(depth * 0.42), 12, Math.round(depth * 0.44));
    ctx.fillRect(Math.round(lowW * 0.85), sandPx - Math.round(depth * 0.46), 12, Math.round(depth * 0.48));
  }
  void lowH;
}

export function drawPixelThemeSandOverlay(
  ctx: CanvasRenderingContext2D,
  lowW: number,
  sandH: number,
  getSandLocalY: (x: number) => number,
  theme: AquascapeTheme
): void {
  if (theme === 'classic') return;
  if (isExtraAquascapeTheme(theme)) {
    drawExtraPixelThemeSandOverlay(ctx, lowW, sandH, getSandLocalY, theme);
    return;
  }
  if (isGalleryAquascapeTheme(theme)) {
    drawGalleryPixelThemeSandOverlay(ctx, lowW, sandH, getSandLocalY, theme);
    return;
  }
  const rng = createSeededRng(7331);
  if (theme === 'coral') {
    // 불가사리 & 전경 초록 산호 픽셀 포인트
    const sx = Math.round(lowW * 0.20);
    const sy = getSandLocalY(sx) + 2;
    ctx.fillStyle = '#d4683a';
    ctx.fillRect(sx - 1, sy, 3, 1);
    ctx.fillRect(sx, sy - 1, 1, 3);
    const gx = Math.round(lowW * 0.56);
    const gy = getSandLocalY(gx) + 1;
    ctx.fillStyle = '#4ad468';
    ctx.fillRect(gx - 3, gy, 6, 2);
  } else if (theme === 'planted') {
    for (let x = 0; x < lowW; x++) {
      const sy = getSandLocalY(x);
      ctx.fillStyle = rng() < 0.5 ? '#7ac644' : '#4a8e2c';
      ctx.fillRect(x, Math.max(0, sy - 1), 1, 2);
      if (sy + 2 < sandH && rng() < 0.45) {
        ctx.fillStyle = '#366820';
        ctx.fillRect(x, sy + 1, 1, 1);
      }
    }
  } else if (theme === 'wood') {
    for (let x = 0; x < lowW; x++) {
      const u = x / Math.max(1, lowW);
      if (u > 0.50 && u < 0.62) continue;
      const sy = getSandLocalY(x);
      if (rng() < 0.72) {
        ctx.fillStyle = rng() < 0.4 ? '#5c9c40' : '#2d5822';
        ctx.fillRect(x, Math.max(0, sy - 1), 1, 2);
      }
    }
  } else if (theme === 'rock') {
    for (let x = 0; x < lowW; x++) {
      const u = x / Math.max(1, lowW);
      if (u > 0.20 && u < 0.58) continue;
      const sy = getSandLocalY(x);
      if (rng() < 0.55) {
        ctx.fillStyle = rng() < 0.5 ? '#3c6e32' : '#48504a';
        ctx.fillRect(x, Math.max(0, sy - 1), 1, 2);
      }
    }
  }
}
