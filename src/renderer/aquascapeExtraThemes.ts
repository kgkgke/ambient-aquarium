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

export type ExtraAquascapeTheme = 'dutch' | 'moonStone' | 'forest' | 'meadow';

export function isExtraAquascapeTheme(
  theme: AquascapeTheme
): theme is ExtraAquascapeTheme {
  return (
    theme === 'dutch' ||
    theme === 'moonStone' ||
    theme === 'forest' ||
    theme === 'meadow'
  );
}

/* ============================================================================
 * 1. 물 색상 & 바닥재 색상 & 분위기 조명
 * ========================================================================== */

export function getExtraThemeWaterColors(
  theme: ExtraAquascapeTheme
): ThemeWaterColors {
  if (theme === 'dutch') {
    return {
      waterTop: '#0b2421',
      waterMid: '#071816',
      waterDeep: '#040f0e',
      waterBottom: '#020808',
      topGlowRgb: [174, 224, 188],
    };
  }
  if (theme === 'moonStone') {
    return {
      waterTop: '#0e1714',
      waterMid: '#08100e',
      waterDeep: '#050a08',
      waterBottom: '#020504',
      topGlowRgb: [224, 232, 198],
    };
  }
  if (theme === 'forest') {
    return {
      waterTop: '#687a62',
      waterMid: '#3c4e3c',
      waterDeep: '#182419',
      waterBottom: '#09110a',
      topGlowRgb: [218, 232, 206],
    };
  }
  // meadow
  return {
    waterTop: '#c2d2dc',
    waterMid: '#9bb0bc',
    waterDeep: '#7a909a',
    waterBottom: '#52666c',
    topGlowRgb: [238, 246, 255],
  };
}

export function getExtraThemeSubstrateColors(
  theme: ExtraAquascapeTheme
): ThemeSubstrateColors {
  if (theme === 'dutch') {
    return {
      sandBack: '#191c16',
      sandTop: '#24231d',
      sandMid: '#171612',
      sandDeep: '#0d0d0b',
      sandBottom: '#080807',
      sandRim: 'rgba(138, 198, 72, 0.28)',
      grainLightRgb: 'rgba(104, 96, 74,',
      grainDarkRgb: 'rgba(8, 8, 6,',
      pebbleLight: 'rgba(54, 58, 48, 0.56)',
      pebbleDark: 'rgba(24, 26, 22, 0.68)',
    };
  }
  if (theme === 'moonStone') {
    return {
      sandBack: '#141917',
      sandTop: '#2d3530',
      sandMid: '#1f2521',
      sandDeep: '#131715',
      sandBottom: '#0a0c0b',
      sandRim: 'rgba(176, 194, 178, 0.22)',
      grainLightRgb: 'rgba(136, 146, 140,',
      grainDarkRgb: 'rgba(8, 10, 9,',
      pebbleLight: 'rgba(72, 78, 74, 0.62)',
      pebbleDark: 'rgba(30, 34, 32, 0.72)',
    };
  }
  if (theme === 'forest') {
    return {
      sandBack: '#282c26',
      sandTop: '#40463d',
      sandMid: '#2b302a',
      sandDeep: '#1a1e19',
      sandBottom: '#0e110e',
      sandRim: 'rgba(164, 186, 142, 0.24)',
      grainLightRgb: 'rgba(154, 152, 134,',
      grainDarkRgb: 'rgba(14, 16, 14,',
      pebbleLight: 'rgba(84, 90, 82, 0.6)',
      pebbleDark: 'rgba(38, 42, 38, 0.7)',
    };
  }
  // meadow
  return {
    sandBack: '#2c1f14',
    sandTop: '#4a3220',
    sandMid: '#362316',
    sandDeep: '#24170e',
    sandBottom: '#160e08',
    sandRim: 'rgba(144, 212, 72, 0.34)',
    grainLightRgb: 'rgba(138, 96, 62,',
    grainDarkRgb: 'rgba(20, 12, 7,',
    pebbleLight: 'rgba(92, 66, 46, 0.56)',
    pebbleDark: 'rgba(46, 32, 22, 0.68)',
  };
}

