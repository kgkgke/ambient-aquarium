import { getSubstrateY } from '../engine/layoutSystem';
import { clamp, createSeededRng } from '../engine/math';
import type {
  AquascapeTheme,
  SeasonPalette,
  WorldBounds,
} from '../types/aquarium';
import type {
  ThemeSubstrateColors,
  ThemeWaterColors,
} from './aquascapeDraw';

export type GalleryAquascapeTheme =
  | 'neonCoral'
  | 'deepReef'
  | 'neonRock'
  | 'iwagumi'
  | 'reedStream'
  | 'paludarium';

export function isGalleryAquascapeTheme(
  theme: AquascapeTheme
): theme is GalleryAquascapeTheme {
  return (
    theme === 'neonCoral' ||
    theme === 'deepReef' ||
    theme === 'neonRock' ||
    theme === 'iwagumi' ||
    theme === 'reedStream' ||
    theme === 'paludarium'
  );
}

/* ============================================================================
 * 1. 물 색상 · 바닥재 색상 · 분위기 조명 (shadowBlur / ctx.filter 0건)
 * ========================================================================== */

export function getGalleryThemeWaterColors(
  theme: GalleryAquascapeTheme
): ThemeWaterColors {
  if (theme === 'neonCoral') {
    return {
      waterTop: '#05060a',
      waterMid: '#030407',
      waterDeep: '#020204',
      waterBottom: '#010102',
      topGlowRgb: [195, 224, 248],
    };
  }
  if (theme === 'deepReef') {
    return {
      waterTop: '#04102a',
      waterMid: '#030a1c',
      waterDeep: '#020612',
      waterBottom: '#010308',
      topGlowRgb: [56, 128, 224],
    };
  }
  if (theme === 'neonRock') {
    return {
      waterTop: '#082086',
      waterMid: '#061662',
      waterDeep: '#040d42',
      waterBottom: '#020726',
      topGlowRgb: [96, 140, 255],
    };
  }
  if (theme === 'iwagumi') {
    return {
      waterTop: '#060a08',
      waterMid: '#040706',
      waterDeep: '#020403',
      waterBottom: '#010202',
      topGlowRgb: [204, 232, 212],
    };
  }
  if (theme === 'reedStream') {
    return {
      waterTop: '#cdd8d4',
      waterMid: '#98b0a6',
      waterDeep: '#4c6b54',
      waterBottom: '#1c301c',
      topGlowRgb: [236, 248, 240],
    };
  }
  // paludarium
  return {
    waterTop: '#126444',
    waterMid: '#0a422d',
    waterDeep: '#052418',
    waterBottom: '#02100a',
    topGlowRgb: [122, 232, 178],
  };
}

export function getGalleryThemeSubstrateColors(
  theme: GalleryAquascapeTheme
): ThemeSubstrateColors {
  if (theme === 'neonCoral') {
    return {
      sandBack: '#eae4d4',
      sandTop: '#d8d0be',
      sandMid: '#afa694',
      sandDeep: '#70685a',
      sandBottom: '#3c362e',
      sandRim: 'rgba(255, 250, 236, 0.36)',
      grainLightRgb: 'rgba(255, 250, 236,',
      grainDarkRgb: 'rgba(72, 66, 56,',
      pebbleLight: 'rgba(218, 210, 194, 0.62)',
      pebbleDark: 'rgba(136, 128, 114, 0.66)',
    };
  }
  if (theme === 'deepReef') {
    return {
      sandBack: '#111c2c',
      sandTop: '#1c2c42',
      sandMid: '#121e2e',
      sandDeep: '#0a121c',
      sandBottom: '#050910',
      sandRim: 'rgba(98, 172, 242, 0.24)',
      grainLightRgb: 'rgba(84, 132, 184,',
      grainDarkRgb: 'rgba(6, 10, 18,',
      pebbleLight: 'rgba(52, 84, 122, 0.56)',
      pebbleDark: 'rgba(20, 32, 52, 0.68)',
    };
  }
  if (theme === 'neonRock') {
    return {
      sandBack: '#364068',
      sandTop: '#6a78a4',
      sandMid: '#4c5882',
      sandDeep: '#2a3254',
      sandBottom: '#181d34',
      sandRim: 'rgba(168, 188, 255, 0.34)',
      grainLightRgb: 'rgba(184, 198, 242,',
      grainDarkRgb: 'rgba(28, 34, 62,',
      pebbleLight: 'rgba(154, 172, 224, 0.65)',
      pebbleDark: 'rgba(86, 94, 146, 0.72)',
    };
  }
  if (theme === 'iwagumi') {
    return {
      sandBack: '#141812',
      sandTop: '#1f241a',
      sandMid: '#141812',
      sandDeep: '#0c0e0a',
      sandBottom: '#070806',
      sandRim: 'rgba(128, 232, 64, 0.32)',
      grainLightRgb: 'rgba(92, 112, 74,',
      grainDarkRgb: 'rgba(6, 8, 5,',
      pebbleLight: 'rgba(54, 66, 48, 0.56)',
      pebbleDark: 'rgba(22, 28, 20, 0.68)',
    };
  }
  if (theme === 'reedStream') {
    return {
      sandBack: '#1a2618',
      sandTop: '#283820',
      sandMid: '#1a2616',
      sandDeep: '#111a0f',
      sandBottom: '#090f08',
      sandRim: 'rgba(146, 220, 96, 0.32)',
      grainLightRgb: 'rgba(112, 138, 92,',
      grainDarkRgb: 'rgba(12, 18, 10,',
      pebbleLight: 'rgba(72, 92, 64, 0.58)',
      pebbleDark: 'rgba(32, 42, 28, 0.68)',
    };
  }
  // paludarium
  return {
    sandBack: '#7c7864',
    sandTop: '#cbbda0',
    sandMid: '#a6987c',
    sandDeep: '#70644e',
    sandBottom: '#3c3428',
    sandRim: 'rgba(228, 238, 196, 0.32)',
    grainLightRgb: 'rgba(232, 220, 188,',
    grainDarkRgb: 'rgba(58, 50, 38,',
    pebbleLight: 'rgba(146, 152, 134, 0.62)',
    pebbleDark: 'rgba(64, 72, 60, 0.68)',
  };
}

