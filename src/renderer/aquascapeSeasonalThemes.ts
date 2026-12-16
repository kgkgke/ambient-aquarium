import { getSubstrateY } from '../engine/layoutSystem';
import { clamp, createSeededRng } from '../engine/math';
import type { SeasonalAquascapeTheme } from '../services/seasonalSpecial';
import type { WorldBounds } from '../types/aquarium';
import type { ThemeSubstrateColors, ThemeWaterColors } from './aquascapeDraw';
import {
  drawAutumnWinterBackdrop,
  drawAutumnWinterScapeBack,
  drawAutumnWinterScapeFore,
  drawAutumnWinterScapeMid,
} from './aquascapeSeasonalAutumnWinter';

export function getSeasonalThemeWaterColors(
  theme: SeasonalAquascapeTheme
): ThemeWaterColors {
  if (theme === 'springBlossom') {
    return {
      waterTop: '#26687e',
      waterMid: '#184b60',
      waterDeep: '#0d2e3d',
      waterBottom: '#061822',
      topGlowRgb: [255, 206, 224],
    };
  }
  if (theme === 'springButterfly') {
    return {
      waterTop: '#22726a',
      waterMid: '#14524e',
      waterDeep: '#0a3030',
      waterBottom: '#051a1c',
      topGlowRgb: [212, 246, 198],
    };
  }
  if (theme === 'summerBeach') {
    return {
      waterTop: '#168ca8',
      waterMid: '#0e6682',
      waterDeep: '#073f57',
      waterBottom: '#042234',
      topGlowRgb: [164, 242, 255],
    };
  }
  if (theme === 'summerResort') {
    return {
      waterTop: '#10768a',
      waterMid: '#094e62',
      waterDeep: '#052c3b',
      waterBottom: '#02151f',
      topGlowRgb: [142, 246, 226],
    };
  }
  if (theme === 'autumnMaple') {
    return {
      waterTop: '#4e3c2c',
      waterMid: '#34251b',
      waterDeep: '#1d140e',
      waterBottom: '#0d0907',
      topGlowRgb: [248, 194, 118],
    };
  }
  if (theme === 'autumnHalloween') {
    return {
      waterTop: '#22143a',
      waterMid: '#150c28',
      waterDeep: '#0b0618',
      waterBottom: '#05020c',
      topGlowRgb: [214, 154, 255],
    };
  }
  if (theme === 'winterTree') {
    return {
      waterTop: '#0d2842',
      waterMid: '#081b30',
      waterDeep: '#04101e',
      waterBottom: '#020810',
      topGlowRgb: [158, 224, 255],
    };
  }
  // winterVillage
  return {
    waterTop: '#143252',
    waterMid: '#0b2038',
    waterDeep: '#051224',
    waterBottom: '#030914',
    topGlowRgb: [184, 226, 255],
  };
}

export function getSeasonalThemeSubstrateColors(
  theme: SeasonalAquascapeTheme
): ThemeSubstrateColors {
  if (theme === 'springBlossom' || theme === 'springButterfly') {
    return {
      sandBack: '#4c5c3e',
      sandTop: '#7ea256',
      sandMid: '#5a783e',
      sandDeep: '#364828',
      sandBottom: '#1c2616',
      sandRim: 'rgba(255, 214, 232, 0.32)',
      grainLightRgb: 'rgba(255, 222, 236,',
      grainDarkRgb: 'rgba(28, 38, 22,',
      pebbleLight: 'rgba(176, 198, 152, 0.56)',
      pebbleDark: 'rgba(84, 98, 72, 0.66)',
    };
  }
  if (theme === 'summerBeach' || theme === 'summerResort') {
    return {
      sandBack: '#9c8e6c',
      sandTop: '#efe1ba',
      sandMid: '#d2bf92',
      sandDeep: '#98865e',
      sandBottom: '#584b32',
      sandRim: 'rgba(255, 248, 224, 0.42)',
      grainLightRgb: 'rgba(255, 246, 216,',
      grainDarkRgb: 'rgba(92, 76, 52,',
      pebbleLight: 'rgba(228, 212, 180, 0.62)',
      pebbleDark: 'rgba(148, 128, 96, 0.65)',
    };
  }
  if (theme === 'autumnMaple') {
    return {
      sandBack: '#462c1e',
      sandTop: '#784828',
      sandMid: '#56321b',
      sandDeep: '#361e10',
      sandBottom: '#1c0f08',
      sandRim: 'rgba(246, 178, 92, 0.34)',
      grainLightRgb: 'rgba(232, 148, 72,',
      grainDarkRgb: 'rgba(24, 14, 8,',
      pebbleLight: 'rgba(138, 98, 68, 0.58)',
      pebbleDark: 'rgba(66, 44, 30, 0.68)',
    };
  }
  if (theme === 'autumnHalloween') {
    return {
      sandBack: '#221830',
      sandTop: '#36274a',
      sandMid: '#241934',
      sandDeep: '#140e1f',
      sandBottom: '#0a0712',
      sandRim: 'rgba(248, 146, 54, 0.32)',
      grainLightRgb: 'rgba(162, 124, 210,',
      grainDarkRgb: 'rgba(10, 6, 18,',
      pebbleLight: 'rgba(92, 78, 114, 0.6)',
      pebbleDark: 'rgba(38, 28, 52, 0.72)',
    };
  }
  // winterTree / winterVillage: 포근한 설원
  return {
    sandBack: '#94b2ce',
    sandTop: '#edf6ff',
    sandMid: '#c6dff4',
    sandDeep: '#84a6c6',
    sandBottom: '#466282',
    sandRim: 'rgba(255, 255, 255, 0.56)',
    grainLightRgb: 'rgba(255, 255, 255,',
    grainDarkRgb: 'rgba(108, 140, 176,',
    pebbleLight: 'rgba(220, 236, 250, 0.66)',
    pebbleDark: 'rgba(132, 162, 192, 0.66)',
  };
}