export function drawExtraThemeBackdropAtmosphere(
  ctx: CanvasRenderingContext2D,
  bounds: WorldBounds,
  theme: ExtraAquascapeTheme
): void {
  const w = bounds.width;
  const h = bounds.height;
  const surf = bounds.waterSurfaceY;
  const depth = Math.max(120, h - surf);

  if (theme === 'dutch') {
    const glow = ctx.createRadialGradient(
      w * 0.5,
      surf + depth * 0.06,
      12,
      w * 0.5,
      surf + depth * 0.28,
      Math.max(w, h) * 0.52
    );
    glow.addColorStop(0, 'rgba(186, 232, 202, 0.2)');
    glow.addColorStop(0.55, 'rgba(44, 102, 82, 0.08)');
    glow.addColorStop(1, 'rgba(4, 16, 14, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, surf, w, h - surf);
  } else if (theme === 'moonStone') {
    // 어두운 배경 가운데 위에서 아래로 꽂히는 드라마틱한 스포트라이트 빔
    const spotX = w * 0.5;
    const beamGrad = ctx.createLinearGradient(spotX, surf, spotX, h);
    beamGrad.addColorStop(0, 'rgba(232, 240, 204, 0.34)');
    beamGrad.addColorStop(0.52, 'rgba(186, 210, 162, 0.16)');
    beamGrad.addColorStop(1, 'rgba(128, 152, 124, 0.04)');

    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(spotX - w * 0.09, surf);
    ctx.lineTo(spotX + w * 0.09, surf);
    ctx.lineTo(spotX + w * 0.32, h);
    ctx.lineTo(spotX - w * 0.32, h);
    ctx.closePath();
    ctx.fill();

    const radialSpot = ctx.createRadialGradient(
      spotX,
      surf + depth * 0.45,
      10,
      spotX,
      surf + depth * 0.5,
      Math.max(w, h) * 0.38
    );
    radialSpot.addColorStop(0, 'rgba(218, 236, 174, 0.16)');
    radialSpot.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = radialSpot;
    ctx.fillRect(0, surf, w, h - surf);
  } else if (theme === 'forest') {
    // 숲 안개 역광 헤이즈
    const mistGrad = ctx.createLinearGradient(0, surf, 0, surf + depth * 0.72);
    mistGrad.addColorStop(0, 'rgba(222, 234, 208, 0.36)');
    mistGrad.addColorStop(0.45, 'rgba(164, 184, 148, 0.16)');
    mistGrad.addColorStop(1, 'rgba(24, 36, 25, 0)');
    ctx.fillStyle = mistGrad;
    ctx.fillRect(0, surf, w, depth * 0.72);
  } else if (theme === 'meadow') {
    // 맑고 트인 파스텔 하늘 수조 광원
    const skyGlow = ctx.createRadialGradient(
      w * 0.5,
      surf + depth * 0.05,
      16,
      w * 0.5,
      surf + depth * 0.25,
      Math.max(w, h) * 0.6
    );
    skyGlow.addColorStop(0, 'rgba(246, 250, 255, 0.34)');
    skyGlow.addColorStop(0.55, 'rgba(214, 230, 240, 0.14)');
    skyGlow.addColorStop(1, 'rgba(140, 168, 182, 0)');
    ctx.fillStyle = skyGlow;
    ctx.fillRect(0, surf, w, h - surf);
  }
}

/* ============================================================================
 * 2. 공용 프로시저럴 조경 헬퍼 (shadowBlur / ctx.filter 0건)
 * ========================================================================== */

function drawStemBushCluster(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  width: number,
  height: number,
  stemCount: number,
  seed: number,
  stemDark: string,
  leafMid: string,
  leafBright: string,
  crownColor: string
): void {
  const rng = createSeededRng(seed);
  for (let i = 0; i < stemCount; i++) {
    const t = stemCount > 1 ? i / (stemCount - 1) - 0.5 : 0;
    const sx = cx + t * width + (rng() - 0.5) * (width / Math.max(2, stemCount));
    const stemH = height * (0.64 + 0.36 * (1 - Math.abs(t) * 1.1) + (rng() - 0.5) * 0.16);
    const lean = (t * 0.25 + (rng() - 0.5) * 0.22) * width * 0.25;
    const tipX = sx + lean;
    const tipY = baseY - stemH;

    // 수초 줄기
    ctx.strokeStyle = stemDark;
    ctx.lineWidth = clamp(width * 0.018, 1.1, 2.6);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx, baseY);
    ctx.quadraticCurveTo(sx + lean * 0.45, baseY - stemH * 0.5, tipX, tipY);
    ctx.stroke();

    // 마주나는 뾰족한 잎 쌍들
    const pairs = Math.max(5, Math.round(stemH / 12));
    for (let p = 1; p <= pairs; p++) {
      const pt = p / pairs;
      const omt = 1 - pt;
      const mx =
        omt * omt * sx +
        2 * omt * pt * (sx + lean * 0.45) +
        pt * pt * tipX;
      const my =
        omt * omt * baseY +
        2 * omt * pt * (baseY - stemH * 0.5) +
        pt * pt * tipY;
      const leafLen = clamp(height * 0.085, 5, 13) * (0.72 + pt * 0.38);
      const leafW = leafLen * 0.28;
      const col = pt > 0.78 ? crownColor : pt > 0.4 ? leafBright : leafMid;

      ctx.fillStyle = col;
      for (const side of [-1, 1]) {
        const ang = side * (0.68 + (rng() - 0.5) * 0.26) - Math.PI * 0.5;
        ctx.save();
        ctx.translate(mx, my);
        ctx.rotate(ang);
        ctx.beginPath();
        ctx.ellipse(leafLen * 0.5, 0, leafLen * 0.55, leafW, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // 끝단 잎눈 로제트
    ctx.fillStyle = crownColor;
    ctx.beginPath();
    ctx.arc(tipX, tipY, clamp(height * 0.032, 2.2, 5.2), 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBroadleafBush(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  rx: number,
  ry: number,
  seed: number,
  shadowColor: string,
  midColor: string,
  highlightColor: string
): void {
  const rng = createSeededRng(seed);
  // 배경 밀도 덩어리
  ctx.fillStyle = shadowColor;
  ctx.beginPath();
  ctx.ellipse(cx, baseY - ry * 0.42, rx, ry * 0.58, 0, 0, Math.PI * 2);
  ctx.fill();

  const leafCount = Math.max(18, Math.round((rx * ry) / 110));
  for (let i = 0; i < leafCount; i++) {
    const u = rng() * 2 - 1;
    const v = rng();
    const lx = cx + u * rx * 0.92;
    const ly = baseY - Math.pow(v, 0.72) * ry * 0.92;
    const lw = clamp(rx * (0.14 + rng() * 0.09), 5, 16);
    const lh = lw * 0.46;
    const ang = u * 0.72 - Math.PI * 0.5 + (rng() - 0.5) * 0.45;
    const colorPick = v > 0.65 ? highlightColor : v > 0.28 ? midColor : shadowColor;

    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(ang);
    ctx.fillStyle = colorPick;
    ctx.beginPath();
    ctx.ellipse(0, 0, lw, lh, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawFeatheryLimnophila(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  width: number,
  height: number,
  stemCount: number,
  seed: number,
  darkColor: string,
  midColor: string,
  brightColor: string
): void {
  const rng = createSeededRng(seed);
  for (let i = 0; i < stemCount; i++) {
    const t = stemCount > 1 ? i / (stemCount - 1) - 0.5 : 0;
    const sx = cx + t * width;
    const stemH = height * (0.65 + 0.35 * (1 - Math.abs(t)) + (rng() - 0.5) * 0.14);
    const swayX = (t * 0.15 + (rng() - 0.5) * 0.18) * width;

    ctx.strokeStyle = darkColor;
    ctx.lineWidth = clamp(width * 0.018, 1.0, 2.2);
    ctx.beginPath();
    ctx.moveTo(sx, baseY);
    ctx.quadraticCurveTo(sx + swayX * 0.5, baseY - stemH * 0.5, sx + swayX, baseY - stemH);
    ctx.stroke();

    const tiers = Math.max(6, Math.round(stemH / 13));
    for (let k = 1; k <= tiers; k++) {
      const kt = k / tiers;
      const omt = 1 - kt;
      const wx = omt * omt * sx + 2 * omt * kt * (sx + swayX * 0.5) + kt * kt * (sx + swayX);
      const wy = omt * omt * baseY + 2 * omt * kt * (baseY - stemH * 0.5) + kt * kt * (baseY - stemH);
      const tierR = clamp(height * 0.085, 6, 15) * (0.58 + kt * 0.48);

      ctx.strokeStyle = kt > 0.72 ? brightColor : kt > 0.34 ? midColor : darkColor;
      ctx.lineWidth = clamp(tierR * 0.13, 0.9, 1.8);
      for (let f = -3; f <= 3; f++) {
        const ang = (f / 3.5) * 1.15 - Math.PI * 0.5;
        ctx.beginPath();
        ctx.moveTo(wx, wy);
        ctx.lineTo(wx + Math.cos(ang) * tierR, wy + Math.sin(ang) * tierR * 0.62);
        ctx.stroke();
      }
    }
  }
}

function drawMossBlob(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  seed: number,
  darkColor: string,
  midColor: string,
  brightColor: string
): void {
  const rng = createSeededRng(seed);
  ctx.fillStyle = darkColor;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();

  const count = Math.max(12, Math.round((rx * ry) / 14));
  for (let i = 0; i < count; i++) {
    const a = rng() * Math.PI * 2;
    const d = Math.sqrt(rng());
    const px = cx + Math.cos(a) * rx * 0.88 * d;
    const py = cy + Math.sin(a) * ry * 0.82 * d - ry * 0.12;
    const r = Math.max(1.4, rx * (0.14 + rng() * 0.14));
    ctx.fillStyle = py < cy - ry * 0.12 && rng() > 0.35 ? brightColor : midColor;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawCraggyStone(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  w: number,
  h: number,
  seed: number,
  topCol: string,
  midCol: string,
  botCol: string,
  ridgeCol: string,
  crackCol: string,
  tilt = 0
): void {
  const rng = createSeededRng(seed);
  const rx = w * 0.5;
  ctx.save();
  ctx.translate(cx, baseY);
  ctx.rotate(tilt);

  const pts: Array<[number, number]> = [
    [-rx * 0.96, h * 0.05],
    [-rx * 0.82, -h * (0.36 + rng() * 0.1)],
    [-rx * 0.48, -h * (0.76 + rng() * 0.12)],
    [-rx * 0.08, -h * (0.94 + rng() * 0.08)],
    [rx * 0.34, -h * (0.86 + rng() * 0.1)],
    [rx * 0.72, -h * (0.54 + rng() * 0.12)],
    [rx * 0.96, h * 0.05],
  ];

  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    ctx.lineTo(pts[i][0], pts[i][1]);
  }
  ctx.closePath();

  const grad = ctx.createLinearGradient(-rx * 0.3, -h, rx * 0.4, 0);
  grad.addColorStop(0, topCol);
  grad.addColorStop(0.55, midCol);
  grad.addColorStop(1, botCol);
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.clip();

  // 단층 하이라이트 면 & 바위 결
  ctx.fillStyle = ridgeCol;
  for (let i = 0; i < 4; i++) {
    const sx = -rx * 0.5 + i * rx * 0.34;
    const sy = -h * (0.84 - i * 0.1);
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + rx * 0.28, sy + h * 0.22);
    ctx.lineTo(sx + rx * 0.1, sy + h * 0.62);
    ctx.lineTo(sx - rx * 0.12, sy + h * 0.36);
    ctx.closePath();
    ctx.fill();
  }

  ctx.strokeStyle = crackCol;
  ctx.lineWidth = Math.max(1.1, w * 0.015);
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

  ctx.restore();
}

function drawAnubiasTuft(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  seed: number,
  darkLeaf: string,
  brightLeaf: string
): void {
  const rng = createSeededRng(seed);
  const count = 9;
  for (let i = 0; i < count; i++) {
    const ang = -Math.PI * 0.92 + (i / (count - 1)) * Math.PI * 0.84 + (rng() - 0.5) * 0.16;
    const len = radius * (0.65 + rng() * 0.42);
    const leafW = len * 0.34;
    const lx = cx + Math.cos(ang) * len * 0.54;
    const ly = cy + Math.sin(ang) * len * 0.54;

    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(ang);
    ctx.fillStyle = i % 2 === 0 ? darkLeaf : brightLeaf;
    ctx.beginPath();
    ctx.ellipse(0, 0, len * 0.52, leafW, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(218, 250, 174, 0.38)';
    ctx.lineWidth = Math.max(0.7, radius * 0.035);
    ctx.beginPath();
    ctx.moveTo(-len * 0.38, 0);
    ctx.lineTo(len * 0.42, 0);
    ctx.stroke();
    ctx.restore();
  }
}

function drawSculptedCloud(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number,
  h: number
): void {
  ctx.save();

  // 구름 전체 아래쪽 입체 음영 실루엣
  ctx.fillStyle = '#9aa8b4';
  ctx.beginPath();
  ctx.ellipse(cx, cy + h * 0.2, w * 0.45, h * 0.24, 0, 0, Math.PI * 2);
  ctx.fill();

  // 아래쪽 푸르스름한 구름 덩어리
  const puffsBottom: Array<[number, number, number]> = [
    [-0.3, 0.12, 0.22],
    [-0.1, 0.16, 0.26],
    [0.14, 0.15, 0.24],
    [0.32, 0.1, 0.2],
  ];
  ctx.fillStyle = '#c4cfd9';
  for (const [ux, uy, ur] of puffsBottom) {
    ctx.beginPath();
    ctx.arc(cx + ux * w, cy + uy * h, ur * w * 0.55, 0, Math.PI * 2);
    ctx.fill();
  }

  // 위쪽 밝고 보송보송한 흰 구름 덩어리
  const puffsTop: Array<[number, number, number]> = [
    [-0.28, 0.0, 0.22],
    [-0.1, -0.18, 0.28],
    [0.12, -0.22, 0.3],
    [0.3, -0.02, 0.22],
    [0.0, -0.04, 0.26],
  ];
  for (const [ux, uy, ur] of puffsTop) {
    const px = cx + ux * w;
    const py = cy + uy * h;
    const r = ur * w * 0.55;
    const g = ctx.createRadialGradient(px - r * 0.22, py - r * 0.3, r * 0.1, px, py, r * 1.05);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.7, '#eef3f7');
    g.addColorStop(1, '#cad4de');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // 하단 정갈한 수평 음영 마감
  ctx.fillStyle = 'rgba(130, 144, 158, 0.28)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + h * 0.22, w * 0.36, h * 0.12, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawTreeTrunkVertical(
  ctx: CanvasRenderingContext2D,
  cx: number,
  topY: number,
  bottomY: number,
  topW: number,
  botW: number,
  seed: number,
  barkColors: {
    dark: string;
    mid: string;
    light: string;
    mossDark: string;
    mossMid: string;
    mossLight: string;
  },
  withMoss = true
): void {
  const rng = createSeededRng(seed);
  const h = Math.max(40, bottomY - topY);

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx - topW * 0.5, topY);
  ctx.quadraticCurveTo(
    cx - lerpWidth(topW, botW, 0.52) * 0.52,
    topY + h * 0.5,
    cx - botW * 0.5,
    bottomY
  );
  ctx.lineTo(cx + botW * 0.5, bottomY);
  ctx.quadraticCurveTo(
    cx + lerpWidth(topW, botW, 0.52) * 0.5,
    topY + h * 0.5,
    cx + topW * 0.5,
    topY
  );
  ctx.closePath();

  const grad = ctx.createLinearGradient(cx - botW * 0.5, topY, cx + botW * 0.5, topY);
  grad.addColorStop(0, barkColors.dark);
  grad.addColorStop(0.45, barkColors.mid);
  grad.addColorStop(0.82, barkColors.light);
  grad.addColorStop(1, barkColors.dark);
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.clip();

  // 거친 세로 나무껍질 결 & 옹이
  ctx.strokeStyle = barkColors.dark;
  ctx.lineWidth = Math.max(0.8, botW * 0.06);
  const grainLines = 6;
  for (let i = 0; i < grainLines; i++) {
    const u = (i + 0.5) / grainLines - 0.5;
    ctx.beginPath();
    for (let s = 0; s <= 10; s++) {
      const st = s / 10;
      const curW = lerpWidth(topW, botW, st);
      const gx = cx + u * curW + Math.sin(s * 1.4 + seed + i) * curW * 0.06;
      const gy = topY + h * st;
      if (s === 0) ctx.moveTo(gx, gy);
      else ctx.lineTo(gx, gy);
    }
    ctx.stroke();
  }

  // 하이라이트 햇빛 수직선
  ctx.strokeStyle = 'rgba(218, 224, 198, 0.16)';
  ctx.lineWidth = Math.max(0.9, botW * 0.07);
  ctx.beginPath();
  ctx.moveTo(cx + topW * 0.18, topY);
  ctx.lineTo(cx + botW * 0.18, bottomY);
  ctx.stroke();

  ctx.restore();

  // 상단·중단 울창한 이끼 뭉치
  if (withMoss) {
    const mossHeight = h * (0.22 + rng() * 0.16);
    drawMossBlob(
      ctx,
      cx,
      topY + mossHeight * 0.45,
      topW * 0.68,
      mossHeight * 0.52,
      seed + 19,
      barkColors.mossDark,
      barkColors.mossMid,
      barkColors.mossLight
    );
    if (rng() > 0.35) {
      drawMossBlob(
        ctx,
        cx - botW * 0.15,
        topY + h * (0.45 + rng() * 0.18),
        botW * 0.48,
        botW * 0.36,
        seed + 41,
        barkColors.mossDark,
        barkColors.mossMid,
        barkColors.mossLight
      );
    }
  }
}

function lerpWidth(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/* ============================================================================
 * 3. 사실적 모드 3개 오프스크린 레이어 (Back / Mid / Fore)
 * ========================================================================== */

export function drawExtraThemeScapeBack(
  ctx: CanvasRenderingContext2D,
  bounds: WorldBounds,
  theme: ExtraAquascapeTheme,
  _palette: SeasonPalette
): void {
  const w = bounds.width;
  const surf = bounds.waterSurfaceY;
  const sub = bounds.substrateBaseY;
  const depth = Math.max(120, sub - surf);

  if (theme === 'dutch') {
    // 좌->우 계단식 다채로운 유경수 군락 (라임 - 루비 - 앰버 - 루비그린)
    drawStemBushCluster(ctx, w * 0.11, sub, w * 0.22, depth * 0.88, 12, 5101, '#2d5c10', '#4d9814', '#8cd424', '#c8f25c');
    drawStemBushCluster(ctx, w * 0.35, sub, w * 0.26, depth * 0.82, 14, 5102, '#4a0913', '#8c1222', '#c82436', '#ff5464');
    drawStemBushCluster(ctx, w * 0.61, sub, w * 0.26, depth * 0.78, 14, 5103, '#68300a', '#b45a16', '#e68c24', '#ffd052');
    drawStemBushCluster(ctx, w * 0.85, sub, w * 0.24, depth * 0.74, 12, 5104, '#384e18', '#5e8824', '#92be34', '#cde468');
    drawStemBushCluster(ctx, w * 0.91, sub, w * 0.16, depth * 0.68, 9, 5105, '#541222', '#9e263e', '#d6485e', '#f28296');
  } else if (theme === 'moonStone') {
    // 어두운 좌우 + 밝은 중앙 조명 아래 풍성한 암브리아 수초 줄기
    drawFeatheryLimnophila(ctx, w * 0.2, sub, w * 0.18, depth * 0.68, 6, 5201, '#123010', '#1e4a1a', '#307228');
    drawFeatheryLimnophila(ctx, w * 0.36, sub, w * 0.18, depth * 0.78, 7, 5202, '#224c16', '#468a20', '#7ec234');
    drawFeatheryLimnophila(ctx, w * 0.51, sub, w * 0.2, depth * 0.84, 8, 5203, '#2f6a18', '#68b426', '#baf050');
    drawFeatheryLimnophila(ctx, w * 0.66, sub, w * 0.18, depth * 0.74, 7, 5204, '#204a16', '#3e7c20', '#72b632');
    drawFeatheryLimnophila(ctx, w * 0.81, sub, w * 0.16, depth * 0.64, 5, 5205, '#123010', '#1e4a1a', '#2e6e26');
  } else if (theme === 'forest') {
    // 1. 숲 멀리 역광으로 비치는 밝은 풀숲/갈대
    const reedRng = createSeededRng(5301);
    for (let i = 0; i < 42; i++) {
      const rx = w * (0.04 + (i / 41) * 0.92);
      const ry = getSubstrateY(rx, bounds);
      const rh = depth * (0.28 + reedRng() * 0.22);
      ctx.strokeStyle = reedRng() < 0.5 ? '#5b8a34' : '#80b048';
      ctx.lineWidth = Math.max(1.4, w * 0.003);
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.quadraticCurveTo(
        rx + (reedRng() - 0.5) * 14,
        ry - rh * 0.55,
        rx + (reedRng() - 0.5) * 20,
        ry - rh
      );
      ctx.stroke();
    }

    // 2. 원경 얇고 안개에 젖은 직립 나무줄기들 (5그루)
    const distantUs = [0.21, 0.38, 0.57, 0.68, 0.83];
    for (let i = 0; i < distantUs.length; i++) {
      const tx = w * distantUs[i];
      const trunkW = clamp(w * (0.018 + (i % 2) * 0.008), 6, 16);
      drawTreeTrunkVertical(
        ctx,
        tx,
        surf - 4,
        getSubstrateY(tx, bounds) + 8,
        trunkW * 0.88,
        trunkW * 1.05,
        5310 + i,
        {
          dark: '#3e4838',
          mid: '#5a6452',
          light: '#747e6a',
          mossDark: '#365828',
          mossMid: '#4f7a38',
          mossLight: '#6ca04c',
        },
        false
      );
    }
  } else if (theme === 'meadow') {
    // 1. 물 위 허공에 떠있는 귀여운 입체 흰 구름 2개 (사진 4 시그니처)
    drawSculptedCloud(
      ctx,
      w * 0.27,
      surf + depth * 0.27,
      clamp(w * 0.17, 74, 170),
      clamp(depth * 0.14, 34, 72)
    );
    drawSculptedCloud(
      ctx,
      w * 0.67,
      surf + depth * 0.23,
      clamp(w * 0.16, 70, 160),
      clamp(depth * 0.13, 32, 68)
    );

    // 2. 원경 부드러운 초록 초원 능선 실루엣
    ctx.fillStyle = '#407428';
    ctx.beginPath();
    ctx.moveTo(0, sub);
    ctx.quadraticCurveTo(w * 0.28, sub - depth * 0.16, w * 0.6, sub - depth * 0.24);
    ctx.quadraticCurveTo(w * 0.84, sub - depth * 0.22, w, sub - depth * 0.15);
    ctx.lineTo(w, sub + 20);
    ctx.lineTo(0, sub + 20);
    ctx.closePath();
    ctx.fill();
  }
}

export function drawExtraThemeScapeMid(
  ctx: CanvasRenderingContext2D,
  bounds: WorldBounds,
  theme: ExtraAquascapeTheme,
  _palette: SeasonPalette
): void {
  const w = bounds.width;
  const surf = bounds.waterSurfaceY;
  const sub = bounds.substrateBaseY;
  const depth = Math.max(120, sub - surf);

  if (theme === 'dutch') {
    // 중경 다층 컬러 수초 부시
    drawBroadleafBush(ctx, w * 0.1, sub - depth * 0.04, w * 0.1, depth * 0.28, 5120, '#3e4214', '#6c7c1e', '#a4be38');
    drawBroadleafBush(ctx, w * 0.31, sub - depth * 0.03, w * 0.12, depth * 0.26, 5121, '#3b0912', '#741624', '#c23446');
    drawBroadleafBush(ctx, w * 0.53, sub - depth * 0.02, w * 0.15, depth * 0.3, 5122, '#0f3612', '#267822', '#52ba36');
    drawBroadleafBush(ctx, w * 0.78, sub - depth * 0.04, w * 0.11, depth * 0.24, 5123, '#642c16', '#ad5828', '#e68c44');
    drawBroadleafBush(ctx, w * 0.91, sub - depth * 0.03, w * 0.09, depth * 0.22, 5124, '#184214', '#388626', '#72c83e');
  } else if (theme === 'moonStone') {
    // 중앙 초승달 화산석 C자 조형 (오른쪽으로 열린 초승달)
    const cx = w * 0.5;
    const baseY = getSubstrateY(cx, bounds) + 4;
    const moonR = clamp(Math.min(w * 0.22, depth * 0.36), 54, 155);

    // 바닥 콘택트 그림자
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.beginPath();
    ctx.ellipse(cx, baseY + 2, moonR * 0.85, moonR * 0.15, 0, 0, Math.PI * 2);
    ctx.fill();

    // 초승달 바위 폴리곤 (바깥 C호 + 안쪽 C호)
    const arcY = baseY - moonR * 0.86;
    const rng = createSeededRng(5220);
    const outerPts: Array<[number, number]> = [];
    const innerPts: Array<[number, number]> = [];
    const steps = 16;
    const startAng = Math.PI * 0.28;
    const endAng = Math.PI * 1.84;

    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const a = startAng + t * (endAng - startAng);
      const rOut = moonR * (0.94 + Math.sin(i * 2.1) * 0.06 + (rng() - 0.5) * 0.08);
      const thick = moonR * (0.34 + 0.12 * Math.sin(t * Math.PI));
      const rIn = Math.max(moonR * 0.35, rOut - thick + (rng() - 0.5) * moonR * 0.05);
      outerPts.push([cx + Math.cos(a) * rOut, arcY + Math.sin(a) * rOut]);
      innerPts.push([cx + Math.cos(a) * rIn, arcY + Math.sin(a) * rIn]);
    }

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(outerPts[0][0], outerPts[0][1]);
    for (let i = 1; i < outerPts.length; i++) {
      ctx.lineTo(outerPts[i][0], outerPts[i][1]);
    }
    for (let i = innerPts.length - 1; i >= 0; i--) {
      ctx.lineTo(innerPts[i][0], innerPts[i][1]);
    }
    ctx.closePath();

    const rockGrad = ctx.createLinearGradient(
      cx,
      arcY - moonR,
      cx - moonR * 0.4,
      baseY
    );
    rockGrad.addColorStop(0, '#9c7864');
    rockGrad.addColorStop(0.45, '#684c40');
    rockGrad.addColorStop(1, '#34241e');
    ctx.fillStyle = rockGrad;
    ctx.fill();

    ctx.clip();

    // 화산석 기공 & 암석 주름 음영
    const poreCount = 95;
    for (let p = 0; p < poreCount; p++) {
      const px = cx + (rng() - 0.5) * moonR * 2.1;
      const py = arcY + (rng() - 0.5) * moonR * 2.1;
      const pr = 1.1 + rng() * 3.2;
      ctx.fillStyle =
        rng() < 0.65 ? 'rgba(24, 14, 10, 0.52)' : 'rgba(182, 148, 126, 0.26)';
      ctx.beginPath();
      ctx.ellipse(px, py, pr * 1.25, pr * 0.78, (rng() - 0.5) * 0.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 초승달 윗능선 햇빛 받은 연두빛 이끼 포인트 + 안쪽 작은 이끼
    drawMossBlob(
      ctx,
      cx - moonR * 0.08,
      arcY - moonR * 0.88,
      moonR * 0.34,
      moonR * 0.14,
      5230,
      '#466c14',
      '#82b824',
      '#d4f056'
    );
    drawMossBlob(
      ctx,
      cx - moonR * 0.58,
      arcY + moonR * 0.1,
      moonR * 0.15,
      moonR * 0.16,
      5231,
      '#466c14',
      '#7cb024',
      '#c8e64c'
    );

    // 초승달 안쪽 품에 둥지 튼 선명한 에메랄드 아누비아스 클러스터
    drawAnubiasTuft(
      ctx,
      cx + moonR * 0.04,
      baseY - moonR * 0.34,
      moonR * 0.42,
      5240,
      '#287e1e',
      '#7be038'
    );
  } else if (theme === 'forest') {
    // 1. 좌측 둥글고 묵직한 세이류 바위 & 우측 대각선 경사 암반 능선
    const leftRockX = w * 0.35;
    drawCraggyStone(
      ctx,
      leftRockX,
      getSubstrateY(leftRockX, bounds) + 4,
      clamp(w * 0.2, 74, 190),
      depth * 0.34,
      5320,
      '#7a847e',
      '#505852',
      '#262b27',
      'rgba(184, 194, 186, 0.24)',
      'rgba(12, 16, 14, 0.65)',
      -0.06
    );
    drawMossBlob(
      ctx,
      leftRockX - w * 0.01,
      getSubstrateY(leftRockX, bounds) - depth * 0.25,
      clamp(w * 0.06, 22, 62),
      depth * 0.055,
      5321,
      '#244e16',
      '#4c8e26',
      '#7bc23c'
    );

    // 대각선 사선 바위 슬랩 (중심 -> 우하단)
    const slabX = w * 0.57;
    drawCraggyStone(
      ctx,
      slabX,
      getSubstrateY(slabX, bounds) + 12,
      clamp(w * 0.26, 98, 255),
      depth * 0.26,
      5322,
      '#848e88',
      '#545c56',
      '#282e2a',
      'rgba(196, 204, 198, 0.26)',
      'rgba(12, 16, 14, 0.68)',
      0.34
    );

    // 좌우 가장자리 받침 바위
    drawCraggyStone(
      ctx,
      w * 0.14,
      getSubstrateY(w * 0.14, bounds) + 8,
      clamp(w * 0.18, 66, 175),
      depth * 0.24,
      5323,
      '#68726c',
      '#424a44',
      '#1e2320',
      'rgba(168, 178, 170, 0.2)',
      'rgba(10, 14, 12, 0.65)',
      0.08
    );
    drawCraggyStone(
      ctx,
      w * 0.85,
      getSubstrateY(w * 0.85, bounds) + 8,
      clamp(w * 0.2, 74, 190),
      depth * 0.25,
      5324,
      '#6d7670',
      '#464e48',
      '#202522',
      'rgba(168, 178, 170, 0.2)',
      'rgba(10, 14, 12, 0.65)',
      -0.12
    );

    // 2. 나무 숲을 이루는 굵은 근경 껍질 나무기둥 5그루 (수면 위까지 쭉 뻗음)
    const heroTrunks: Array<[number, number, boolean]> = [
      [0.14, 0.056, true],
      [0.28, 0.044, true],
      [0.51, 0.048, true],
      [0.74, 0.046, true],
      [0.89, 0.052, false],
    ];
    for (let i = 0; i < heroTrunks.length; i++) {
      const [u, wRatio, moss] = heroTrunks[i];
      const tx = w * u;
      const bw = clamp(w * wRatio, 16, 54);
      drawTreeTrunkVertical(
        ctx,
        tx,
        surf - 4,
        getSubstrateY(tx, bounds) + 12,
        bw * 0.82,
        bw * 1.12,
        5340 + i,
        {
          dark: '#221b14',
          mid: '#42382b',
          light: '#685b48',
          mossDark: '#1e4d18',
          mossMid: '#3c8824',
          mossLight: '#72c83a',
        },
        moss
      );
    }

    // 3. 바위 틈 & 기둥 아래 에메랄드 아누비아스 덤불
    drawAnubiasTuft(ctx, w * 0.13, getSubstrateY(w * 0.13, bounds) - depth * 0.06, clamp(w * 0.046, 20, 44), 5350, '#1e5c1a', '#4ea82e');
    drawAnubiasTuft(ctx, w * 0.48, getSubstrateY(w * 0.48, bounds) - depth * 0.03, clamp(w * 0.042, 18, 40), 5351, '#24681c', '#62bd36');
    drawAnubiasTuft(ctx, w * 0.66, getSubstrateY(w * 0.66, bounds) - depth * 0.04, clamp(w * 0.04, 18, 38), 5352, '#22621c', '#5cb234');
    drawAnubiasTuft(ctx, w * 0.84, getSubstrateY(w * 0.84, bounds) - depth * 0.06, clamp(w * 0.044, 19, 42), 5353, '#1e581a', '#4ea42c');
  } else if (theme === 'meadow') {
    // 1. 넓고 싱그러운 구릉형 잔디 언덕 (사진 4 시그니처)
    const hillPeakX = w * 0.61;
    const hillPeakY = sub - depth * 0.25;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-4, sub + 24);
    ctx.lineTo(-4, sub - depth * 0.13);
    ctx.bezierCurveTo(
      w * 0.24,
      sub - depth * 0.16,
      w * 0.45,
      hillPeakY,
      hillPeakX,
      hillPeakY
    );
    ctx.bezierCurveTo(
      w * 0.78,
      hillPeakY,
      w * 0.9,
      sub - depth * 0.16,
      w + 4,
      sub - depth * 0.14
    );
    ctx.lineTo(w + 4, sub + 24);
    ctx.closePath();

    const meadowGrad = ctx.createLinearGradient(0, hillPeakY, 0, sub + 16);
    meadowGrad.addColorStop(0, '#78da2c');
    meadowGrad.addColorStop(0.45, '#4aa81c');
    meadowGrad.addColorStop(1, '#246812');
    ctx.fillStyle = meadowGrad;
    ctx.fill();

    ctx.clip();

    // 언덕 표면 잔디 결
    const gRng = createSeededRng(5420);
    const bladeCount = Math.min(720, Math.round(w * 0.85));
    for (let i = 0; i < bladeCount; i++) {
      const gx = gRng() * w;
      const t = clamp(gx / Math.max(1, w), 0, 1);
      const ridgeY =
        sub -
        depth *
          (0.14 + 0.11 * Math.exp(-Math.pow((t - 0.61) / 0.24, 2)));
      const gy = ridgeY + gRng() * (sub - ridgeY + 14);
      const gh = 4 + gRng() * 7;
      ctx.strokeStyle =
        gy < ridgeY + 14
          ? '#a2f24a'
          : gRng() < 0.55
            ? '#64c626'
            : '#2c7216';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx + (gRng() - 0.5) * 4, gy - gh);
      ctx.stroke();
    }
    ctx.restore();

    // 2. 언덕 마루 위에 우뚝 선 귀여운 작은 분재 나무 (u = 0.61)
    const treeX = hillPeakX;
    const treeBaseY = hillPeakY + depth * 0.03;
    const treeH = clamp(depth * 0.28, 46, 130);
    const trunkW = clamp(treeH * 0.15, 6, 18);

    // 나무 밑 그림자
    ctx.fillStyle = 'rgba(18, 48, 8, 0.42)';
    ctx.beginPath();
    ctx.ellipse(treeX, treeBaseY + 2, treeH * 0.42, treeH * 0.08, 0, 0, Math.PI * 2);
    ctx.fill();

    // 구불구불한 나무 기둥 & 뿌리
    ctx.fillStyle = '#584434';
    ctx.beginPath();
    ctx.moveTo(treeX - trunkW * 1.1, treeBaseY + 3);
    ctx.quadraticCurveTo(treeX - trunkW * 0.45, treeBaseY - treeH * 0.3, treeX - trunkW * 0.35, treeBaseY - treeH * 0.56);
    ctx.lineTo(treeX + trunkW * 0.38, treeBaseY - treeH * 0.56);
    ctx.quadraticCurveTo(treeX + trunkW * 0.5, treeBaseY - treeH * 0.28, treeX + trunkW * 1.15, treeBaseY + 3);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#8b725a';
    ctx.lineWidth = Math.max(1, trunkW * 0.16);
    ctx.beginPath();
    ctx.moveTo(treeX + trunkW * 0.15, treeBaseY - treeH * 0.52);
    ctx.quadraticCurveTo(treeX + trunkW * 0.22, treeBaseY - treeH * 0.22, treeX + trunkW * 0.5, treeBaseY);
    ctx.stroke();

    // 풍성한 돔형 분재 이끼 수관 (다층 잎 뭉치)
    const canopyY = treeBaseY - treeH * 0.72;
    const canopyRx = treeH * 0.62;
    const canopyRy = treeH * 0.38;
    const canopySubPuffs: Array<[number, number, number, number]> = [
      [-0.45, 0.1, 0.48, 0.56],
      [0.45, 0.08, 0.48, 0.56],
      [-0.22, -0.22, 0.56, 0.64],
      [0.22, -0.22, 0.56, 0.64],
      [0.0, -0.02, 0.72, 0.78],
    ];
    for (let i = 0; i < canopySubPuffs.length; i++) {
      const [ux, uy, srX, srY] = canopySubPuffs[i];
      drawMossBlob(
        ctx,
        treeX + ux * canopyRx,
        canopyY + uy * canopyRy,
        canopyRx * srX,
        canopyRy * srY,
        5440 + i,
        '#144012',
        '#2d781a',
        '#7ae038'
      );
    }
  }
}

export function drawExtraThemeScapeFore(
  ctx: CanvasRenderingContext2D,
  bounds: WorldBounds,
  theme: ExtraAquascapeTheme,
  _palette: SeasonPalette
): void {
  const w = bounds.width;
  const sub = bounds.substrateBaseY;
  const depth = Math.max(120, sub - bounds.waterSurfaceY);

  if (theme === 'dutch') {
    // 1. 전경 빽빽하고 싱그러운 연두색 수초 융단 (몬테카를로/펄그라스 카펫)
    const rng = createSeededRng(5140);
    const dotCount = Math.min(480, Math.round(w * 0.45));
    for (let i = 0; i < dotCount; i++) {
      const x = rng() * w;
      const y = getSubstrateY(x, bounds) - 4 + rng() * 14;
      const r = 1.8 + rng() * 2.8;
      const p = rng();
      ctx.fillStyle =
        p < 0.35
          ? '#a6ea3c'
          : p < 0.72
            ? '#6ec424'
            : '#327818';
      ctx.beginPath();
      ctx.ellipse(x, y, r * 1.15, r * 0.78, (rng() - 0.5) * 1.1, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. 좌하단 둥근 짙은 에메랄드 아누비아스/스타우로진 덤불 + 우하단 붉은 포인트 로제트
    drawBroadleafBush(ctx, w * 0.14, getSubstrateY(w * 0.14, bounds) + 4, w * 0.095, depth * 0.16, 5145, '#123610', '#2b7820', '#60be38');
    drawBroadleafBush(ctx, w * 0.67, getSubstrateY(w * 0.67, bounds) + 3, w * 0.085, depth * 0.13, 5146, '#480812', '#941828', '#d83648');
  } else if (theme === 'moonStone') {
    // 어두운 바닥재 위 중앙 스포트라이트 둥근 조명 반사 + 미세 자갈 디테일
    const spotX = w * 0.5;
    const spotY = getSubstrateY(spotX, bounds) + 4;
    const floorGlow = ctx.createRadialGradient(
      spotX,
      spotY,
      6,
      spotX,
      spotY,
      w * 0.24
    );
    floorGlow.addColorStop(0, 'rgba(182, 206, 152, 0.22)');
    floorGlow.addColorStop(0.6, 'rgba(116, 138, 108, 0.08)');
    floorGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = floorGlow;
    ctx.beginPath();
    ctx.ellipse(spotX, spotY + 4, w * 0.26, depth * 0.07, 0, 0, Math.PI * 2);
    ctx.fill();

    const rng = createSeededRng(5260);
    for (let i = 0; i < 65; i++) {
      const gx = rng() * w;
      const gy = getSubstrateY(gx, bounds) + 1 + rng() * 14;
      ctx.fillStyle = rng() < 0.5 ? 'rgba(94, 104, 96, 0.45)' : 'rgba(18, 22, 20, 0.65)';
      ctx.beginPath();
      ctx.ellipse(gx, gy, 1.5 + rng() * 2.2, 0.9 + rng() * 1.2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (theme === 'forest') {
    // 전경 중앙 밝은 황금 모래 숲길 (사진 3 시그니처) + 좌우 어두운 자갈 + 징검돌
    const pathLeft = w * 0.24;
    const pathRight = w * 0.76;
    const pathMid = w * 0.5;
    const pathY = getSubstrateY(pathMid, bounds);

    ctx.save();
    ctx.beginPath();
    for (let s = 0; s <= 24; s++) {
      const t = s / 24;
      const x = pathLeft + t * (pathRight - pathLeft);
      const y = getSubstrateY(x, bounds) - 1;
      if (s === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.quadraticCurveTo(pathMid + w * 0.14, pathY + 28, pathMid, pathY + 26);
    ctx.quadraticCurveTo(pathMid - w * 0.14, pathY + 28, pathLeft, getSubstrateY(pathLeft, bounds) - 1);
    ctx.closePath();

    const sandGrad = ctx.createRadialGradient(pathMid, pathY + 8, 10, pathMid, pathY + 12, (pathRight - pathLeft) * 0.55);
    sandGrad.addColorStop(0, '#e8d89e');
    sandGrad.addColorStop(0.68, '#bfa86c');
    sandGrad.addColorStop(1, 'rgba(66, 60, 42, 0)');
    ctx.fillStyle = sandGrad;
    ctx.fill();
    ctx.restore();

    // 모래 위 검은 작은 징검돌 + 양옆 거친 검은 자갈
    const rng = createSeededRng(5380);
    for (let i = 0; i < 12; i++) {
      const px = w * (0.31 + rng() * 0.38);
      const py = getSubstrateY(px, bounds) + 3 + rng() * 10;
      const pr = 2.6 + rng() * 3.8;
      ctx.fillStyle = rng() < 0.5 ? '#202624' : '#3a423e';
      ctx.beginPath();
      ctx.ellipse(px, py, pr * 1.25, pr * 0.72, (rng() - 0.5) * 0.8, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 42; i++) {
      const leftSide = i < 21;
      const px = leftSide ? rng() * w * 0.28 : w * (0.72 + rng() * 0.28);
      const py = getSubstrateY(px, bounds) + rng() * 16;
      const pr = 2.2 + rng() * 3.4;
      ctx.fillStyle = rng() < 0.5 ? '#48504a' : '#242926';
      ctx.beginPath();
      ctx.ellipse(px, py, pr * 1.2, pr * 0.75, (rng() - 0.5) * 0.7, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (theme === 'meadow') {
    // 짙은 밤색 소일 경계선 위로 촘촘히 뻗은 짧은 풀 카펫 가장자리
    const rng = createSeededRng(5460);
    const tuftCount = Math.min(240, Math.round(w * 0.28));
    for (let i = 0; i < tuftCount; i++) {
      const x = (i / Math.max(1, tuftCount - 1)) * w;
      const y = getSubstrateY(x, bounds);
      const bh = 5 + rng() * 7;
      ctx.strokeStyle = rng() < 0.45 ? '#96ea42' : '#58bd24';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x, y + 2);
      ctx.lineTo(x + (rng() - 0.5) * 4, y - bh);
      ctx.stroke();
    }
  }
}

/* ============================================================================
 * 4. 픽셀 모드 테마 팔레트 & 저해상도 렌더링
 * ========================================================================== */

export function getExtraPixelThemePalette(theme: ExtraAquascapeTheme): {
  waterBands: [string, string, string, string];
  sandBands: [string, string, string];
} {
  if (theme === 'dutch') {
    return {
      waterBands: ['#0b2421', '#071816', '#040f0e', '#020808'],
      sandBands: ['#4c8c22', '#26231c', '#12110e'],
    };
  }
  if (theme === 'moonStone') {
    return {
      waterBands: ['#0e1714', '#08100e', '#050a08', '#020504'],
      sandBands: ['#2d3530', '#1d221f', '#0d100e'],
    };
  }
  if (theme === 'forest') {
    return {
      waterBands: ['#687a62', '#3c4e3c', '#182419', '#09110a'],
      sandBands: ['#40463d', '#2b302a', '#161a16'],
    };
  }
  // meadow
  return {
    waterBands: ['#c2d2dc', '#9bb0bc', '#7a909a', '#52666c'],
    sandBands: ['#4a3220', '#322014', '#1d120b'],
  };
}

export function drawExtraPixelThemeBackdrop(
  ctx: CanvasRenderingContext2D,
  lowW: number,
  _lowH: number,
  surfacePx: number,
  sandPx: number,
  theme: ExtraAquascapeTheme
): void {
  const depth = Math.max(20, sandPx - surfacePx);

  if (theme === 'dutch') {
    // 라임 / 루비 / 앰버 / 로즈 계단식 컬러 블록
    ctx.fillStyle = '#5eb21e';
    ctx.fillRect(0, sandPx - Math.round(depth * 0.78), Math.round(lowW * 0.24), Math.round(depth * 0.8));
    ctx.fillStyle = '#a4162a';
    ctx.fillRect(Math.round(lowW * 0.22), sandPx - Math.round(depth * 0.74), Math.round(lowW * 0.26), Math.round(depth * 0.76));
    ctx.fillStyle = '#cf6b1a';
    ctx.fillRect(Math.round(lowW * 0.48), sandPx - Math.round(depth * 0.68), Math.round(lowW * 0.26), Math.round(depth * 0.7));
    ctx.fillStyle = '#8e2844';
    ctx.fillRect(Math.round(lowW * 0.74), sandPx - Math.round(depth * 0.64), Math.round(lowW * 0.26), Math.round(depth * 0.66));
    // 중경 에메랄드 부시 & 붉은 부시
    ctx.fillStyle = '#2c8424';
    ctx.fillRect(Math.round(lowW * 0.42), sandPx - Math.round(depth * 0.34), Math.round(lowW * 0.22), Math.round(depth * 0.36));
    ctx.fillStyle = '#7e1824';
    ctx.fillRect(Math.round(lowW * 0.24), sandPx - Math.round(depth * 0.26), Math.round(lowW * 0.14), Math.round(depth * 0.28));
  } else if (theme === 'moonStone') {
    // 중앙 스포트라이트 기둥
    ctx.fillStyle = 'rgba(220, 232, 194, 0.18)';
    ctx.fillRect(Math.round(lowW * 0.34), surfacePx, Math.round(lowW * 0.32), depth);
    // 뒷배경 깃털 수초 실루엣
    ctx.fillStyle = '#2d681c';
    ctx.fillRect(Math.round(lowW * 0.26), sandPx - Math.round(depth * 0.72), Math.round(lowW * 0.48), Math.round(depth * 0.74));
    ctx.fillStyle = '#74bd2e';
    ctx.fillRect(Math.round(lowW * 0.4), sandPx - Math.round(depth * 0.78), Math.round(lowW * 0.2), Math.round(depth * 0.78));
    // C자 초승달 화산석 아치 (우측 오픈)
    const mx = Math.round(lowW * 0.48);
    const mr = Math.max(8, Math.round(depth * 0.28));
    ctx.fillStyle = '#6c4d3f';
    ctx.fillRect(mx - mr, sandPx - mr * 2, mr * 2, 4);
    ctx.fillRect(mx - mr - 2, sandPx - mr * 2 + 3, 5, mr * 2 - 4);
    ctx.fillRect(mx - mr, sandPx - 4, mr * 2, 4);
    // 윗부분 연두 이끼 & 중앙 밝은 수초
    ctx.fillStyle = '#a4e042';
    ctx.fillRect(mx - mr + 2, sandPx - mr * 2 - 1, Math.round(mr * 1.1), 2);
    ctx.fillStyle = '#52ba2c';
    ctx.fillRect(mx - 2, sandPx - mr + 2, 8, mr - 2);
  } else if (theme === 'forest') {
    // 원경 나무 & 수풀
    ctx.fillStyle = '#4e5d44';
    for (const u of [0.22, 0.39, 0.58, 0.82]) {
      ctx.fillRect(Math.round(lowW * u), surfacePx, 3, depth);
    }
    // 바위 + 대각선 슬랩
    ctx.fillStyle = '#505852';
    ctx.fillRect(Math.round(lowW * 0.26), sandPx - Math.round(depth * 0.32), Math.round(lowW * 0.18), Math.round(depth * 0.34));
    ctx.fillRect(Math.round(lowW * 0.46), sandPx - Math.round(depth * 0.22), Math.round(lowW * 0.22), Math.round(depth * 0.24));
    // 5개 근경 굵은 나무기둥 + 이끼
    for (const u of [0.14, 0.29, 0.51, 0.74, 0.89]) {
      const tx = Math.round(lowW * u);
      ctx.fillStyle = '#382c20';
      ctx.fillRect(tx - 3, surfacePx, 6, depth + 2);
      ctx.fillStyle = '#4c9628';
      ctx.fillRect(tx - 4, surfacePx + 2, 8, Math.round(depth * 0.2));
    }
  } else if (theme === 'meadow') {
    // 입체 픽셀 흰 구름 2개
    for (const [u, v] of [
      [0.25, 0.26],
      [0.65, 0.22],
    ]) {
      const cx = Math.round(lowW * u);
      const cy = surfacePx + Math.round(depth * v);
      ctx.fillStyle = '#9aa8b4';
      ctx.fillRect(cx - 10, cy + 2, 20, 4);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(cx - 10, cy - 2, 20, 5);
      ctx.fillRect(cx - 6, cy - 5, 11, 4);
    }
    // 언덕 잔디 & 우중단 분재 나무
    ctx.fillStyle = '#4eb420';
    ctx.fillRect(0, sandPx - Math.round(depth * 0.18), lowW, Math.round(depth * 0.2));
    ctx.fillStyle = '#6ad42a';
    ctx.fillRect(Math.round(lowW * 0.4), sandPx - Math.round(depth * 0.26), Math.round(lowW * 0.42), Math.round(depth * 0.12));
    const tx = Math.round(lowW * 0.61);
    const ty = sandPx - Math.round(depth * 0.26);
    ctx.fillStyle = '#584434';
    ctx.fillRect(tx - 1, ty - 7, 3, 8);
    ctx.fillStyle = '#2d7a1c';
    ctx.fillRect(tx - 8, ty - 14, 16, 8);
    ctx.fillStyle = '#7be038';
    ctx.fillRect(tx - 6, ty - 16, 12, 4);
  }
}

export function drawExtraPixelThemeSandOverlay(
  ctx: CanvasRenderingContext2D,
  lowW: number,
  sandH: number,
  getSandLocalY: (x: number) => number,
  theme: ExtraAquascapeTheme
): void {
  const rng = createSeededRng(8419);

  if (theme === 'dutch') {
    for (let x = 0; x < lowW; x++) {
      const sy = getSandLocalY(x);
      ctx.fillStyle = x > lowW * 0.62 && x < lowW * 0.74 ? '#c42c3e' : rng() < 0.5 ? '#8ae034' : '#4a981c';
      ctx.fillRect(x, Math.max(0, sy - 2), 1, 3);
      if (sy + 2 < sandH && rng() < 0.4) {
        ctx.fillStyle = '#326814';
        ctx.fillRect(x, sy + 1, 1, 1);
      }
    }
  } else if (theme === 'moonStone') {
    const cx = Math.round(lowW * 0.5);
    const sy = getSandLocalY(cx);
    ctx.fillStyle = 'rgba(186, 206, 152, 0.32)';
    ctx.fillRect(cx - Math.round(lowW * 0.15), sy, Math.round(lowW * 0.3), 2);
  } else if (theme === 'forest') {
    for (let x = Math.round(lowW * 0.24); x < Math.round(lowW * 0.76); x++) {
      const sy = getSandLocalY(x);
      ctx.fillStyle = rng() < 0.55 ? '#dfce94' : '#bfa66a';
      ctx.fillRect(x, sy, 1, 4);
    }
  } else if (theme === 'meadow') {
    for (let x = 0; x < lowW; x++) {
      const sy = getSandLocalY(x);
      ctx.fillStyle = rng() < 0.5 ? '#7ce234' : '#48ad1c';
      ctx.fillRect(x, Math.max(0, sy - 2), 1, 3);
    }
  }
}