export function drawGalleryThemeBackdropAtmosphere(
  ctx: CanvasRenderingContext2D,
  bounds: WorldBounds,
  theme: GalleryAquascapeTheme
): void {
  const w = bounds.width;
  const h = bounds.height;
  const surf = bounds.waterSurfaceY;
  const depth = Math.max(120, h - surf);

  if (theme === 'neonCoral') {
    const glow = ctx.createRadialGradient(
      w * 0.52,
      surf + depth * 0.14,
      14,
      w * 0.52,
      surf + depth * 0.42,
      Math.max(w, h) * 0.48
    );
    glow.addColorStop(0, 'rgba(182, 212, 248, 0.12)');
    glow.addColorStop(0.55, 'rgba(72, 96, 148, 0.05)');
    glow.addColorStop(1, 'rgba(2, 4, 8, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, surf, w, h - surf);
  } else if (theme === 'deepReef') {
    const beam = ctx.createRadialGradient(
      w * 0.54,
      surf + depth * 0.08,
      16,
      w * 0.52,
      surf + depth * 0.36,
      Math.max(w, h) * 0.52
    );
    beam.addColorStop(0, 'rgba(36, 114, 226, 0.24)');
    beam.addColorStop(0.55, 'rgba(18, 62, 152, 0.10)');
    beam.addColorStop(1, 'rgba(2, 8, 20, 0)');
    ctx.fillStyle = beam;
    ctx.fillRect(0, surf, w, h - surf);
  } else if (theme === 'neonRock') {
    const blueGlow = ctx.createRadialGradient(
      w * 0.48,
      surf + depth * 0.12,
      18,
      w * 0.5,
      surf + depth * 0.42,
      Math.max(w, h) * 0.56
    );
    blueGlow.addColorStop(0, 'rgba(72, 116, 255, 0.26)');
    blueGlow.addColorStop(0.5, 'rgba(164, 72, 255, 0.12)');
    blueGlow.addColorStop(1, 'rgba(4, 12, 48, 0)');
    ctx.fillStyle = blueGlow;
    ctx.fillRect(0, surf, w, h - surf);
  } else if (theme === 'iwagumi') {
    const valleySheen = ctx.createRadialGradient(
      w * 0.5,
      surf + depth * 0.62,
      16,
      w * 0.5,
      surf + depth * 0.72,
      Math.max(w, h) * 0.45
    );
    valleySheen.addColorStop(0, 'rgba(116, 212, 92, 0.14)');
    valleySheen.addColorStop(0.6, 'rgba(46, 112, 54, 0.05)');
    valleySheen.addColorStop(1, 'rgba(2, 4, 3, 0)');
    ctx.fillStyle = valleySheen;
    ctx.fillRect(0, surf, w, h - surf);
  } else if (theme === 'reedStream') {
    const airGlow = ctx.createRadialGradient(
      w * 0.68,
      surf + depth * 0.16,
      18,
      w * 0.6,
      surf + depth * 0.34,
      Math.max(w, h) * 0.58
    );
    airGlow.addColorStop(0, 'rgba(240, 248, 244, 0.34)');
    airGlow.addColorStop(0.55, 'rgba(182, 212, 198, 0.14)');
    airGlow.addColorStop(1, 'rgba(42, 76, 52, 0)');
    ctx.fillStyle = airGlow;
    ctx.fillRect(0, surf, w, h - surf);
  } else if (theme === 'paludarium') {
    // 중앙 뿌리굴 사이로 스며드는 황홀한 에메랄드 빛줄기 포털
    const caveLight = ctx.createRadialGradient(
      w * 0.5,
      surf + depth * 0.72,
      12,
      w * 0.5,
      surf + depth * 0.64,
      Math.max(w, h) * 0.38
    );
    caveLight.addColorStop(0, 'rgba(74, 232, 148, 0.34)');
    caveLight.addColorStop(0.55, 'rgba(32, 152, 94, 0.14)');
    caveLight.addColorStop(1, 'rgba(4, 28, 18, 0)');
    ctx.fillStyle = caveLight;
    ctx.fillRect(0, surf, w, h - surf);
  }
}

/* ============================================================================
 * 2. 전용 조경 프리미티브 헬퍼 (shadowBlur / ctx.filter 0건)
 * ========================================================================== */

function drawGalleryRock(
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
    veinColor?: string;
    porous?: boolean;
  },
  tilt = 0
): void {
  const rng = createSeededRng(seed);
  const rx = w * 0.5;
  ctx.save();
  ctx.translate(cx, baseY);
  ctx.rotate(tilt);

  const pts: Array<[number, number]> = [
    [-rx * 0.96, h * 0.05],
    [-rx * 0.84, -h * (0.34 + rng() * 0.12)],
    [-rx * 0.52, -h * (0.76 + rng() * 0.14)],
    [-rx * 0.1, -h * (0.96 + rng() * 0.08)],
    [rx * 0.3, -h * (0.86 + rng() * 0.12)],
    [rx * 0.7, -h * (0.52 + rng() * 0.14)],
    [rx * 0.94, h * 0.05],
  ];

  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    ctx.lineTo(pts[i][0], pts[i][1]);
  }
  ctx.closePath();

  const grad = ctx.createLinearGradient(-rx * 0.35, -h, rx * 0.4, 0);
  grad.addColorStop(0, colors.top);
  grad.addColorStop(0.55, colors.mid);
  grad.addColorStop(1, colors.bot);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.clip();

  // 단층 능선 하이라이트
  ctx.fillStyle = colors.ridge;
  for (let i = 0; i < 4; i++) {
    const sx = -rx * 0.5 + i * rx * 0.34;
    const sy = -h * (0.84 - i * 0.12);
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + rx * 0.28, sy + h * 0.22);
    ctx.lineTo(sx + rx * 0.1, sy + h * 0.62);
    ctx.lineTo(sx - rx * 0.12, sy + h * 0.36);
    ctx.closePath();
    ctx.fill();
  }

  // 세이류석 백색 석영 맥 또는 깊은 암석 균열
  if (colors.veinColor) {
    ctx.strokeStyle = colors.veinColor;
    ctx.lineWidth = Math.max(1.1, w * 0.014);
    ctx.lineCap = 'round';
    for (let v = 0; v < 3; v++) {
      const vx = -rx * 0.5 + v * rx * 0.36;
      const vy = -h * (0.72 - v * 0.15);
      ctx.beginPath();
      ctx.moveTo(vx, vy);
      ctx.lineTo(vx + rx * 0.26, vy + h * 0.28);
      ctx.lineTo(vx + rx * 0.38, vy + h * 0.54);
      ctx.stroke();
    }
  }

  ctx.strokeStyle = colors.crack;
  ctx.lineWidth = Math.max(1.2, w * 0.016);
  ctx.lineCap = 'round';
  for (let c = 0; c < 4; c++) {
    const x0 = (rng() - 0.5) * rx * 1.1;
    const y0 = -h * (0.35 + rng() * 0.45);
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x0 + (rng() - 0.3) * rx * 0.4, y0 + h * 0.2);
    ctx.lineTo(x0 + (rng() - 0.2) * rx * 0.55, y0 + h * 0.42);
    ctx.stroke();
  }

  if (colors.porous) {
    const poreCount = Math.min(110, Math.round((w * h) / 95));
    for (let p = 0; p < poreCount; p++) {
      const px = (rng() - 0.5) * w * 0.92;
      const py = -rng() * h * 0.92;
      const pr = 1.0 + rng() * 2.4;
      ctx.fillStyle =
        rng() < 0.62 ? colors.crack : 'rgba(224, 188, 206, 0.18)';
      ctx.beginPath();
      ctx.ellipse(px, py, pr * 1.25, pr * 0.8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

function drawZoanthidDome(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  polypCount: number,
  seed: number,
  ringColor: string,
  centerColor: string,
  baseColor: string
): void {
  const rng = createSeededRng(seed);
  ctx.fillStyle = baseColor;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();

  for (let i = 0; i < polypCount; i++) {
    const a = rng() * Math.PI * 2;
    const d = Math.sqrt(rng()) * 0.84;
    const px = cx + Math.cos(a) * rx * d;
    const py = cy + Math.sin(a) * ry * d;
    const pr = clamp(Math.min(rx, ry) * (0.16 + rng() * 0.12), 2.5, 9);

    ctx.fillStyle = ringColor;
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = centerColor;
    ctx.beginPath();
    ctx.arc(px, py, pr * 0.44, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawNeonAnemone(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  width: number,
  height: number,
  count: number,
  seed: number,
  stemColor: string,
  tipColor: string
): void {
  const rng = createSeededRng(seed);
  ctx.fillStyle = stemColor;
  ctx.beginPath();
  ctx.ellipse(cx, baseY - height * 0.14, width * 0.28, height * 0.2, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    const t = count > 1 ? i / (count - 1) - 0.5 : 0;
    const ang = -Math.PI * 0.5 + t * 1.45 + (rng() - 0.5) * 0.2;
    const len = height * (0.68 + rng() * 0.42);
    const tx = cx + Math.cos(ang) * width * 0.48;
    const ty = baseY - height * 0.18 + Math.sin(ang) * len;

    ctx.strokeStyle = stemColor;
    ctx.lineWidth = Math.max(1.8, width * 0.045);
    ctx.beginPath();
    ctx.moveTo(cx + t * width * 0.2, baseY - height * 0.1);
    ctx.quadraticCurveTo(
      cx + t * width * 0.35,
      baseY - len * 0.55,
      tx,
      ty
    );
    ctx.stroke();

    ctx.fillStyle = tipColor;
    ctx.beginPath();
    ctx.arc(tx, ty, Math.max(2, width * 0.045), 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawGalleryAntlerCoral(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  len: number,
  thickness: number,
  depth: number,
  darkColor: string,
  tipColor: string,
  rng: () => number
): void {
  const ex = x + Math.cos(angle) * len;
  const ey = y + Math.sin(angle) * len;

  const grad = ctx.createLinearGradient(x, y, ex, ey);
  grad.addColorStop(0, darkColor);
  grad.addColorStop(1, tipColor);
  ctx.strokeStyle = grad;
  ctx.lineWidth = thickness;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(
    (x + ex) * 0.5 + (rng() - 0.5) * len * 0.18,
    (y + ey) * 0.5,
    ex,
    ey
  );
  ctx.stroke();

  if (depth <= 0) {
    ctx.fillStyle = tipColor;
    ctx.beginPath();
    ctx.arc(ex, ey, Math.max(1.8, thickness * 0.58), 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  const branchCount = 2;
  for (let i = 0; i < branchCount; i++) {
    const spread = (i === 0 ? -0.45 : 0.45) + (rng() - 0.5) * 0.24;
    drawGalleryAntlerCoral(
      ctx,
      ex,
      ey,
      angle + spread,
      len * (0.72 + rng() * 0.12),
      thickness * 0.72,
      depth - 1,
      darkColor,
      tipColor,
      rng
    );
  }
}

function drawTubeSponge(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  w: number,
  h: number,
  tilt: number,
  darkBody: string,
  litEdge: string
): void {
  ctx.save();
  ctx.translate(x, baseY);
  ctx.rotate(tilt);

  const bodyGrad = ctx.createLinearGradient(-w * 0.5, -h, w * 0.5, 0);
  bodyGrad.addColorStop(0, darkBody);
  bodyGrad.addColorStop(0.65, litEdge);
  bodyGrad.addColorStop(1, '#101d28');

  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(-w * 0.54, 4);
  ctx.quadraticCurveTo(-w * 0.48, -h * 0.5, -w * 0.42, -h);
  ctx.lineTo(w * 0.42, -h);
  ctx.quadraticCurveTo(w * 0.48, -h * 0.5, w * 0.54, 4);
  ctx.closePath();
  ctx.fill();

  // 스펀지 가로 결 & 구멍
  ctx.strokeStyle = 'rgba(12, 26, 40, 0.35)';
  ctx.lineWidth = Math.max(0.8, w * 0.08);
  for (let i = 1; i <= 5; i++) {
    const py = -h * (i / 6);
    ctx.beginPath();
    ctx.arc(0, py, w * 0.32, 0.2, Math.PI - 0.2);
    ctx.stroke();
  }

  // 상단 빈 튜브 구멍 림
  ctx.fillStyle = '#050c14';
  ctx.beginPath();
  ctx.ellipse(0, -h, w * 0.42, w * 0.18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = litEdge;
  ctx.lineWidth = Math.max(1.2, w * 0.11);
  ctx.stroke();

  ctx.restore();
}

function drawLayeredSlateSlab(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  w: number,
  h: number,
  seed: number,
  topCol: string,
  warmCrevice: string,
  deepShadow: string,
  tilt = 0
): void {
  const rng = createSeededRng(seed);
  ctx.save();
  ctx.translate(cx, baseY);
  ctx.rotate(tilt);

  const rx = w * 0.5;
  ctx.beginPath();
  ctx.moveTo(-rx, 0);
  ctx.lineTo(-rx * (0.9 + rng() * 0.08), -h * 0.68);
  ctx.lineTo(-rx * 0.35, -h * (0.94 + rng() * 0.06));
  ctx.lineTo(rx * 0.48, -h * (0.86 + rng() * 0.08));
  ctx.lineTo(rx * (0.94 + rng() * 0.06), -h * 0.42);
  ctx.lineTo(rx * 0.88, h * 0.1);
  ctx.closePath();

  const grad = ctx.createLinearGradient(0, -h, 0, h * 0.1);
  grad.addColorStop(0, topCol);
  grad.addColorStop(0.36, '#505b92');
  grad.addColorStop(0.68, warmCrevice);
  grad.addColorStop(1, deepShadow);
  ctx.fillStyle = grad;
  ctx.fill();

  // 계단형 얇은 판상 선
  ctx.strokeStyle = 'rgba(208, 222, 255, 0.34)';
  ctx.lineWidth = Math.max(1, h * 0.05);
  ctx.beginPath();
  ctx.moveTo(-rx * 0.84, -h * 0.52);
  ctx.quadraticCurveTo(0, -h * 0.68, rx * 0.82, -h * 0.35);
  ctx.stroke();

  ctx.restore();
}

function drawCurvedMossPatch(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  seed: number,
  darkCol: string,
  midCol: string,
  brightCol: string
): void {
  const rng = createSeededRng(seed);
  ctx.fillStyle = darkCol;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();

  const count = Math.max(14, Math.round((rx * ry) / 14));
  for (let i = 0; i < count; i++) {
    const a = rng() * Math.PI * 2;
    const d = Math.sqrt(rng());
    const px = cx + Math.cos(a) * rx * 0.88 * d;
    const py = cy + Math.sin(a) * ry * 0.82 * d - ry * 0.12;
    const r = Math.max(1.5, rx * (0.14 + rng() * 0.14));
    ctx.fillStyle = py < cy && rng() > 0.32 ? brightCol : midCol;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

/* ============================================================================
 * 3. 사실적 모드 3레이어 스케이프 (Back / Mid / Fore)
 * ========================================================================== */

export function drawGalleryThemeScapeBack(
  ctx: CanvasRenderingContext2D,
  bounds: WorldBounds,
  theme: GalleryAquascapeTheme,
  _palette: SeasonPalette
): void {
  const w = bounds.width;
  const surf = bounds.waterSurfaceY;
  const sub = bounds.substrateBaseY;
  const depth = Math.max(120, sub - surf);

  if (theme === 'neonCoral') {
    const rng = createSeededRng(6101);
    // 뒤쪽 분홍·자주빛 라이브락 산호 능선 + 부드러운 산호/해부채 실루엣
    drawGalleryAntlerCoral(ctx, w * 0.14, sub - depth * 0.24, -Math.PI * 0.56, depth * 0.12, 5, 3, '#c87248', '#f2a46c', rng);
    drawGalleryAntlerCoral(ctx, w * 0.51, sub - depth * 0.42, -Math.PI * 0.5, depth * 0.14, 7.5, 4, '#b88c52', '#f2d48c', rng);
    drawGalleryAntlerCoral(ctx, w * 0.9, sub - depth * 0.36, -Math.PI * 0.45, depth * 0.11, 5, 3, '#98489c', '#df88ea', rng);

    const reefMounds: Array<[number, number, number]> = [
      [0.24, 0.3, 0.48],
      [0.48, 0.26, 0.52],
      [0.72, 0.28, 0.46],
    ];
    for (let i = 0; i < reefMounds.length; i++) {
      const [u, wr, hr] = reefMounds[i];
      drawGalleryRock(ctx, w * u, sub + 8, w * wr, depth * hr, 6110 + i, {
        top: '#9c4e66',
        mid: '#683044',
        bot: '#301420',
        ridge: 'rgba(218, 134, 162, 0.24)',
        crack: 'rgba(20, 8, 14, 0.68)',
        porous: true,
      });
    }
  } else if (theme === 'deepReef') {
    const rng = createSeededRng(6201);
    // 깊은 바다 뒤쪽 에메랄드·청록 사슴뿔 산호 실루엣
    drawGalleryAntlerCoral(ctx, w * 0.15, sub - depth * 0.4, -Math.PI * 0.52, depth * 0.19, 10, 4, '#143c38', '#429a82', rng);
    drawGalleryAntlerCoral(ctx, w * 0.46, sub - depth * 0.34, -Math.PI * 0.48, depth * 0.14, 7.5, 4, '#142a46', '#386ea8', rng);
    drawGalleryAntlerCoral(ctx, w * 0.8, sub - depth * 0.42, -Math.PI * 0.44, depth * 0.17, 9, 4, '#163c36', '#3c8e78', rng);

    drawGalleryRock(ctx, w * 0.22, sub + 10, w * 0.36, depth * 0.52, 6210, {
      top: '#243c54',
      mid: '#152436',
      bot: '#09101a',
      ridge: 'rgba(84, 136, 186, 0.18)',
      crack: 'rgba(3, 6, 12, 0.72)',
      porous: true,
    });
    drawGalleryRock(ctx, w * 0.74, sub + 10, w * 0.4, depth * 0.48, 6211, {
      top: '#223a4e',
      mid: '#142232',
      bot: '#080e18',
      ridge: 'rgba(72, 132, 168, 0.16)',
      crack: 'rgba(3, 6, 12, 0.72)',
      porous: true,
    });
  } else if (theme === 'neonRock') {
    const rng = createSeededRng(6301);
    // 좌측 깊은 청록-블루 넓은 잎 수초
    ctx.fillStyle = '#1b5064';
    for (let i = 0; i < 9; i++) {
      const lx = w * (0.04 + i * 0.022);
      const lh = depth * (0.58 + (i % 3) * 0.12);
      ctx.beginPath();
      ctx.ellipse(lx, sub - lh * 0.46, clamp(w * 0.016, 6, 15), lh * 0.52, (i - 4) * 0.05, 0, Math.PI * 2);
      ctx.fill();
    }

    // 좌중간 형광 보라·마젠타 화려한 덤불
    drawCurvedMossPatch(ctx, w * 0.39, sub - depth * 0.42, w * 0.09, depth * 0.24, 6310, '#5a128e', '#c628e0', '#ff6eff');
    drawCurvedMossPatch(ctx, w * 0.44, sub - depth * 0.36, w * 0.07, depth * 0.18, 6311, '#781494', '#df32e4', '#ff88ff');

    // 우중간 핫핑크 팁 카봄바 수초
    for (let i = 0; i < 8; i++) {
      const sx = w * (0.57 + i * 0.024);
      const sh = depth * (0.38 + rng() * 0.24);
      ctx.strokeStyle = '#184266';
      ctx.lineWidth = clamp(w * 0.004, 1.4, 3);
      ctx.beginPath();
      ctx.moveTo(sx, sub);
      ctx.lineTo(sx + (rng() - 0.5) * 14, sub - sh);
      ctx.stroke();

      ctx.fillStyle = '#ff2a96';
      ctx.beginPath();
      ctx.ellipse(sx, sub - sh, clamp(w * 0.02, 7, 16), clamp(depth * 0.045, 8, 22), 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 우측 끝 청록색 깃털 수초
    for (let i = 0; i < 5; i++) {
      const rx = w * (0.86 + i * 0.025);
      const rh = depth * (0.56 + (i % 2) * 0.14);
      ctx.strokeStyle = '#1c6c94';
      ctx.lineWidth = clamp(w * 0.006, 2, 4.5);
      ctx.beginPath();
      ctx.moveTo(rx, sub);
      ctx.lineTo(rx, sub - rh);
      ctx.stroke();
      ctx.strokeStyle = '#48b8dc';
      ctx.lineWidth = 1.4;
      for (let t = 0.2; t <= 0.95; t += 0.14) {
        const ty = sub - rh * t;
        ctx.beginPath();
        ctx.moveTo(rx - clamp(w * 0.025, 10, 22), ty - 3);
        ctx.lineTo(rx + clamp(w * 0.025, 10, 22), ty - 3);
        ctx.stroke();
      }
    }
  } else if (theme === 'iwagumi') {
    // 짙은 검은 수조 배경 아래 V자 골짜기를 이루는 찬란한 에메랄드 잔디 언덕
    const hillGrad = ctx.createLinearGradient(0, sub - depth * 0.5, 0, sub + 16);
    hillGrad.addColorStop(0, '#88ea34');
    hillGrad.addColorStop(0.45, '#4cc21e');
    hillGrad.addColorStop(1, '#1d560c');

    ctx.fillStyle = hillGrad;
    ctx.beginPath();
    ctx.moveTo(-4, sub + 20);
    ctx.lineTo(-4, sub - depth * 0.36);
    ctx.quadraticCurveTo(w * 0.16, sub - depth * 0.44, w * 0.32, sub - depth * 0.28);
    ctx.quadraticCurveTo(w * 0.47, sub - depth * 0.15, w * 0.62, sub - depth * 0.28);
    ctx.quadraticCurveTo(w * 0.82, sub - depth * 0.48, w + 4, sub - depth * 0.42);
    ctx.lineTo(w + 4, sub + 20);
    ctx.closePath();
    ctx.fill();
  } else if (theme === 'reedStream') {
    // 좌측에서 수면까지 휘어져 우측으로 흐르는 긴 발리스네리아 리본 물풀 물결
    const rng = createSeededRng(6501);
    for (let i = 0; i < 42; i++) {
      const startX = w * (-0.02 + (i / 41) * 0.56);
      const startY = getSubstrateY(clamp(startX, 0, w), bounds) + 4;
      const reachRight = startX + w * (0.28 + rng() * 0.36);
      const topY = surf + 2 + rng() * depth * 0.18;

      ctx.strokeStyle =
        i % 3 === 0 ? '#78dc48' : i % 3 === 1 ? '#4ca62c' : '#2c6c1e';
      ctx.lineWidth = clamp(w * (0.005 + rng() * 0.004), 2.2, 5.5);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.bezierCurveTo(
        startX + w * 0.08,
        sub - depth * 0.48,
        startX + w * 0.24,
        surf + depth * 0.06,
        reachRight,
        topY
      );
      ctx.stroke();
    }

    // 우측 먼 쪽 부드러운 햇빛 풀숲 실루엣
    for (let j = 0; j < 28; j++) {
      const rx = w * (0.64 + (j / 27) * 0.35);
      const ry = getSubstrateY(rx, bounds) + 4;
      const rh = depth * (0.4 + rng() * 0.24);
      ctx.strokeStyle = rng() < 0.5 ? '#3c7a2a' : '#64a842';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.quadraticCurveTo(rx + 8, ry - rh * 0.5, rx + 16, ry - rh);
      ctx.stroke();
    }
  } else if (theme === 'paludarium') {
    // 상단 수면 라인에 걸친 진홍색·에메랄드 열대 팔루다리움 상부 잎 + 후경 수초 실루엣
    const topLeaves: Array<[number, string, number]> = [
      [0.24, '#a61c3c', 18],
      [0.3, '#c8244a', 22],
      [0.37, '#e04264', 18],
      [0.52, '#2d7a28', 24],
      [0.64, '#b82246', 20],
      [0.74, '#368a2e', 24],
    ];
    for (const [u, col, size] of topLeaves) {
      const lx = w * u;
      const ly = surf + 4;
      ctx.fillStyle = col;
      for (let k = -2; k <= 2; k++) {
        ctx.save();
        ctx.translate(lx + k * size * 0.35, ly);
        ctx.rotate(k * 0.28);
        ctx.beginPath();
        ctx.ellipse(0, -size * 0.35, size * 0.28, size * 0.72, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // 좌우 양쪽 은은한 에메랄드 물풀 커튼
    for (let side of [-1, 1]) {
      for (let i = 0; i < 12; i++) {
        const bx = side < 0 ? w * (0.02 + i * 0.02) : w * (0.76 + i * 0.02);
        const by = getSubstrateY(bx, bounds);
        ctx.strokeStyle = i % 2 === 0 ? '#185c36' : '#2a8448';
        ctx.lineWidth = clamp(w * 0.006, 2.2, 5);
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.quadraticCurveTo(bx - side * 12, by - depth * 0.45, bx + side * 6, surf + depth * 0.16);
        ctx.stroke();
      }
    }
  }
}

export function drawGalleryThemeScapeMid(
  ctx: CanvasRenderingContext2D,
  bounds: WorldBounds,
  theme: GalleryAquascapeTheme,
  _palette: SeasonPalette
): void {
  const w = bounds.width;
  const surf = bounds.waterSurfaceY;
  const sub = bounds.substrateBaseY;
  const depth = Math.max(120, sub - surf);

  if (theme === 'neonCoral') {
    // 형형색색 형광 산호 군체들
    drawZoanthidDome(ctx, w * 0.09, sub - depth * 0.22, w * 0.075, depth * 0.2, 34, 6130, '#ff1c8a', '#52ff52', '#3a0d26');
    drawZoanthidDome(ctx, w * 0.24, sub - depth * 0.18, w * 0.055, depth * 0.11, 18, 6131, '#ff2644', '#2e0914', '#4d0e1a');
    drawZoanthidDome(ctx, w * 0.53, sub - depth * 0.25, w * 0.06, depth * 0.13, 22, 6132, '#ff8e1c', '#ffe248', '#56220a');
    drawZoanthidDome(ctx, w * 0.74, sub - depth * 0.2, w * 0.065, depth * 0.13, 24, 6133, '#a422ff', '#16f2dc', '#2c0b46');

    drawNeonAnemone(ctx, w * 0.7, sub - depth * 0.12, w * 0.09, depth * 0.16, 16, 6135, '#df480e', '#ff9836');
    drawZoanthidDome(ctx, w * 0.91, sub - depth * 0.24, w * 0.08, depth * 0.24, 36, 6136, '#8424ff', '#ff4898', '#1a1230');
    drawNeonAnemone(ctx, w * 0.9, sub - depth * 0.34, w * 0.07, depth * 0.14, 14, 6137, '#e65a18', '#ffae42');
  } else if (theme === 'deepReef') {
    // 1. 좌중간 속이 빈 수직 튜브 스펀지 군락 (사진 2 시그니처)
    const cx = w * 0.31;
    const baseY = getSubstrateY(cx, bounds) + 4;
    const tubes: Array<[number, number, number, number]> = [
      [-w * 0.06, 0.028, 0.22, -0.06],
      [-w * 0.02, 0.032, 0.29, -0.02],
      [w * 0.022, 0.034, 0.34, 0.02],
      [w * 0.06, 0.026, 0.24, 0.07],
    ];
    for (const [dx, wr, hr, tilt] of tubes) {
      drawTubeSponge(ctx, cx + dx, baseY, clamp(w * wr, 10, 26), depth * hr, tilt, '#223c52', '#5286a4');
    }

    // 2. 중앙 블루 스포트라이트 받는 가지산호 스파이어
    const rng = createSeededRng(6230);
    drawGalleryAntlerCoral(ctx, w * 0.52, sub - depth * 0.14, -Math.PI * 0.5, depth * 0.14, 8, 4, '#2a4a6e', '#7eb8ea', rng);

    // 3. 계단식 청록·코발트 컵 산호들
    const cups: Array<[number, number, string, string]> = [
      [0.16, 0.08, '#1e5c5e', '#58c4b4'],
      [0.5, 0.09, '#225882', '#6ab8ea'],
      [0.68, 0.1, '#1e6864', '#64d6c2'],
      [0.84, 0.11, '#1c4e56', '#4aa8a4'],
    ];
    for (const [u, rxRatio, fillCol, rimCol] of cups) {
      const px = w * u;
      const py = getSubstrateY(px, bounds) - depth * 0.04;
      ctx.fillStyle = fillCol;
      ctx.beginPath();
      ctx.ellipse(px, py, w * rxRatio, depth * 0.055, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = rimCol;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(px, py - 2, w * rxRatio * 0.92, Math.PI * 0.92, Math.PI * 2.08);
      ctx.stroke();
    }
  } else if (theme === 'neonRock') {
    // 1. 중앙 겹겹이 쌓인 납작한 판상 암석 아치 (보라빛 윗면 + 따뜻한 앰버빛 암석 틈새)
    const cy = getSubstrateY(w * 0.45, bounds);
    drawLayeredSlateSlab(ctx, w * 0.34, cy - depth * 0.06, w * 0.2, depth * 0.24, 6340, '#8694d4', '#7c5638', '#221c34', -0.04);
    drawLayeredSlateSlab(ctx, w * 0.56, cy - depth * 0.08, w * 0.24, depth * 0.26, 6341, '#98a6e4', '#b87e42', '#261e38', 0.03);
    drawLayeredSlateSlab(ctx, w * 0.42, cy - depth * 0.2, w * 0.28, depth * 0.16, 6342, '#a8b6f2', '#c88e4c', '#2c223c', -0.02);
    drawLayeredSlateSlab(ctx, w * 0.54, cy - depth * 0.31, w * 0.14, depth * 0.1, 6343, '#dce4ff', '#8e6c4a', '#302642', 0.06);

    // 2. 우측 둥글둥글한 알록달록 화강암 강돌
    drawGalleryRock(ctx, w * 0.87, getSubstrateY(w * 0.87, bounds) + 4, clamp(w * 0.18, 62, 175), depth * 0.3, 6345, {
      top: '#98a4d2',
      mid: '#64709e',
      bot: '#2c3252',
      ridge: 'rgba(202, 214, 255, 0.26)',
      crack: 'rgba(24, 28, 48, 0.62)',
      porous: true,
    });
  } else if (theme === 'iwagumi') {
    // 1. 좌측 안쪽으로 기울어진 날카로운 세이류 주석
    const leftX = w * 0.22;
    drawGalleryRock(ctx, leftX, getSubstrateY(leftX, bounds) + 4, clamp(w * 0.22, 82, 220), depth * 0.44, 6420, {
      top: '#6f8486',
      mid: '#3e4f52',
      bot: '#182224',
      ridge: 'rgba(182, 206, 204, 0.24)',
      crack: 'rgba(8, 12, 12, 0.72)',
      veinColor: 'rgba(204, 222, 218, 0.42)',
    }, 0.22);

    // 2. 우측 대표 오야이시 대각선 거석 (시그니처 실루엣)
    const rightX = w * 0.72;
    drawGalleryRock(ctx, rightX, getSubstrateY(rightX, bounds) + 6, clamp(w * 0.26, 98, 255), depth * 0.52, 6421, {
      top: '#788e90',
      mid: '#445659',
      bot: '#192325',
      ridge: 'rgba(192, 214, 212, 0.26)',
      crack: 'rgba(8, 12, 12, 0.72)',
      veinColor: 'rgba(212, 230, 226, 0.46)',
    }, 0.36);

    // 3. 우측 보조 바위 & 중앙 계곡 받침석
    drawGalleryRock(ctx, w * 0.85, getSubstrateY(w * 0.85, bounds) + 6, clamp(w * 0.16, 62, 160), depth * 0.28, 6422, {
      top: '#687e80',
      mid: '#3a4a4d',
      bot: '#151e20',
      ridge: 'rgba(176, 198, 196, 0.2)',
      crack: 'rgba(8, 12, 12, 0.72)',
      veinColor: 'rgba(196, 216, 212, 0.38)',
    }, -0.18);
    drawGalleryRock(ctx, w * 0.41, getSubstrateY(w * 0.41, bounds) - depth * 0.04, clamp(w * 0.14, 52, 130), depth * 0.18, 6423, {
      top: '#6c8284',
      mid: '#3e4e51',
      bot: '#172022',
      ridge: 'rgba(176, 198, 196, 0.2)',
      crack: 'rgba(8, 12, 12, 0.7)',
    }, -0.35);
  } else if (theme === 'reedStream') {
    // 검은 다공성 용암석 + 그 위를 포근히 덮은 동글동글 초록 이끼 쿠션들 (사진 5 시그니처)
    const rx = w * 0.36;
    const ry = getSubstrateY(rx, bounds) + 4;
    drawGalleryRock(ctx, rx, ry, clamp(w * 0.28, 105, 270), depth * 0.38, 6520, {
      top: '#323a3a',
      mid: '#1b2020',
      bot: '#0b0e0e',
      ridge: 'rgba(116, 132, 128, 0.16)',
      crack: 'rgba(4, 6, 6, 0.78)',
      porous: true,
    }, -0.08);
    drawGalleryRock(ctx, w * 0.74, getSubstrateY(w * 0.74, bounds) + 4, clamp(w * 0.16, 60, 150), depth * 0.18, 6521, {
      top: '#2c3434',
      mid: '#171b1b',
      bot: '#090c0c',
      ridge: 'rgba(98, 114, 110, 0.14)',
      crack: 'rgba(4, 6, 6, 0.76)',
      porous: true,
    }, 0.1);

    // 둥근 벨벳 초록 이끼 뭉치 (Riccia/Moss cushions)
    drawCurvedMossPatch(ctx, w * 0.34, ry - depth * 0.3, w * 0.075, depth * 0.12, 6530, '#225418', '#4e9c2c', '#98e252');
    drawCurvedMossPatch(ctx, w * 0.43, ry - depth * 0.22, w * 0.065, depth * 0.1, 6531, '#225418', '#4a942c', '#8cdc4e');
    drawCurvedMossPatch(ctx, w * 0.26, ry - depth * 0.14, w * 0.055, depth * 0.09, 6532, '#1c4814', '#408426', '#7bc842');
    drawCurvedMossPatch(ctx, w * 0.72, getSubstrateY(w * 0.72, bounds) - depth * 0.1, w * 0.05, depth * 0.065, 6533, '#225418', '#4a942c', '#82cc4c');
  } else if (theme === 'paludarium') {
    // 1. 양쪽에서 쏟아져 중앙 아치 동굴을 여는 거대한 열대 뿌리 유목 아치 (사진 7 시그니처)
    const caveTopY = surf + depth * 0.34;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const drawRootBranch = (
      x0: number,
      y0: number,
      cx1: number,
      cy1: number,
      cx2: number,
      cy2: number,
      x1: number,
      y1: number,
      wStart: number,
      wEnd: number
    ) => {
      const steps = 10;
      ctx.beginPath();
      const leftSide: Array<[number, number]> = [];
      const rightSide: Array<[number, number]> = [];
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const omt = 1 - t;
        const px =
          omt * omt * omt * x0 +
          3 * omt * omt * t * cx1 +
          3 * omt * t * t * cx2 +
          t * t * t * x1;
        const py =
          omt * omt * omt * y0 +
          3 * omt * omt * t * cy1 +
          3 * omt * t * t * cy2 +
          t * t * t * y1;
        const dx =
          3 * omt * omt * (cx1 - x0) +
          6 * omt * t * (cx2 - cx1) +
          3 * t * t * (x1 - cx2);
        const dy =
          3 * omt * omt * (cy1 - y0) +
          6 * omt * t * (cy2 - cy1) +
          3 * t * t * (y1 - cy2);
        const len = Math.max(1, Math.hypot(dx, dy));
        const nx = -dy / len;
        const ny = dx / len;
        const hw = (wStart + (wEnd - wStart) * t) * 0.5;
        leftSide.push([px + nx * hw, py + ny * hw]);
        rightSide.push([px - nx * hw, py - ny * hw]);
      }
      ctx.moveTo(leftSide[0][0], leftSide[0][1]);
      for (let i = 1; i < leftSide.length; i++) ctx.lineTo(leftSide[i][0], leftSide[i][1]);
      for (let i = rightSide.length - 1; i >= 0; i--) ctx.lineTo(rightSide[i][0], rightSide[i][1]);
      ctx.closePath();

      const g = ctx.createLinearGradient(x0, y0, x1, y1);
      g.addColorStop(0, '#442b18');
      g.addColorStop(0.5, '#2b1b0e');
      g.addColorStop(1, '#180e07');
      ctx.fillStyle = g;
      ctx.fill();
    };

    // 좌측 굵은 뿌리 줄기 -> 좌측 모서리 및 중앙 브릿지
    drawRootBranch(w * 0.28, surf - 4, w * 0.25, surf + depth * 0.24, w * 0.14, surf + depth * 0.62, w * 0.04, sub + 4, w * 0.09, w * 0.025);
    drawRootBranch(w * 0.3, surf + depth * 0.08, w * 0.38, caveTopY - 8, w * 0.54, caveTopY + 8, w * 0.66, caveTopY + depth * 0.06, w * 0.065, w * 0.03);
    // 우측 굵은 뿌리 줄기 -> 우측 모서리 및 하단
    drawRootBranch(w * 0.71, surf - 4, w * 0.72, surf + depth * 0.28, w * 0.84, surf + depth * 0.6, w * 0.96, sub + 4, w * 0.095, w * 0.03);
    drawRootBranch(w * 0.68, surf + depth * 0.12, w * 0.56, caveTopY - 12, w * 0.44, caveTopY + depth * 0.08, w * 0.34, caveTopY + depth * 0.16, w * 0.055, w * 0.025);
    ctx.restore();

    // 2. 유목 위 아래로 드리워진 에메랄드 트라이던트 자바펀 덩굴
    drawCurvedMossPatch(ctx, w * 0.42, caveTopY + depth * 0.02, w * 0.13, depth * 0.12, 6630, '#164614', '#328220', '#70ce36');
    drawCurvedMossPatch(ctx, w * 0.64, caveTopY + depth * 0.06, w * 0.14, depth * 0.14, 6631, '#164614', '#388e22', '#7cd83e');
    drawCurvedMossPatch(ctx, w * 0.22, surf + depth * 0.24, w * 0.1, depth * 0.12, 6632, '#143c12', '#2b761c', '#5cb632');

    // 3. 타이거 로터스 (청동-루비 포인트, 사진 6 오마주) & 동굴 아래 이끼 낀 강돌
    drawCurvedMossPatch(ctx, w * 0.24, sub - depth * 0.16, w * 0.055, depth * 0.08, 6635, '#581c18', '#98362c', '#c85848');
    drawGalleryRock(ctx, w * 0.14, getSubstrateY(w * 0.14, bounds) + 4, w * 0.14, depth * 0.16, 6640, {
      top: '#525b58',
      mid: '#343b38',
      bot: '#1a1f1d',
      ridge: 'rgba(148, 162, 152, 0.18)',
      crack: 'rgba(8, 12, 10, 0.68)',
    });
    drawGalleryRock(ctx, w * 0.36, getSubstrateY(w * 0.36, bounds) + 4, w * 0.12, depth * 0.13, 6641, {
      top: '#565e5b',
      mid: '#363c3a',
      bot: '#1b201e',
      ridge: 'rgba(148, 162, 152, 0.18)',
      crack: 'rgba(8, 12, 10, 0.68)',
    });
    drawGalleryRock(ctx, w * 0.66, getSubstrateY(w * 0.66, bounds) + 4, w * 0.14, depth * 0.14, 6642, {
      top: '#525a57',
      mid: '#343a38',
      bot: '#1a1f1d',
      ridge: 'rgba(148, 162, 152, 0.18)',
      crack: 'rgba(8, 12, 10, 0.68)',
    });
  }
}

export function drawGalleryThemeScapeFore(
  ctx: CanvasRenderingContext2D,
  bounds: WorldBounds,
  theme: GalleryAquascapeTheme,
  _palette: SeasonPalette
): void {
  const w = bounds.width;
  const sub = bounds.substrateBaseY;
  const depth = Math.max(120, sub - bounds.waterSurfaceY);

  if (theme === 'neonCoral') {
    // 전경 흰 산호사 위 선명한 트리다크나 블루 조개, 핫핑크·라임·골드 산호
    const clamX = w * 0.3;
    const clamY = getSubstrateY(clamX, bounds) + 2;
    const clamR = clamp(w * 0.034, 16, 36);
    ctx.fillStyle = '#383430';
    ctx.beginPath();
    ctx.ellipse(clamX, clamY, clamR, clamR * 0.56, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1876f2';
    ctx.beginPath();
    ctx.ellipse(clamX, clamY - 2, clamR * 0.82, clamR * 0.38, -0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#48dcff';
    ctx.beginPath();
    ctx.ellipse(clamX, clamY - 2, clamR * 0.48, clamR * 0.18, -0.08, 0, Math.PI * 2);
    ctx.fill();

    drawNeonAnemone(ctx, w * 0.44, getSubstrateY(w * 0.44, bounds) + 3, w * 0.075, depth * 0.14, 15, 6160, '#d81658', '#ff4c88');
    const rng = createSeededRng(6161);
    drawGalleryAntlerCoral(ctx, w * 0.55, getSubstrateY(w * 0.55, bounds) + 4, -Math.PI * 0.5, depth * 0.11, 5.5, 3, '#4c9418', '#a6ea3c', rng);
    drawNeonAnemone(ctx, w * 0.77, getSubstrateY(w * 0.77, bounds) + 3, w * 0.09, depth * 0.15, 16, 6162, '#c87c12', '#ffcb42');
  } else if (theme === 'deepReef') {
    // 깊은 바다 바닥 희미한 산호 림 포인트
    const rng = createSeededRng(6260);
    for (let i = 0; i < 24; i++) {
      const px = rng() * w;
      const py = getSubstrateY(px, bounds) + 2 + rng() * 12;
      ctx.fillStyle = rng() < 0.5 ? 'rgba(64, 132, 206, 0.32)' : 'rgba(18, 32, 54, 0.65)';
      ctx.beginPath();
      ctx.ellipse(px, py, 2 + rng() * 3, 1.2 + rng() * 1.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (theme === 'neonRock') {
    // 1. LED 블루 조명을 받은 알록달록 둥근 파스텔 강자갈 바닥 (사진 3 시그니처)
    const rng = createSeededRng(6370);
    const pebbleColors = ['#9cb4ec', '#d4d0e8', '#e6c2b8', '#6874a4', '#b894d8', '#74829c'];
    const count = Math.min(260, Math.round(w * 0.28));
    for (let i = 0; i < count; i++) {
      const px = rng() * w;
      const py = getSubstrateY(px, bounds) - 1 + rng() * 16;
      const rx = 2.6 + rng() * 4.2;
      const ry = rx * (0.58 + rng() * 0.24);
      ctx.fillStyle = pebbleColors[Math.floor(rng() * pebbleColors.length)];
      ctx.beginPath();
      ctx.ellipse(px, py, rx, ry, (rng() - 0.5) * 0.9, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. 바닥 위 형광 자주-마젠타 소형 포인트 덤불
    drawCurvedMossPatch(ctx, w * 0.56, getSubstrateY(w * 0.56, bounds) + 2, w * 0.05, depth * 0.08, 6375, '#78148c', '#d828d8', '#ff70ff');
    drawCurvedMossPatch(ctx, w * 0.43, getSubstrateY(w * 0.43, bounds) + 1, w * 0.036, depth * 0.06, 6376, '#701278', '#c820a8', '#ff54cc');
  } else if (theme === 'iwagumi') {
    // 1. 전경 짙고 눈부신 네온 에메랄드 카페트 잔디 (HC 쿠바/몬테카를로)
    const rng = createSeededRng(6470);
    const count = Math.min(520, Math.round(w * 0.52));
    for (let i = 0; i < count; i++) {
      const px = rng() * w;
      const py = getSubstrateY(px, bounds) - 5 + rng() * 15;
      const r = 1.8 + rng() * 2.8;
      const pick = rng();
      ctx.fillStyle =
        pick < 0.36 ? '#8ef240' : pick < 0.72 ? '#56cc20' : '#2d8214';
      ctx.beginPath();
      ctx.ellipse(px, py, r * 1.18, r * 0.74, (rng() - 0.5) * 1.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. 잔디 카펫 위에 단정히 놓인 전경 세이류 포인트 돌
    drawGalleryRock(ctx, w * 0.22, getSubstrateY(w * 0.22, bounds) + 5, clamp(w * 0.14, 54, 138), depth * 0.18, 6475, {
      top: '#7c9294',
      mid: '#4a5c5f',
      bot: '#1b2628',
      ridge: 'rgba(196, 218, 216, 0.26)',
      crack: 'rgba(8, 12, 12, 0.7)',
      veinColor: 'rgba(218, 234, 230, 0.46)',
    }, 0.08);
    drawGalleryRock(ctx, w * 0.46, getSubstrateY(w * 0.46, bounds) + 4, clamp(w * 0.12, 46, 120), depth * 0.15, 6476, {
      top: '#768c8e',
      mid: '#445457',
      bot: '#192224',
      ridge: 'rgba(192, 214, 212, 0.24)',
      crack: 'rgba(8, 12, 12, 0.7)',
    }, -0.14);
  } else if (theme === 'reedStream') {
    // 계곡 강바닥 촘촘한 실잔디 & 이끼 다발
    const rng = createSeededRng(6570);
    const count = Math.min(260, Math.round(w * 0.32));
    for (let i = 0; i < count; i++) {
      const gx = rng() * w;
      const gy = getSubstrateY(gx, bounds) + 3;
      const gh = 6 + rng() * 11;
      ctx.strokeStyle = rng() < 0.45 ? '#7ed446' : '#3a7c22';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx + (rng() - 0.35) * 6, gy - gh);
      ctx.stroke();
    }
  } else if (theme === 'paludarium') {
    // 1. 전경 강돌 사이 선명한 이끼 뭉치 & 어두운 잔자갈
    const rng = createSeededRng(6670);
    for (let i = 0; i < 36; i++) {
      const px = rng() * w;
      const py = getSubstrateY(px, bounds) + 1 + rng() * 14;
      const r = 1.6 + rng() * 2.8;
      ctx.fillStyle = rng() < 0.48 ? '#4c5450' : '#2a302d';
      ctx.beginPath();
      ctx.ellipse(px, py, r * 1.25, r * 0.75, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    drawCurvedMossPatch(ctx, w * 0.2, getSubstrateY(w * 0.2, bounds) + 2, w * 0.036, depth * 0.04, 6675, '#1a4c16', '#3c8e26', '#7ad43c');
    drawCurvedMossPatch(ctx, w * 0.74, getSubstrateY(w * 0.74, bounds) + 2, w * 0.04, depth * 0.045, 6676, '#1a4c16', '#3c8e26', '#7ad43c');
  }
}

/* ============================================================================
 * 4. 픽셀 모드 테마 팔레트 & 저해상도 렌더링
 * ========================================================================== */

export function getGalleryPixelThemePalette(theme: GalleryAquascapeTheme): {
  waterBands: [string, string, string, string];
  sandBands: [string, string, string];
} {
  if (theme === 'neonCoral') {
    return {
      waterBands: ['#05060a', '#030407', '#020204', '#010102'],
      sandBands: ['#e6dfd0', '#b8b09c', '#746c5c'],
    };
  }
  if (theme === 'deepReef') {
    return {
      waterBands: ['#04102a', '#030a1c', '#020612', '#010308'],
      sandBands: ['#1c2c42', '#121e2e', '#080e18'],
    };
  }
  if (theme === 'neonRock') {
    return {
      waterBands: ['#082086', '#061662', '#040d42', '#020726'],
      sandBands: ['#8494c8', '#525e8c', '#2a3254'],
    };
  }
  if (theme === 'iwagumi') {
    return {
      waterBands: ['#060a08', '#040706', '#020403', '#010202'],
      sandBands: ['#4fc820', '#2d7c14', '#141812'],
    };
  }
  if (theme === 'reedStream') {
    return {
      waterBands: ['#cdd8d4', '#98b0a6', '#4c6b54', '#1c301c'],
      sandBands: ['#3c6828', '#22341b', '#101a0d'],
    };
  }
  // paludarium
  return {
    waterBands: ['#126444', '#0a422d', '#052418', '#02100a'],
    sandBands: ['#cbbda0', '#96886c', '#524838'],
  };
}

export function drawGalleryPixelThemeBackdrop(
  ctx: CanvasRenderingContext2D,
  lowW: number,
  _lowH: number,
  surfacePx: number,
  sandPx: number,
  theme: GalleryAquascapeTheme
): void {
  const depth = Math.max(20, sandPx - surfacePx);

  if (theme === 'neonCoral') {
    ctx.fillStyle = '#683044';
    ctx.fillRect(Math.round(lowW * 0.16), sandPx - Math.round(depth * 0.42), Math.round(lowW * 0.64), Math.round(depth * 0.45));
    const patches: Array<[number, number, string]> = [
      [0.06, 0.24, '#ff1c8a'],
      [0.24, 0.16, '#ff2644'],
      [0.5, 0.28, '#f0d084'],
      [0.72, 0.2, '#a422ff'],
      [0.88, 0.26, '#e65a18'],
    ];
    for (const [u, hr, col] of patches) {
      ctx.fillStyle = col;
      ctx.fillRect(Math.round(lowW * u), sandPx - Math.round(depth * hr), 10, Math.round(depth * 0.14));
    }
  } else if (theme === 'deepReef') {
    ctx.fillStyle = '#184240';
    ctx.fillRect(Math.round(lowW * 0.08), sandPx - Math.round(depth * 0.68), 14, Math.round(depth * 0.7));
    ctx.fillRect(Math.round(lowW * 0.72), sandPx - Math.round(depth * 0.62), 18, Math.round(depth * 0.64));
    ctx.fillStyle = '#386c8a';
    for (const dx of [-5, -1, 3]) {
      ctx.fillRect(Math.round(lowW * 0.31) + dx, sandPx - Math.round(depth * 0.34), 3, Math.round(depth * 0.36));
    }
    ctx.fillStyle = '#5ab8ea';
    ctx.fillRect(Math.round(lowW * 0.5), sandPx - Math.round(depth * 0.22), 12, 4);
  } else if (theme === 'neonRock') {
    ctx.fillStyle = '#c82ce0';
    ctx.fillRect(Math.round(lowW * 0.34), sandPx - Math.round(depth * 0.46), 14, Math.round(depth * 0.26));
    ctx.fillStyle = '#ff2a96';
    ctx.fillRect(Math.round(lowW * 0.58), sandPx - Math.round(depth * 0.42), 14, Math.round(depth * 0.22));
    ctx.fillStyle = '#8494d4';
    ctx.fillRect(Math.round(lowW * 0.26), sandPx - Math.round(depth * 0.24), Math.round(lowW * 0.4), Math.round(depth * 0.26));
    ctx.fillStyle = '#a8844c';
    ctx.fillRect(Math.round(lowW * 0.36), sandPx - Math.round(depth * 0.14), Math.round(lowW * 0.24), 4);
  } else if (theme === 'iwagumi') {
    ctx.fillStyle = '#4ec820';
    ctx.fillRect(0, sandPx - Math.round(depth * 0.36), Math.round(lowW * 0.36), Math.round(depth * 0.4));
    ctx.fillRect(Math.round(lowW * 0.62), sandPx - Math.round(depth * 0.4), Math.round(lowW * 0.38), Math.round(depth * 0.44));
    ctx.fillStyle = '#4e6264';
    ctx.fillRect(Math.round(lowW * 0.16), sandPx - Math.round(depth * 0.46), 14, Math.round(depth * 0.48));
    ctx.fillRect(Math.round(lowW * 0.68), sandPx - Math.round(depth * 0.54), 16, Math.round(depth * 0.56));
  } else if (theme === 'reedStream') {
    ctx.fillStyle = '#58b432';
    ctx.fillRect(0, surfacePx + 2, Math.round(lowW * 0.68), 6);
    ctx.fillRect(Math.round(lowW * 0.04), surfacePx + 8, Math.round(lowW * 0.32), Math.round(depth * 0.72));
    ctx.fillStyle = '#181e1e';
    ctx.fillRect(Math.round(lowW * 0.26), sandPx - Math.round(depth * 0.32), 20, Math.round(depth * 0.34));
    ctx.fillStyle = '#6cc63e';
    ctx.fillRect(Math.round(lowW * 0.28), sandPx - Math.round(depth * 0.36), 16, 6);
  } else if (theme === 'paludarium') {
    ctx.fillStyle = 'rgba(72, 230, 146, 0.3)';
    ctx.fillRect(Math.round(lowW * 0.4), sandPx - Math.round(depth * 0.38), Math.round(lowW * 0.2), Math.round(depth * 0.4));
    ctx.fillStyle = '#2d1c0e';
    ctx.fillRect(Math.round(lowW * 0.26), surfacePx, 6, depth);
    ctx.fillRect(Math.round(lowW * 0.7), surfacePx, 6, depth);
    ctx.fillRect(Math.round(lowW * 0.26), surfacePx + Math.round(depth * 0.32), Math.round(lowW * 0.46), 6);
    ctx.fillStyle = '#389624';
    ctx.fillRect(Math.round(lowW * 0.36), surfacePx + Math.round(depth * 0.28), 22, 8);
    ctx.fillStyle = '#c4244a';
    ctx.fillRect(Math.round(lowW * 0.24), surfacePx, 24, 3);
  }
}

export function drawGalleryPixelThemeSandOverlay(
  ctx: CanvasRenderingContext2D,
  lowW: number,
  sandH: number,
  getSandLocalY: (x: number) => number,
  theme: GalleryAquascapeTheme
): void {
  const rng = createSeededRng(9127);

  if (theme === 'neonCoral') {
    const cx = Math.round(lowW * 0.3);
    const cy = getSandLocalY(cx) + 1;
    ctx.fillStyle = '#2488ff';
    ctx.fillRect(cx - 2, cy, 4, 2);
  } else if (theme === 'neonRock') {
    const cols = ['#9ab0ec', '#dfd8e8', '#e6bcb4', '#7280b2'];
    for (let x = 0; x < lowW; x++) {
      const sy = getSandLocalY(x);
      ctx.fillStyle = cols[Math.floor(rng() * cols.length)];
      ctx.fillRect(x, sy, 1, 2);
      if (sy + 2 < sandH && rng() < 0.6) {
        ctx.fillStyle = cols[Math.floor(rng() * cols.length)];
        ctx.fillRect(x, sy + 2, 1, 1);
      }
    }
  } else if (theme === 'iwagumi' || theme === 'reedStream') {
    for (let x = 0; x < lowW; x++) {
      const sy = getSandLocalY(x);
      ctx.fillStyle = rng() < 0.5 ? '#86ea38' : '#42a41e';
      ctx.fillRect(x, Math.max(0, sy - 2), 1, 3);
    }
  }
}