export function getSeasonalPixelThemePalette(theme: SeasonalAquascapeTheme): {
  waterBands: [string, string, string, string];
  sandBands: [string, string, string];
} {
  if (theme === 'springBlossom') {
    return {
      waterBands: ['#26687e', '#1a5064', '#0e3242', '#061a24'],
      sandBands: ['#7ea256', '#5a783e', '#364828'],
    };
  }
  if (theme === 'springButterfly') {
    return {
      waterBands: ['#22726a', '#165652', '#0c3434', '#051a1c'],
      sandBands: ['#7ea256', '#5a783e', '#364828'],
    };
  }
  if (theme === 'summerBeach') {
    return {
      waterBands: ['#168ca8', '#0e6682', '#073f57', '#042234'],
      sandBands: ['#efe1ba', '#c8b486', '#8c7a52'],
    };
  }
  if (theme === 'summerResort') {
    return {
      waterBands: ['#10768a', '#094e62', '#052c3b', '#02151f'],
      sandBands: ['#efe1ba', '#c8b486', '#8c7a52'],
    };
  }
  if (theme === 'autumnMaple') {
    return {
      waterBands: ['#4e3c2c', '#34251b', '#1d140e', '#0d0907'],
      sandBands: ['#784828', '#56321b', '#361e10'],
    };
  }
  if (theme === 'autumnHalloween') {
    return {
      waterBands: ['#22143a', '#150c28', '#0b0618', '#05020c'],
      sandBands: ['#36274a', '#241934', '#140e1f'],
    };
  }
  if (theme === 'winterTree') {
    return {
      waterBands: ['#0d2842', '#081b30', '#04101e', '#020810'],
      sandBands: ['#edf6ff', '#c2daf0', '#7e9ec0'],
    };
  }
  return {
    waterBands: ['#143252', '#0b2038', '#051224', '#030914'],
    sandBands: ['#edf6ff', '#c2daf0', '#7e9ec0'],
  };
}

function drawBlossomCluster(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  seed: number,
  colors: readonly string[]
): void {
  const rng = createSeededRng(seed);
  for (let i = 0; i < 16; i++) {
    const px = cx + (rng() - 0.5) * rx * 1.8;
    const py = cy + (rng() - 0.5) * ry * 1.6;
    const pr = clamp(Math.min(rx, ry) * (0.28 + rng() * 0.25), 5, 24);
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

function drawPalmTree(
  ctx: CanvasRenderingContext2D,
  baseX: number,
  baseY: number,
  topX: number,
  topY: number,
  scale = 1
): void {
  ctx.save();
  ctx.strokeStyle = '#6c4e32';
  ctx.lineWidth = 14 * scale;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(baseX, baseY);
  ctx.quadraticCurveTo((baseX + topX) * 0.5 - 22 * scale, (baseY + topY) * 0.5, topX, topY);
  ctx.stroke();

  // 코코넛 2개
  ctx.fillStyle = '#4e341e';
  ctx.beginPath();
  ctx.arc(topX - 5 * scale, topY + 6 * scale, 5.5 * scale, 0, Math.PI * 2);
  ctx.arc(topX + 5 * scale, topY + 7 * scale, 5.5 * scale, 0, Math.PI * 2);
  ctx.fill();

  // 야자수 잎 부채꼴
  for (let i = 0; i < 6; i++) {
    const a = -Math.PI * 0.9 + (i / 5) * Math.PI * 1.8;
    const endX = topX + Math.cos(a) * 68 * scale;
    const endY = topY + Math.sin(a) * 32 * scale + 18 * scale;
    const midX = topX + Math.cos(a) * 36 * scale;
    const midY = topY + Math.sin(a) * 10 * scale - 16 * scale;
    ctx.fillStyle = i % 2 === 0 ? '#2c8a48' : '#3ca85c';
    ctx.beginPath();
    ctx.moveTo(topX, topY);
    ctx.quadraticCurveTo(midX, midY, endX, endY);
    ctx.quadraticCurveTo(midX, midY + 12 * scale, topX, topY);
    ctx.fill();
  }
  ctx.restore();
}

export function drawSeasonalThemeBackdropAtmosphere(
  ctx: CanvasRenderingContext2D,
  bounds: WorldBounds,
  theme: SeasonalAquascapeTheme
): void {
  if (
    theme === 'autumnMaple' ||
    theme === 'autumnHalloween' ||
    theme === 'winterTree' ||
    theme === 'winterVillage'
  ) {
    drawAutumnWinterBackdrop(ctx, bounds, theme);
    return;
  }

  const w = bounds.width;
  const h = bounds.height;
  const surf = bounds.waterSurfaceY;
  const depth = Math.max(120, h - surf);

  if (theme === 'springBlossom' || theme === 'springButterfly') {
    const glow = ctx.createRadialGradient(
      w * 0.5,
      surf + depth * 0.18,
      18,
      w * 0.5,
      surf + depth * 0.36,
      Math.max(w, h) * 0.56
    );
    glow.addColorStop(
      0,
      theme === 'springBlossom'
        ? 'rgba(255, 224, 238, 0.32)'
        : 'rgba(232, 252, 212, 0.28)'
    );
    glow.addColorStop(0.6, 'rgba(132, 210, 198, 0.1)');
    glow.addColorStop(1, 'rgba(12, 46, 56, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, surf, w, h - surf);
  } else {
    // summerBeach / summerResort: 맑은 열대 태양광
    const sunX = w * 0.72;
    const sunY = surf + depth * 0.12;
    const sunGlow = ctx.createRadialGradient(
      sunX,
      sunY,
      12,
      sunX,
      sunY,
      Math.max(w, h) * 0.58
    );
    sunGlow.addColorStop(0, 'rgba(255, 248, 196, 0.42)');
    sunGlow.addColorStop(0.45, 'rgba(98, 226, 246, 0.16)');
    sunGlow.addColorStop(1, 'rgba(8, 72, 102, 0)');
    ctx.fillStyle = sunGlow;
    ctx.fillRect(0, surf, w, h - surf);
  }
}

export function drawSeasonalThemeScapeBack(
  ctx: CanvasRenderingContext2D,
  bounds: WorldBounds,
  theme: SeasonalAquascapeTheme
): void {
  if (
    theme === 'autumnMaple' ||
    theme === 'autumnHalloween' ||
    theme === 'winterTree' ||
    theme === 'winterVillage'
  ) {
    drawAutumnWinterScapeBack(ctx, bounds, theme);
    return;
  }

  const w = bounds.width;
  const sub = bounds.substrateBaseY;
  const depth = Math.max(120, sub - bounds.waterSurfaceY);

  const minX = Math.min(0, bounds.canonicalMinX ?? 0);
  const maxX = Math.max(w, bounds.canonicalMaxX ?? w);
  const leftEdge = Math.min(-1640, minX);
  const rightEdge = Math.max(w + 1640, maxX);

  if (theme === 'springBlossom' || theme === 'springButterfly') {
    // 파스텔 초록 언덕과 원경 꽃구름 (고정 월드 좌표 기반 좌우 파노라마 연장)
    ctx.fillStyle = theme === 'springBlossom' ? '#2c5446' : '#265c42';
    ctx.beginPath();
    if (minX < 0) {
      ctx.moveTo(leftEdge, sub + 8);
      ctx.lineTo(leftEdge, sub - depth * 0.2);
      ctx.quadraticCurveTo(-1180, sub - depth * 0.3, -680, sub - depth * 0.18);
      ctx.quadraticCurveTo(-260, sub - depth * 0.28, 0, sub - depth * 0.12);
    } else {
      ctx.moveTo(0, sub + 8);
      ctx.lineTo(0, sub - depth * 0.12);
    }
    ctx.quadraticCurveTo(w * 0.26, sub - depth * 0.34, w * 0.56, sub - depth * 0.2);
    ctx.quadraticCurveTo(w * 0.84, sub - depth * 0.38, w, sub - depth * 0.16);
    if (maxX > w) {
      ctx.quadraticCurveTo(w + 340, sub - depth * 0.08, w + 780, sub - depth * 0.28);
      ctx.quadraticCurveTo(w + 1220, sub - depth * 0.14, rightEdge, sub - depth * 0.24);
      ctx.lineTo(rightEdge, sub + 8);
    } else {
      ctx.lineTo(w, sub + 8);
    }
    ctx.closePath();
    ctx.fill();

    if (theme === 'springBlossom') {
      drawBlossomCluster(ctx, w * 0.18, sub - depth * 0.42, w * 0.12, depth * 0.14, 111, [
        'rgba(255, 196, 220, 0.48)',
        'rgba(255, 224, 236, 0.42)',
      ]);
      drawBlossomCluster(ctx, w * 0.82, sub - depth * 0.44, w * 0.13, depth * 0.14, 112, [
        'rgba(255, 196, 220, 0.48)',
        'rgba(255, 224, 236, 0.42)',
      ]);
    }
  } else {
    // summerBeach / summerResort: 멀리 보이는 열대 섬 능선과 하얀 뭉게구름 (고정 월드 좌표 기반 좌우 파노라마 연장)
    ctx.fillStyle = '#0d4e58';
    ctx.beginPath();
    if (minX < 0) {
      ctx.moveTo(leftEdge, sub + 8);
      ctx.lineTo(leftEdge, sub - depth * 0.16);
      ctx.quadraticCurveTo(-1160, sub - depth * 0.22, -680, sub - depth * 0.12);
      ctx.quadraticCurveTo(-280, sub - depth * 0.22, 0, sub - depth * 0.08);
    } else {
      ctx.moveTo(0, sub + 8);
      ctx.lineTo(0, sub - depth * 0.08);
    }
    ctx.quadraticCurveTo(w * 0.2, sub - depth * 0.26, w * 0.44, sub - depth * 0.12);
    ctx.quadraticCurveTo(w * 0.72, sub - depth * 0.28, w, sub - depth * 0.14);
    if (maxX > w) {
      ctx.quadraticCurveTo(w + 360, sub - depth * 0.08, w + 820, sub - depth * 0.24);
      ctx.quadraticCurveTo(w + 1240, sub - depth * 0.1, rightEdge, sub - depth * 0.2);
      ctx.lineTo(rightEdge, sub + 8);
    } else {
      ctx.lineTo(w, sub + 8);
    }
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(246, 252, 255, 0.34)';
    for (const [cx, cy, r] of [
      [w * 0.22, bounds.waterSurfaceY + depth * 0.14, 28],
      [w * 0.25, bounds.waterSurfaceY + depth * 0.13, 34],
      [w * 0.58, bounds.waterSurfaceY + depth * 0.18, 24],
      [w * 0.61, bounds.waterSurfaceY + depth * 0.17, 30],
    ]) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export function drawSeasonalThemeScapeMid(
  ctx: CanvasRenderingContext2D,
  bounds: WorldBounds,
  theme: SeasonalAquascapeTheme
): void {
  if (
    theme === 'autumnMaple' ||
    theme === 'autumnHalloween' ||
    theme === 'winterTree' ||
    theme === 'winterVillage'
  ) {
    drawAutumnWinterScapeMid(ctx, bounds, theme);
    return;
  }

  const w = bounds.width;
  const sub = bounds.substrateBaseY;
  const depth = Math.max(120, sub - bounds.waterSurfaceY);

  if (theme === 'springBlossom') {
    // 좌우 풍성한 벚나무 아치
    const bark = '#4d322b';
    ctx.strokeStyle = bark;
    ctx.lineCap = 'round';
    ctx.lineWidth = w * 0.025;
    ctx.beginPath();
    ctx.moveTo(w * 0.14, getSubstrateY(w * 0.14, bounds) + 6);
    ctx.quadraticCurveTo(w * 0.18, sub - depth * 0.42, w * 0.34, sub - depth * 0.64);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(w * 0.86, getSubstrateY(w * 0.86, bounds) + 6);
    ctx.quadraticCurveTo(w * 0.82, sub - depth * 0.42, w * 0.66, sub - depth * 0.64);
    ctx.stroke();

    const sakuraPalette = ['#ffbfd6', '#ff9ec4', '#ffe4ee', '#ff85b4'];
    drawBlossomCluster(ctx, w * 0.26, sub - depth * 0.64, w * 0.18, depth * 0.17, 2101, sakuraPalette);
    drawBlossomCluster(ctx, w * 0.74, sub - depth * 0.64, w * 0.18, depth * 0.17, 2102, sakuraPalette);
    drawBlossomCluster(ctx, w * 0.5, sub - depth * 0.72, w * 0.12, depth * 0.1, 2103, sakuraPalette);

    // 벚꽃 석등 & 분홍 나무 벤치 실루엣
    ctx.fillStyle = '#68625e';
    const lx = w * 0.78;
    const ly = getSubstrateY(lx, bounds) + 4;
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
  } else if (theme === 'springButterfly') {
    // 중앙 원형 꽃 아치 (목재 격자 + 장미·데이지 덩굴)
    const archX = w * 0.5;
    const archBot = getSubstrateY(archX, bounds) + 4;
    const archR = Math.min(w * 0.18, depth * 0.44);
    ctx.strokeStyle = '#d4b48c';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(archX, archBot - archR * 0.72, archR, Math.PI, 0);
    ctx.moveTo(archX - archR, archBot - archR * 0.72);
    ctx.lineTo(archX - archR, archBot);
    ctx.moveTo(archX + archR, archBot - archR * 0.72);
    ctx.lineTo(archX + archR, archBot);
    ctx.stroke();

    const archFlowers = ['#ff8fb4', '#ffd858', '#c69cff', '#ff7096'];
    for (let i = 0; i <= 10; i++) {
      const a = Math.PI + (i / 10) * Math.PI;
      const fx = archX + Math.cos(a) * archR;
      const fy = archBot - archR * 0.72 + Math.sin(a) * archR;
      drawFivePetalFlower(ctx, fx, fy, 11, archFlowers[i % archFlowers.length], '#ffe668');
    }

    // 좌우 화분 & 꽃덤불
    drawBlossomCluster(ctx, w * 0.18, sub - depth * 0.24, w * 0.12, depth * 0.16, 2201, ['#469c46', '#72c852', '#ff8fb4', '#ffd858']);
    drawBlossomCluster(ctx, w * 0.82, sub - depth * 0.24, w * 0.12, depth * 0.16, 2202, ['#469c46', '#72c852', '#c89cff', '#ff96b6']);
  } else if (theme === 'summerBeach') {
    // 좌측 야자수 & 중앙 줄무늬 비치 파라솔 + 서핑보드
    drawPalmTree(ctx, w * 0.16, getSubstrateY(w * 0.16, bounds) + 4, w * 0.24, sub - depth * 0.64, clamp(depth / 380, 0.85, 1.35));

    // 비치 파라솔
    const px = w * 0.72;
    const py = getSubstrateY(px, bounds) + 4;
    const topY = py - depth * 0.34;
    ctx.strokeStyle = '#d8c298';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px + 8, topY);
    ctx.stroke();

    const canopyX = px + 8;
    const canopyW = w * 0.095;
    for (let s = 0; s < 5; s++) {
      ctx.fillStyle = s % 2 === 0 ? '#ff5848' : '#fff8ec';
      ctx.beginPath();
      ctx.moveTo(canopyX, topY - 12);
      ctx.lineTo(canopyX - canopyW + (s / 5) * canopyW * 2, topY + 24);
      ctx.lineTo(canopyX - canopyW + ((s + 1) / 5) * canopyW * 2, topY + 24);
      ctx.closePath();
      ctx.fill();
    }

    // 세워둔 서핑보드 2개
    for (const [bx, tilt, c1, c2] of [
      [w * 0.85, 0.16, '#2cd8e8', '#ffe458'],
      [w * 0.89, 0.24, '#ff6884', '#ffffff'],
    ] as const) {
      const by = getSubstrateY(bx, bounds) + 6;
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(tilt);
      ctx.fillStyle = c1;
      ctx.beginPath();
      ctx.ellipse(0, -34, 10, 38, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = c2;
      ctx.fillRect(-2.5, -68, 5, 68);
      ctx.restore();
    }
  } else {
    // summerResort: 수상 목조 부두 & 방갈로 오두막 + 양측 야자수
    const dockY = sub - depth * 0.24;
    ctx.fillStyle = '#5c3c24';
    for (const postX of [w * 0.26, w * 0.38, w * 0.5, w * 0.62, w * 0.74]) {
      ctx.fillRect(postX - 5, dockY, 10, sub - dockY + 12);
    }
    ctx.fillStyle = '#8e623c';
    ctx.fillRect(w * 0.22, dockY - 8, w * 0.56, 11);

    // 수상 방갈로
    const bx = w * 0.5;
    ctx.fillStyle = '#c49664';
    ctx.fillRect(bx - w * 0.08, dockY - depth * 0.22, w * 0.16, depth * 0.22 - 8);
    // 등불 글로우
    const warmGlow = ctx.createRadialGradient(bx, dockY - depth * 0.12, 2, bx, dockY - depth * 0.12, 34);
    warmGlow.addColorStop(0, 'rgba(255, 224, 132, 0.72)');
    warmGlow.addColorStop(1, 'rgba(255, 190, 72, 0)');
    ctx.fillStyle = warmGlow;
    ctx.beginPath();
    ctx.arc(bx, dockY - depth * 0.12, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffdf88';
    ctx.fillRect(bx - 12, dockY - depth * 0.16, 24, 18);

    // 초가지붕
    ctx.fillStyle = '#b48036';
    ctx.beginPath();
    ctx.moveTo(bx - w * 0.115, dockY - depth * 0.21);
    ctx.lineTo(bx, dockY - depth * 0.38);
    ctx.lineTo(bx + w * 0.115, dockY - depth * 0.21);
    ctx.closePath();
    ctx.fill();

    drawPalmTree(ctx, w * 0.12, getSubstrateY(w * 0.12, bounds) + 4, w * 0.18, sub - depth * 0.6, clamp(depth / 380, 0.85, 1.3));
    drawPalmTree(ctx, w * 0.88, getSubstrateY(w * 0.88, bounds) + 4, w * 0.82, sub - depth * 0.58, clamp(depth / 380, 0.85, 1.3));
  }
}

export function drawSeasonalThemeScapeFore(
  ctx: CanvasRenderingContext2D,
  bounds: WorldBounds,
  theme: SeasonalAquascapeTheme
): void {
  if (
    theme === 'autumnMaple' ||
    theme === 'autumnHalloween' ||
    theme === 'winterTree' ||
    theme === 'winterVillage'
  ) {
    drawAutumnWinterScapeFore(ctx, bounds, theme);
    return;
  }

  const w = bounds.width;
  const rng = createSeededRng(theme === 'springBlossom' ? 7101 : theme === 'springButterfly' ? 7201 : theme === 'summerBeach' ? 7301 : 7401);

  if (theme === 'springBlossom' || theme === 'springButterfly') {
    const colors =
      theme === 'springBlossom'
        ? ['#ffb6d0', '#ffe4ee', '#ff88b2']
        : ['#ff8fb4', '#ffe258', '#c69cff', '#ffffff'];
    for (let i = 0; i < 48; i++) {
      const fx = rng() * w;
      const fy = getSubstrateY(fx, bounds) + rng() * 14;
      drawFivePetalFlower(ctx, fx, fy, 4 + rng() * 4.5, colors[i % colors.length], '#ffe668');
    }
  } else {
    // summerBeach / summerResort: 비치볼 + 불가사리 + 조개껍데기
    const ballX = theme === 'summerBeach' ? w * 0.56 : w * 0.22;
    const ballY = getSubstrateY(ballX, bounds) - 6;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ballX, ballY, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff5448';
    ctx.beginPath();
    ctx.moveTo(ballX, ballY);
    ctx.arc(ballX, ballY, 13, -Math.PI * 0.7, -Math.PI * 0.15);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#28a8ff';
    ctx.beginPath();
    ctx.moveTo(ballX, ballY);
    ctx.arc(ballX, ballY, 13, 0.15 * Math.PI, 0.75 * Math.PI);
    ctx.closePath();
    ctx.fill();

    // 불가사리
    for (const [sx, col] of [
      [w * 0.28, '#f06844'],
      [w * 0.8, '#ff9848'],
    ] as const) {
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
  }
}
