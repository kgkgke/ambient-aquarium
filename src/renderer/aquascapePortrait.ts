import { AQUASCAPE_REF_WIDTH } from '../engine/layoutSystem';
import { createSeededRng } from '../engine/math';
import { isSeasonalAquascapeTheme } from '../services/seasonalSpecial';
import {
  drawSeasonalPortraitBack,
  drawSeasonalPortraitFore,
  drawSeasonalPortraitMid,
} from './aquascapeSeasonalPortrait';
import type {
  AquascapeTheme,
  PortraitFrame,
  SeasonPalette,
  WorldBounds,
} from '../types/aquarium';

/**
 * 스마트폰·태블릿 세로 화면에서 기존 15종 아쿠아스케이프의 위쪽 빈 공간을
 * 각 테마 고유의 수직(상·중·하) 3단 구도로 채우는 프로시저럴 렌더 모듈.
 * (shadowBlur 및 ctx.filter는 일절 사용하지 않는다.)
 */

interface CliffColors {
  top: string;
  mid: string;
  bot: string;
  ridge: string;
  crack: string;
}

interface BranchColors {
  dark: string;
  mid: string;
  light: string;
}

function interpY(pf: PortraitFrame, t: number): number {
  return pf.topY + t * pf.extraHeight;
}

function drawPortraitCliffWall(
  ctx: CanvasRenderingContext2D,
  pf: PortraitFrame,
  side: 'left' | 'right',
  topRatio: number,
  botY: number,
  reachRatios: number[],
  seed: number,
  colors: CliffColors,
  opacity = 1
): void {
  const rng = createSeededRng(seed);
  const topY = Math.min(pf.ceilingY - 10, interpY(pf, topRatio));
  const outerX =
    side === 'left'
      ? Math.min(-14, pf.leftX - 24)
      : Math.max(AQUASCAPE_REF_WIDTH + 14, pf.rightX + 24);
  const edgeX = side === 'left' ? pf.leftX : pf.rightX;
  const dir = side === 'left' ? 1 : -1;

  const profile: Array<[number, number]> = [];
  const count = reachRatios.length;
  for (let i = 0; i < count; i++) {
    const t = count <= 1 ? 0 : i / (count - 1);
    const y = topY + t * (botY - topY);
    const rx = edgeX + dir * pf.width * reachRatios[i] + (rng() - 0.5) * pf.width * 0.018;
    profile.push([rx, y]);
  }

  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.beginPath();
  ctx.moveTo(outerX, topY);
  for (const [px, py] of profile) {
    ctx.lineTo(px, py);
  }
  ctx.lineTo(outerX, botY);
  ctx.closePath();

  const innerExtentX = edgeX + dir * pf.width * Math.max(...reachRatios, 0.25);
  const grad = ctx.createLinearGradient(
    outerX,
    topY,
    innerExtentX,
    botY
  );
  grad.addColorStop(0, colors.bot);
  grad.addColorStop(0.55, colors.mid);
  grad.addColorStop(1, colors.top);
  ctx.fillStyle = grad;
  ctx.fill();

  // 능선 하이라이트
  ctx.strokeStyle = colors.ridge;
  ctx.lineWidth = Math.max(1.5, pf.width * 0.0045);
  ctx.lineJoin = 'round';
  ctx.beginPath();
  for (let i = 0; i < profile.length; i++) {
    const [px, py] = profile[i];
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();

  // 계단식 균열 음영선
  ctx.strokeStyle = colors.crack;
  ctx.lineWidth = Math.max(1.1, pf.width * 0.0032);
  for (let i = 1; i < profile.length - 1; i++) {
    const [px, py] = profile[i];
    const inward = dir * pf.width * (0.08 + rng() * 0.1);
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px - inward, py + 12 + rng() * 18);
    ctx.stroke();
  }

  ctx.restore();
}

function drawPortraitMossCluster(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  seed: number,
  darkC: string,
  midC: string,
  lightC: string,
  alpha = 0.94
): void {
  const rng = createSeededRng(seed);
  const safeRx = Math.max(8, rx);
  const safeRy = Math.max(6, ry);
  ctx.save();
  ctx.globalAlpha = alpha;
  const puffs = 7;
  for (let i = 0; i < puffs; i++) {
    const t = i / (puffs - 1) - 0.5;
    const px = cx + t * safeRx * 1.35 + (rng() - 0.5) * safeRx * 0.16;
    const py = cy - (1 - t * t * 3.1) * safeRy * 0.25 + (rng() - 0.5) * safeRy * 0.2;
    const pr = Math.max(4, safeRx * (0.28 + rng() * 0.18));
    const pry = Math.max(3, safeRy * (0.45 + rng() * 0.24));

    const g = ctx.createRadialGradient(px, py - pry * 0.35, 1, px, py, Math.max(pr, pry));
    g.addColorStop(0, lightC);
    g.addColorStop(0.55, midC);
    g.addColorStop(1, darkC);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(px, py, pr, pry, (rng() - 0.5) * 0.25, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawPortraitFloatingIsland(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number,
  h: number,
  seed: number,
  stoneColors: CliffColors,
  mossColors: { dark: string; mid: string; light: string }
): void {
  const rng = createSeededRng(seed);
  const rx = Math.max(24, w * 0.5);
  const ry = Math.max(16, h * 0.5);

  ctx.save();
  // 하단 현무암/청룡석 부유 섬 폴리곤
  ctx.beginPath();
  ctx.moveTo(cx - rx, cy - ry * 0.12);
  ctx.quadraticCurveTo(cx - rx * 0.85, cy + ry * 0.55, cx - rx * 0.25, cy + ry * 0.92);
  ctx.lineTo(cx + rx * 0.08, cy + ry * 1.04);
  ctx.lineTo(cx + rx * 0.42, cy + ry * 0.78);
  ctx.quadraticCurveTo(cx + rx * 0.9, cy + ry * 0.36, cx + rx, cy - ry * 0.1);
  ctx.quadraticCurveTo(cx, cy - ry * 0.48, cx - rx, cy - ry * 0.12);
  ctx.closePath();

  const stoneGrad = ctx.createLinearGradient(cx, cy - ry * 0.5, cx, cy + ry);
  stoneGrad.addColorStop(0, stoneColors.top);
  stoneGrad.addColorStop(0.52, stoneColors.mid);
  stoneGrad.addColorStop(1, stoneColors.bot);
  ctx.fillStyle = stoneGrad;
  ctx.fill();

  ctx.strokeStyle = stoneColors.ridge;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // 암석 음영 크랙
  ctx.strokeStyle = stoneColors.crack;
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 3; i++) {
    const sx = cx + (i - 1) * rx * 0.42;
    ctx.beginPath();
    ctx.moveTo(sx, cy - ry * 0.04);
    ctx.lineTo(sx + (rng() - 0.5) * rx * 0.22, cy + ry * (0.48 + rng() * 0.28));
    ctx.stroke();
  }

  // 아래로 짧게 드리운 수염 뿌리
  ctx.strokeStyle = 'rgba(130, 146, 128, 0.34)';
  ctx.lineWidth = 1.1;
  for (let r = 0; r < 6; r++) {
    const rx0 = cx + (r / 5 - 0.5) * rx * 1.25;
    const ry0 = cy + ry * (0.45 + (r % 2) * 0.2);
    const len = ry * (0.55 + rng() * 0.7);
    ctx.beginPath();
    ctx.moveTo(rx0, ry0);
    ctx.quadraticCurveTo(rx0 + (rng() - 0.5) * 14, ry0 + len * 0.5, rx0 + (rng() - 0.5) * 10, ry0 + len);
    ctx.stroke();
  }

  // 상단 벨벳 이끼 돔
  drawPortraitMossCluster(
    ctx,
    cx,
    cy - ry * 0.26,
    rx * 0.94,
    ry * 0.46,
    seed + 31,
    mossColors.dark,
    mossColors.mid,
    mossColors.light
  );
  ctx.restore();
}

function drawPortraitOverhangBranch(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  cx1: number,
  cy1: number,
  cx2: number,
  cy2: number,
  x1: number,
  y1: number,
  wStart: number,
  wEnd: number,
  colors: BranchColors,
  mossColors?: { dark: string; mid: string; light: string },
  seed = 101
): void {
  const steps = 12;
  const leftSide: Array<[number, number]> = [];
  const rightSide: Array<[number, number]> = [];
  const centerPts: Array<[number, number]> = [];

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
    const hw = Math.max(1.2, (wStart + (wEnd - wStart) * t) * 0.5);
    centerPts.push([px, py]);
    leftSide.push([px + nx * hw, py + ny * hw]);
    rightSide.push([px - nx * hw, py - ny * hw]);
  }

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(leftSide[0][0], leftSide[0][1]);
  for (let i = 1; i < leftSide.length; i++) ctx.lineTo(leftSide[i][0], leftSide[i][1]);
  for (let i = rightSide.length - 1; i >= 0; i--) ctx.lineTo(rightSide[i][0], rightSide[i][1]);
  ctx.closePath();

  const grad = ctx.createLinearGradient(x0, y0, x1, y1);
  grad.addColorStop(0, colors.dark);
  grad.addColorStop(0.55, colors.mid);
  grad.addColorStop(1, colors.light);
  ctx.fillStyle = grad;
  ctx.fill();

  // 나무껍질 하이라이트 결
  ctx.strokeStyle = 'rgba(220, 210, 188, 0.16)';
  ctx.lineWidth = Math.max(1, wEnd * 0.25);
  ctx.beginPath();
  for (let i = 0; i < centerPts.length; i++) {
    const [px, py] = centerPts[i];
    if (i === 0) ctx.moveTo(px, py - 1.5);
    else ctx.lineTo(px, py - 1.5);
  }
  ctx.stroke();
  ctx.restore();

  if (mossColors) {
    const [mx1, my1] = centerPts[Math.floor(steps * 0.58)];
    const [mx2, my2] = centerPts[Math.floor(steps * 0.78)];
    drawPortraitMossCluster(
      ctx,
      mx1,
      my1 - wStart * 0.22,
      Math.max(16, wStart * 0.9),
      Math.max(10, wStart * 0.48),
      seed + 11,
      mossColors.dark,
      mossColors.mid,
      mossColors.light
    );
    drawPortraitMossCluster(
      ctx,
      mx2,
      my2 - wStart * 0.15,
      Math.max(12, wStart * 0.65),
      Math.max(8, wStart * 0.36),
      seed + 23,
      mossColors.dark,
      mossColors.mid,
      mossColors.light
    );
  }
}

function drawPortraitSeaFan(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  len: number,
  thickness: number,
  depth: number,
  color: string,
  tipColor: string,
  rng: () => number
): void {
  if (depth <= 0 || len < 4) return;
  const ex = x + Math.cos(angle) * len;
  const ey = y + Math.sin(angle) * len;
  ctx.strokeStyle = depth === 1 ? tipColor : color;
  ctx.lineWidth = Math.max(0.8, thickness);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(ex, ey);
  ctx.stroke();

  if (depth === 1) {
    ctx.fillStyle = tipColor;
    ctx.beginPath();
    ctx.arc(ex, ey, Math.max(1.2, thickness * 1.15), 0, Math.PI * 2);
    ctx.fill();
  }

  const branchCount = 2;
  for (let i = 0; i < branchCount; i++) {
    const spread = (i === 0 ? -1 : 1) * (0.28 + rng() * 0.24);
    drawPortraitSeaFan(
      ctx,
      ex,
      ey,
      angle + spread,
      len * (0.7 + rng() * 0.12),
      thickness * 0.72,
      depth - 1,
      color,
      tipColor,
      rng
    );
  }
}

function drawPortraitCoralShelf(
  ctx: CanvasRenderingContext2D,
  pf: PortraitFrame,
  side: 'left' | 'right',
  anchorT: number,
  reachRatio: number,
  thicknessRatio: number,
  seed: number,
  rockColors: CliffColors,
  coralColors: Array<{ stem: string; tip: string }>,
  glowMode = false
): void {
  const rng = createSeededRng(seed);
  const outerX =
    side === 'left'
      ? Math.min(-14, pf.leftX - 24)
      : Math.max(AQUASCAPE_REF_WIDTH + 14, pf.rightX + 24);
  const edgeX = side === 'left' ? pf.leftX : pf.rightX;
  const dir = side === 'left' ? 1 : -1;
  const shelfY = interpY(pf, anchorT);
  const shelfW = pf.width * reachRatio;
  const tipX = edgeX + dir * shelfW;
  const thick = Math.max(18, pf.extraHeight * thicknessRatio);

  ctx.save();
  // 선반 바위
  ctx.beginPath();
  ctx.moveTo(outerX, shelfY - thick * 0.22);
  ctx.quadraticCurveTo(
    edgeX + dir * shelfW * 0.55,
    shelfY - thick * 0.34,
    tipX,
    shelfY + thick * 0.08
  );
  ctx.quadraticCurveTo(
    edgeX + dir * shelfW * 0.58,
    shelfY + thick * 0.72,
    outerX,
    shelfY + thick * 0.95
  );
  ctx.closePath();

  const grad = ctx.createLinearGradient(outerX, shelfY - thick * 0.3, tipX, shelfY + thick);
  grad.addColorStop(0, rockColors.bot);
  grad.addColorStop(0.6, rockColors.mid);
  grad.addColorStop(1, rockColors.top);
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.strokeStyle = rockColors.ridge;
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // 선반 위 산호 군락
  const coralSpots = [0.22, 0.52, 0.78];
  for (let i = 0; i < coralSpots.length; i++) {
    const cx = edgeX + dir * shelfW * coralSpots[i];
    const cy = shelfY - thick * (0.24 - i * 0.04);
    const col = coralColors[i % coralColors.length];
    if (i % 2 === 0) {
      drawPortraitSeaFan(
        ctx,
        cx,
        cy + 2,
        -Math.PI * 0.5 + dir * 0.22,
        Math.max(14, thick * (0.48 + rng() * 0.22)),
        3.2,
        4,
        col.stem,
        col.tip,
        rng
      );
    } else {
      // 둥근 브레인/말미잘 쿠션
      const crx = Math.max(12, shelfW * 0.16);
      const cry = Math.max(8, thick * 0.32);
      const cg = ctx.createRadialGradient(cx, cy - cry * 0.2, 2, cx, cy, Math.max(crx, cry));
      cg.addColorStop(0, col.tip);
      cg.addColorStop(0.7, col.stem);
      cg.addColorStop(1, rockColors.bot);
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.ellipse(cx, cy, crx, cry, 0, Math.PI, Math.PI * 2);
      ctx.fill();
    }
    if (glowMode) {
      ctx.fillStyle = col.tip;
      ctx.globalAlpha = 0.7;
      for (let d = 0; d < 4; d++) {
        ctx.beginPath();
        ctx.arc(cx + (rng() - 0.5) * 26, cy - rng() * 22, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  }
  ctx.restore();
}

function drawPortraitStemCurtain(
  ctx: CanvasRenderingContext2D,
  baseX: number,
  bottomY: number,
  topY: number,
  count: number,
  spread: number,
  leanX: number,
  stemColor: string,
  leafColor: string,
  tipColor: string | null,
  seed: number,
  alpha = 0.85,
  withLeafPairs = true
): void {
  const rng = createSeededRng(seed);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.lineCap = 'round';

  for (let i = 0; i < count; i++) {
    const u = count <= 1 ? 0 : i / (count - 1) - 0.5;
    const x0 = baseX + u * spread + (rng() - 0.5) * 6;
    const thisTop = topY + rng() * Math.max(18, (bottomY - topY) * 0.22);
    const h = Math.max(30, bottomY - thisTop);
    const x1 = x0 + leanX * (0.7 + rng() * 0.6);
    const cpx = (x0 + x1) * 0.5 + (rng() - 0.5) * 22;
    const cpy = bottomY - h * 0.52;

    ctx.strokeStyle = stemColor;
    ctx.lineWidth = withLeafPairs ? 2.1 : 3.2;
    ctx.beginPath();
    ctx.moveTo(x0, bottomY);
    ctx.quadraticCurveTo(cpx, cpy, x1, thisTop);
    ctx.stroke();

    if (withLeafPairs) {
      const steps = 6;
      for (let s = 1; s <= steps; s++) {
        const t = s / (steps + 1);
        const omt = 1 - t;
        const lx = omt * omt * x0 + 2 * omt * t * cpx + t * t * x1;
        const ly = omt * omt * bottomY + 2 * omt * t * cpy + t * t * thisTop;
        const isTip = tipColor !== null && s >= steps - 1;
        ctx.fillStyle = isTip ? tipColor : leafColor;
        const lw = 6.5 - t * 2.2;
        const lh = 2.6 - t * 0.6;
        ctx.beginPath();
        ctx.ellipse(lx - lw * 0.7, ly, lw, lh, -0.45, 0, Math.PI * 2);
        ctx.ellipse(lx + lw * 0.7, ly, lw, lh, 0.45, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.restore();
}

function drawPortraitHangingVines(
  ctx: CanvasRenderingContext2D,
  pf: PortraitFrame,
  side: 'left' | 'right',
  count: number,
  maxDropRatio: number,
  seed: number,
  vineColor: string,
  leafColor?: string,
  alpha = 0.78
): void {
  const rng = createSeededRng(seed);
  const startY = pf.ceilingY - 6;
  const edgeX = side === 'left' ? pf.leftX : pf.rightX;
  const dir = side === 'left' ? 1 : -1;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    const x = edgeX + dir * pf.width * (0.03 + (i / Math.max(1, count - 1)) * 0.24);
    const len = pf.extraHeight * (0.16 + rng() * maxDropRatio) + (pf.topY - pf.ceilingY);
    const endX = x + (rng() - 0.5) * 24;
    const endY = startY + len;
    const ctrlX = (x + endX) * 0.5 + (rng() - 0.5) * 18;
    const ctrlY = startY + len * 0.52;

    ctx.strokeStyle = vineColor;
    ctx.lineWidth = 1.6 + rng() * 1.2;
    ctx.beginPath();
    ctx.moveTo(x, startY);
    ctx.quadraticCurveTo(ctrlX, ctrlY, endX, endY);
    ctx.stroke();

    if (leafColor) {
      ctx.fillStyle = leafColor;
      const leaves = 4;
      for (let k = 1; k <= leaves; k++) {
        const t = k / (leaves + 1);
        const omt = 1 - t;
        const lx = omt * omt * x + 2 * omt * t * ctrlX + t * t * endX;
        const ly = omt * omt * startY + 2 * omt * t * ctrlY + t * t * endY;
        ctx.beginPath();
        ctx.ellipse(lx + (k % 2 === 0 ? -4 : 4), ly, 5.2, 2.2, k % 2 === 0 ? -0.5 : 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.restore();
}

function drawPortraitAnubiasRosette(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  seed: number,
  darkLeaf: string,
  brightLeaf: string
): void {
  const rng = createSeededRng(seed);
  const safeR = Math.max(10, radius);
  const count = 8;
  for (let i = 0; i < count; i++) {
    const ang = -Math.PI * 0.94 + (i / (count - 1)) * Math.PI * 0.88 + (rng() - 0.5) * 0.14;
    const len = safeR * (0.65 + rng() * 0.35);
    const leafW = len * 0.34;
    const lx = cx + Math.cos(ang) * len * 0.54;
    const ly = cy + Math.sin(ang) * len * 0.54;

    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(ang);
    ctx.fillStyle = i % 2 === 0 ? darkLeaf : brightLeaf;
    ctx.beginPath();
    ctx.ellipse(0, 0, len * 0.5, leafW, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawPortraitBroadleafBush(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  seed: number,
  darkC: string,
  midC: string,
  tipC: string
): void {
  const rng = createSeededRng(seed);
  const safeRx = Math.max(16, rx);
  const safeRy = Math.max(14, ry);
  ctx.save();
  const count = 16;
  for (let i = 0; i < count; i++) {
    const ang = rng() * Math.PI * 2;
    const dist = Math.sqrt(rng());
    const px = cx + Math.cos(ang) * safeRx * 0.72 * dist;
    const py = cy + Math.sin(ang) * safeRy * 0.64 * dist;
    const r = Math.max(5, safeRx * (0.16 + rng() * 0.14));
    ctx.fillStyle = py < cy - safeRy * 0.14 ? tipC : dist > 0.55 ? midC : darkC;
    ctx.beginPath();
    ctx.ellipse(px, py, r, r * 0.72, (rng() - 0.5) * 0.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawPortraitCloud(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number,
  h: number,
  alpha = 0.94
): void {
  const safeW = Math.max(48, w);
  const safeH = Math.max(24, h);
  ctx.save();
  ctx.globalAlpha = alpha;

  ctx.fillStyle = '#9aa8b4';
  ctx.beginPath();
  ctx.ellipse(cx, cy + safeH * 0.2, safeW * 0.45, safeH * 0.24, 0, 0, Math.PI * 2);
  ctx.fill();

  const puffsBottom: Array<[number, number, number]> = [
    [-0.3, 0.12, 0.22],
    [-0.1, 0.16, 0.26],
    [0.14, 0.15, 0.24],
    [0.32, 0.1, 0.2],
  ];
  ctx.fillStyle = '#c4cfd9';
  for (const [ux, uy, ur] of puffsBottom) {
    ctx.beginPath();
    ctx.arc(cx + ux * safeW, cy + uy * safeH, ur * safeW * 0.55, 0, Math.PI * 2);
    ctx.fill();
  }

  const puffsTop: Array<[number, number, number]> = [
    [-0.28, 0.0, 0.22],
    [-0.1, -0.18, 0.28],
    [0.12, -0.22, 0.3],
    [0.3, -0.02, 0.22],
    [0.0, -0.04, 0.26],
  ];
  for (const [ux, uy, ur] of puffsTop) {
    const px = cx + ux * safeW;
    const py = cy + uy * safeH;
    const r = Math.max(4, ur * safeW * 0.55);
    const g = ctx.createRadialGradient(px - r * 0.22, py - r * 0.3, r * 0.1, px, py, r * 1.05);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.7, '#eef3f7');
    g.addColorStop(1, '#cad4de');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawPortraitWeepingTree(
  ctx: CanvasRenderingContext2D,
  pf: PortraitFrame,
  trunkX: number,
  trunkY: number,
  canopyRadius: number,
  seed: number
): void {
  const rng = createSeededRng(seed);
  const safeR = Math.max(36, canopyRadius);
  const outerRight = Math.max(AQUASCAPE_REF_WIDTH + 12, pf.rightX + 24);
  // 오른쪽 절벽에서 우아하게 아치를 그리는 분재 가지
  drawPortraitOverhangBranch(
    ctx,
    outerRight,
    trunkY - pf.extraHeight * 0.1,
    pf.rightX - pf.width * 0.04,
    trunkY - pf.extraHeight * 0.06,
    trunkX + safeR * 0.45,
    trunkY - safeR * 0.15,
    trunkX - safeR * 0.15,
    trunkY + safeR * 0.04,
    38,
    14,
    { dark: '#2e1d12', mid: '#4e3321', light: '#704b33' }
  );

  // 풍성한 초록 수관
  drawPortraitMossCluster(
    ctx,
    trunkX,
    trunkY - safeR * 0.26,
    safeR * 1.15,
    safeR * 0.62,
    seed + 9,
    '#1f5c18',
    '#4ea82e',
    '#8ee44c',
    0.96
  );

  // 드리운 수양버들 잎 커튼 + 파스텔 꽃잎 포인트
  for (let i = 0; i < 14; i++) {
    const u = i / 13 - 0.5;
    const vx = trunkX + u * safeR * 1.65;
    const vy0 = trunkY - safeR * 0.05;
    const len = safeR * (0.45 + rng() * 0.58);
    ctx.strokeStyle = i % 2 === 0 ? '#3d8f28' : '#6acc42';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(vx, vy0);
    ctx.quadraticCurveTo(vx + u * 8, vy0 + len * 0.5, vx + (rng() - 0.5) * 6, vy0 + len);
    ctx.stroke();

    if (i % 3 === 0) {
      ctx.fillStyle = i % 2 === 0 ? '#ffd8ea' : '#fff5a6';
      ctx.beginPath();
      ctx.arc(vx, vy0 + len * 0.65, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/* ============================================================================
 * 1. 세로 원경 레이어 (Back) — 15종 테마 전체 지원
 * ========================================================================== */

export function drawPortraitScapeBack(
  ctx: CanvasRenderingContext2D,
  bounds: WorldBounds,
  theme: AquascapeTheme,
  palette: SeasonPalette
): void {
  const pf = bounds.portraitFrame;
  if (!pf) return;
  if (isSeasonalAquascapeTheme(theme)) {
    drawSeasonalPortraitBack(ctx, bounds, theme);
    return;
  }
  const botBridgeY = pf.seamY + 230;

  if (theme === 'coral') {
    drawPortraitCliffWall(ctx, pf, 'left', 0.0, botBridgeY, [0.22, 0.28, 0.21, 0.25, 0.16, 0.12], 8101, {
      top: '#323648',
      mid: '#202436',
      bot: '#101420',
      ridge: 'rgba(130, 102, 166, 0.18)',
      crack: 'rgba(6, 10, 18, 0.65)',
    }, 0.88);
    drawPortraitCliffWall(ctx, pf, 'right', 0.04, botBridgeY, [0.2, 0.26, 0.19, 0.24, 0.17, 0.11], 8102, {
      top: '#323648',
      mid: '#202436',
      bot: '#101420',
      ridge: 'rgba(130, 102, 166, 0.18)',
      crack: 'rgba(6, 10, 18, 0.65)',
    }, 0.88);
    const rng = createSeededRng(8105);
    drawPortraitSeaFan(ctx, pf.leftX + pf.width * 0.24, interpY(pf, 0.56), -1.1, 46, 2.8, 4, '#6a3870', '#a85ea8', rng);
    drawPortraitSeaFan(ctx, pf.rightX - pf.width * 0.22, interpY(pf, 0.42), -2.05, 42, 2.6, 4, '#246672', '#4ca8b8', rng);
  } else if (theme === 'wood') {
    drawPortraitCliffWall(ctx, pf, 'left', 0.05, botBridgeY, [0.16, 0.21, 0.17, 0.13, 0.09], 8201, {
      top: '#25382e',
      mid: '#182620',
      bot: '#0e1714',
      ridge: 'rgba(128, 174, 134, 0.14)',
      crack: 'rgba(6, 12, 10, 0.55)',
    }, 0.72);
    drawPortraitCliffWall(ctx, pf, 'right', 0.08, botBridgeY, [0.15, 0.19, 0.15, 0.11, 0.08], 8202, {
      top: '#25382e',
      mid: '#182620',
      bot: '#0e1714',
      ridge: 'rgba(128, 174, 134, 0.14)',
      crack: 'rgba(6, 12, 10, 0.55)',
    }, 0.72);
    drawPortraitStemCurtain(ctx, pf.leftX + pf.width * 0.12, pf.seamY + 210, interpY(pf, 0.28), 7, 56, 16, '#1f4a32', '#2e6b46', null, 8203, 0.5, false);
    drawPortraitStemCurtain(ctx, pf.rightX - pf.width * 0.12, pf.seamY + 210, interpY(pf, 0.34), 6, 52, -16, '#1f4a32', '#2e6b46', null, 8204, 0.5, false);
  } else if (theme === 'rock') {
    drawPortraitCliffWall(ctx, pf, 'left', 0.0, botBridgeY, [0.24, 0.3, 0.25, 0.29, 0.21, 0.14], 8301, {
      top: '#444b48',
      mid: '#2b3230',
      bot: '#151918',
      ridge: 'rgba(166, 182, 174, 0.18)',
      crack: 'rgba(8, 10, 10, 0.7)',
    }, 0.9);
    drawPortraitCliffWall(ctx, pf, 'right', 0.02, botBridgeY, [0.22, 0.28, 0.24, 0.27, 0.19, 0.12], 8302, {
      top: '#444b48',
      mid: '#2b3230',
      bot: '#151918',
      ridge: 'rgba(166, 182, 174, 0.18)',
      crack: 'rgba(8, 10, 10, 0.7)',
    }, 0.9);
  } else if (theme === 'planted') {
    drawPortraitStemCurtain(ctx, pf.leftX + pf.width * 0.14, pf.seamY + 220, interpY(pf, 0.16), 9, 86, 14, palette.vallisDark, palette.vallisLight, null, 8401, 0.56, false);
    drawPortraitStemCurtain(ctx, pf.rightX - pf.width * 0.14, pf.seamY + 220, interpY(pf, 0.2), 9, 82, -16, palette.rotalaStem, palette.rotalaLeaf, palette.blossomAccent, 8402, 0.56, true);
  } else if (theme === 'classic') {
    drawPortraitStemCurtain(ctx, pf.leftX + pf.width * 0.1, pf.seamY + 180, interpY(pf, 0.42), 5, 48, 10, palette.vallisDark, palette.vallisLight, null, 8501, 0.34, false);
    drawPortraitStemCurtain(ctx, pf.rightX - pf.width * 0.1, pf.seamY + 180, interpY(pf, 0.48), 4, 42, -10, palette.vallisDark, palette.vallisLight, null, 8502, 0.3, false);
  } else if (theme === 'dutch') {
    drawPortraitStemCurtain(ctx, pf.leftX + pf.width * 0.14, pf.seamY + 240, interpY(pf, 0.14), 10, 92, 12, '#5a1420', '#9c2238', '#df5068', 8601, 0.78, true);
    drawPortraitStemCurtain(ctx, pf.rightX - pf.width * 0.14, pf.seamY + 240, interpY(pf, 0.18), 10, 92, -12, '#523414', '#b86826', '#f2aa48', 8602, 0.78, true);
    drawPortraitStemCurtain(ctx, pf.leftX + pf.width * 0.25, pf.seamY + 220, interpY(pf, 0.44), 6, 48, 8, '#1e4e20', '#489c36', '#8de052', 8603, 0.65, true);
  } else if (theme === 'moonStone') {
    // 어두운 큐브 상단 천장 동굴 림으로 중앙 스포트라이트를 더 극적으로 감쌈
    drawPortraitCliffWall(ctx, pf, 'left', 0.0, pf.seamY + 120, [0.22, 0.18, 0.12, 0.06], 8701, {
      top: '#242b27',
      mid: '#141916',
      bot: '#090d0b',
      ridge: 'rgba(138, 154, 142, 0.12)',
      crack: 'rgba(3, 5, 4, 0.72)',
    }, 0.75);
    drawPortraitCliffWall(ctx, pf, 'right', 0.0, pf.seamY + 120, [0.22, 0.17, 0.11, 0.05], 8702, {
      top: '#242b27',
      mid: '#141916',
      bot: '#090d0b',
      ridge: 'rgba(138, 154, 142, 0.12)',
      crack: 'rgba(3, 5, 4, 0.72)',
    }, 0.75);
  } else if (theme === 'forest') {
    // 수면 상공에서 숲을 덮은 짙은 안개 수관 아치
    drawPortraitMossCluster(ctx, pf.leftX + pf.width * 0.18, interpY(pf, 0.1), pf.width * 0.24, pf.extraHeight * 0.14, 8801, '#263624', '#3d5438', '#5c7852', 0.72);
    drawPortraitMossCluster(ctx, pf.rightX - pf.width * 0.16, interpY(pf, 0.14), pf.width * 0.22, pf.extraHeight * 0.13, 8802, '#263624', '#3d5438', '#5c7852', 0.72);
    drawPortraitMossCluster(ctx, pf.centerX, interpY(pf, 0.06), pf.width * 0.26, pf.extraHeight * 0.09, 8803, '#2c3d29', '#455c3e', '#65805a', 0.52);
  } else if (theme === 'meadow') {
    // 맑은 하늘 상단에 두둥실 뜬 추가 흰 구름 3개
    drawPortraitCloud(ctx, pf.leftX + pf.width * 0.34, interpY(pf, 0.22), pf.width * 0.32, pf.extraHeight * 0.14, 0.94);
    drawPortraitCloud(ctx, pf.rightX - pf.width * 0.28, interpY(pf, 0.44), pf.width * 0.28, pf.extraHeight * 0.12, 0.9);
    drawPortraitCloud(ctx, pf.leftX + pf.width * 0.46, interpY(pf, 0.68), pf.width * 0.24, pf.extraHeight * 0.11, 0.85);
  } else if (theme === 'neonCoral') {
    drawPortraitCliffWall(ctx, pf, 'left', 0.02, botBridgeY, [0.22, 0.27, 0.2, 0.23, 0.15, 0.1], 9001, {
      top: '#242942',
      mid: '#121626',
      bot: '#060810',
      ridge: 'rgba(128, 174, 248, 0.22)',
      crack: 'rgba(2, 4, 8, 0.85)',
    }, 0.9);
    drawPortraitCliffWall(ctx, pf, 'right', 0.04, botBridgeY, [0.21, 0.26, 0.19, 0.22, 0.14, 0.09], 9002, {
      top: '#242942',
      mid: '#121626',
      bot: '#060810',
      ridge: 'rgba(222, 118, 224, 0.2)',
      crack: 'rgba(2, 4, 8, 0.85)',
    }, 0.9);
  } else if (theme === 'deepReef') {
    drawPortraitCliffWall(ctx, pf, 'left', 0.0, botBridgeY, [0.24, 0.31, 0.24, 0.27, 0.18, 0.12], 9101, {
      top: '#1c3e74',
      mid: '#0e2348',
      bot: '#050d20',
      ridge: 'rgba(88, 174, 250, 0.22)',
      crack: 'rgba(2, 8, 22, 0.8)',
    }, 0.92);
    drawPortraitCliffWall(ctx, pf, 'right', 0.03, botBridgeY, [0.23, 0.29, 0.22, 0.25, 0.17, 0.11], 9102, {
      top: '#1c3e74',
      mid: '#0e2348',
      bot: '#050d20',
      ridge: 'rgba(88, 174, 250, 0.22)',
      crack: 'rgba(2, 8, 22, 0.8)',
    }, 0.92);
  } else if (theme === 'neonRock') {
    drawPortraitCliffWall(ctx, pf, 'left', 0.0, botBridgeY, [0.23, 0.29, 0.22, 0.26, 0.19, 0.12], 9201, {
      top: '#2b4288',
      mid: '#182860',
      bot: '#0a143c',
      ridge: 'rgba(130, 176, 255, 0.26)',
      crack: 'rgba(4, 10, 34, 0.78)',
    }, 0.92);
    drawPortraitCliffWall(ctx, pf, 'right', 0.02, botBridgeY, [0.22, 0.28, 0.21, 0.25, 0.18, 0.11], 9202, {
      top: '#2b4288',
      mid: '#182860',
      bot: '#0a143c',
      ridge: 'rgba(196, 124, 255, 0.22)',
      crack: 'rgba(4, 10, 34, 0.78)',
    }, 0.92);
  } else if (theme === 'iwagumi') {
    drawPortraitCliffWall(ctx, pf, 'left', 0.06, botBridgeY, [0.18, 0.22, 0.16, 0.11, 0.07], 9301, {
      top: '#445456',
      mid: '#293335',
      bot: '#101618',
      ridge: 'rgba(182, 204, 202, 0.16)',
      crack: 'rgba(4, 6, 8, 0.75)',
    }, 0.72);
    drawPortraitCliffWall(ctx, pf, 'right', 0.12, botBridgeY, [0.16, 0.2, 0.14, 0.1, 0.06], 9302, {
      top: '#445456',
      mid: '#293335',
      bot: '#101618',
      ridge: 'rgba(182, 204, 202, 0.16)',
      crack: 'rgba(4, 6, 8, 0.75)',
    }, 0.72);
  } else if (theme === 'reedStream') {
    // 맑은 물살을 따라 대각선으로 우아하게 뻗은 긴 발리스네리아 물풀 커튼
    drawPortraitStemCurtain(ctx, pf.leftX + pf.width * 0.12, pf.seamY + 250, interpY(pf, 0.12), 11, 90, pf.width * 0.28, '#2c6c1e', '#6cd846', null, 9401, 0.74, false);
    drawPortraitStemCurtain(ctx, pf.rightX - pf.width * 0.1, pf.seamY + 230, interpY(pf, 0.22), 8, 70, pf.width * 0.12, '#3a8428', '#7be054', null, 9402, 0.62, false);
  } else if (theme === 'paludarium') {
    // 우거진 열대 정글 양치류 & 진홍빛 브로멜리아드 상부 캐노피
    drawPortraitCliffWall(ctx, pf, 'left', 0.0, botBridgeY, [0.22, 0.27, 0.22, 0.2, 0.14, 0.08], 9501, {
      top: '#1e4a2b',
      mid: '#122f1b',
      bot: '#08180e',
      ridge: 'rgba(98, 196, 118, 0.18)',
      crack: 'rgba(4, 12, 8, 0.7)',
    }, 0.85);
    drawPortraitCliffWall(ctx, pf, 'right', 0.0, botBridgeY, [0.21, 0.26, 0.21, 0.19, 0.13, 0.08], 9502, {
      top: '#1e4a2b',
      mid: '#122f1b',
      bot: '#08180e',
      ridge: 'rgba(98, 196, 118, 0.18)',
      crack: 'rgba(4, 12, 8, 0.7)',
    }, 0.85);
    drawPortraitMossCluster(ctx, pf.leftX + pf.width * 0.18, interpY(pf, 0.14), pf.width * 0.16, pf.extraHeight * 0.1, 9503, '#721428', '#b82446', '#e64e6c', 0.82);
    drawPortraitMossCluster(ctx, pf.rightX - pf.width * 0.18, interpY(pf, 0.16), pf.width * 0.15, pf.extraHeight * 0.09, 9504, '#184e18', '#2f8c2a', '#64cb42', 0.88);
  }
}

/* ============================================================================
 * 2. 세로 중경 레이어 (Mid) — 15종 테마별 랜드마크 선반·유목·부유 섬
 * ========================================================================== */

export function drawPortraitScapeMid(
  ctx: CanvasRenderingContext2D,
  bounds: WorldBounds,
  theme: AquascapeTheme,
  _palette: SeasonPalette
): void {
  const pf = bounds.portraitFrame;
  if (!pf) return;
  if (isSeasonalAquascapeTheme(theme)) {
    drawSeasonalPortraitMid(ctx, bounds, theme);
    return;
  }
  const rockNeutral: CliffColors = {
    top: '#4e5854',
    mid: '#313936',
    bot: '#181e1c',
    ridge: 'rgba(176, 196, 186, 0.2)',
    crack: 'rgba(8, 12, 10, 0.68)',
  };

  if (theme === 'coral') {
    const reefRock: CliffColors = {
      top: '#525768',
      mid: '#353a48',
      bot: '#1a1e28',
      ridge: 'rgba(166, 144, 194, 0.22)',
      crack: 'rgba(8, 12, 20, 0.72)',
    };
    drawPortraitCoralShelf(ctx, pf, 'left', 0.34, 0.32, 0.16, 8111, reefRock, [
      { stem: '#a23876', tip: '#e660a8' },
      { stem: '#b86228', tip: '#f09c44' },
      { stem: '#2c8a88', tip: '#5fd4c8' },
    ]);
    drawPortraitCoralShelf(ctx, pf, 'right', 0.56, 0.31, 0.15, 8112, reefRock, [
      { stem: '#2c8a88', tip: '#5fd4c8' },
      { stem: '#a23876', tip: '#e660a8' },
      { stem: '#b88c22', tip: '#f6d458' },
    ]);
    drawPortraitCoralShelf(ctx, pf, 'left', 0.82, 0.26, 0.14, 8113, reefRock, [
      { stem: '#8438a2', tip: '#d074e6' },
      { stem: '#d87638', tip: '#ffad5c' },
    ]);
  } else if (theme === 'wood') {
    const bark: BranchColors = { dark: '#2e1d12', mid: '#4b3322', light: '#6a4b33' };
    const moss = { dark: '#1a4c1a', mid: '#3a862c', light: '#74c848' };
    const outerLeft = Math.min(-14, pf.leftX - 24);
    const outerRight = Math.max(AQUASCAPE_REF_WIDTH + 14, pf.rightX + 24);
    drawPortraitOverhangBranch(
      ctx,
      outerLeft,
      Math.min(pf.ceilingY, interpY(pf, 0.08)),
      (outerLeft + pf.leftX) * 0.5,
      interpY(pf, 0.2),
      pf.leftX + pf.width * 0.24,
      interpY(pf, 0.4),
      pf.leftX + pf.width * 0.42,
      interpY(pf, 0.5),
      54,
      10,
      bark,
      moss,
      8211
    );
    drawPortraitOverhangBranch(
      ctx,
      outerRight,
      Math.min(pf.ceilingY, interpY(pf, 0.14)),
      (outerRight + pf.rightX) * 0.5,
      interpY(pf, 0.28),
      pf.rightX - pf.width * 0.24,
      interpY(pf, 0.52),
      pf.rightX - pf.width * 0.4,
      interpY(pf, 0.66),
      52,
      9,
      bark,
      moss,
      8212
    );
    drawPortraitAnubiasRosette(ctx, pf.leftX + pf.width * 0.24, interpY(pf, 0.41), 30, 8215, '#1d561b', '#5ab236');
    drawPortraitAnubiasRosette(ctx, pf.rightX - pf.width * 0.22, interpY(pf, 0.52), 28, 8216, '#1d561b', '#5ab236');
  } else if (theme === 'rock') {
    const moss = { dark: '#1d4d19', mid: '#3b8826', light: '#78cc46' };
    drawPortraitFloatingIsland(ctx, pf.leftX + pf.width * 0.2, interpY(pf, 0.36), pf.width * 0.34, pf.extraHeight * 0.16, 8311, rockNeutral, moss);
    drawPortraitFloatingIsland(ctx, pf.rightX - pf.width * 0.2, interpY(pf, 0.58), pf.width * 0.36, pf.extraHeight * 0.17, 8312, rockNeutral, moss);
    drawPortraitFloatingIsland(ctx, pf.leftX + pf.width * 0.18, interpY(pf, 0.84), pf.width * 0.28, pf.extraHeight * 0.13, 8313, rockNeutral, moss);
  } else if (theme === 'planted') {
    const bark: BranchColors = { dark: '#302014', mid: '#4e3522', light: '#6e4c34' };
    const moss = { dark: '#1f5a18', mid: '#48a42e', light: '#8ae24c' };
    const outerLeft = Math.min(-14, pf.leftX - 24);
    const outerRight = Math.max(AQUASCAPE_REF_WIDTH + 14, pf.rightX + 24);
    drawPortraitOverhangBranch(
      ctx,
      outerLeft,
      interpY(pf, 0.24),
      (outerLeft + pf.leftX) * 0.5,
      interpY(pf, 0.32),
      pf.leftX + pf.width * 0.24,
      interpY(pf, 0.46),
      pf.leftX + pf.width * 0.38,
      interpY(pf, 0.54),
      44,
      9,
      bark,
      moss,
      8411
    );
    drawPortraitOverhangBranch(
      ctx,
      outerRight,
      interpY(pf, 0.4),
      (outerRight + pf.rightX) * 0.5,
      interpY(pf, 0.48),
      pf.rightX - pf.width * 0.24,
      interpY(pf, 0.6),
      pf.rightX - pf.width * 0.38,
      interpY(pf, 0.68),
      42,
      8,
      bark,
      moss,
      8412
    );
    drawPortraitBroadleafBush(ctx, pf.leftX + pf.width * 0.2, interpY(pf, 0.38), pf.width * 0.12, pf.extraHeight * 0.08, 8415, '#541a28', '#982e46', '#dd5672');
    drawPortraitBroadleafBush(ctx, pf.rightX - pf.width * 0.2, interpY(pf, 0.56), pf.width * 0.12, pf.extraHeight * 0.08, 8416, '#1c5418', '#429a2e', '#84da48');
  } else if (theme === 'classic') {
    const outerLeft = Math.min(-14, pf.leftX - 24);
    drawPortraitOverhangBranch(
      ctx,
      outerLeft,
      interpY(pf, 0.14),
      (outerLeft + pf.leftX) * 0.5,
      interpY(pf, 0.22),
      pf.leftX + pf.width * 0.16,
      interpY(pf, 0.32),
      pf.leftX + pf.width * 0.28,
      interpY(pf, 0.4),
      30,
      5,
      { dark: '#352417', mid: '#503926', light: '#6c4f36' },
      { dark: '#235a24', mid: '#48983a', light: '#82ce54' },
      8511
    );
  } else if (theme === 'dutch') {
    // 다층 컬러 더치 부시 테라스
    drawPortraitBroadleafBush(ctx, pf.leftX + pf.width * 0.18, interpY(pf, 0.34), pf.width * 0.15, pf.extraHeight * 0.1, 8611, '#4e0c18', '#981d32', '#df465a');
    drawPortraitBroadleafBush(ctx, pf.rightX - pf.width * 0.18, interpY(pf, 0.44), pf.width * 0.15, pf.extraHeight * 0.1, 8612, '#6c3214', '#bd6424', '#f0a642');
    drawPortraitBroadleafBush(ctx, pf.leftX + pf.width * 0.2, interpY(pf, 0.68), pf.width * 0.16, pf.extraHeight * 0.11, 8613, '#184414', '#388e28', '#78d442');
    drawPortraitBroadleafBush(ctx, pf.rightX - pf.width * 0.18, interpY(pf, 0.78), pf.width * 0.15, pf.extraHeight * 0.1, 8614, '#3e0e28', '#841c50', '#d04688');
  } else if (theme === 'moonStone') {
    // 중앙 스포트라이트를 피해 좌우에 뜬 신비로운 초승달 화산석 이끼 부유 섬 2개
    const moss = { dark: '#1a4218', mid: '#3a7a28', light: '#7ac448' };
    drawPortraitFloatingIsland(ctx, pf.leftX + pf.width * 0.22, interpY(pf, 0.4), pf.width * 0.31, pf.extraHeight * 0.15, 8711, rockNeutral, moss);
    drawPortraitFloatingIsland(ctx, pf.rightX - pf.width * 0.21, interpY(pf, 0.66), pf.width * 0.28, pf.extraHeight * 0.14, 8712, rockNeutral, moss);
  } else if (theme === 'forest') {
    const bark: BranchColors = { dark: '#221b14', mid: '#42382b', light: '#685b48' };
    const moss = { dark: '#1e4d18', mid: '#3c8824', light: '#72c83a' };
    const outerLeft = Math.min(-14, pf.leftX - 24);
    const outerRight = Math.max(AQUASCAPE_REF_WIDTH + 14, pf.rightX + 24);
    drawPortraitOverhangBranch(
      ctx,
      outerLeft,
      Math.min(pf.ceilingY, interpY(pf, 0.04)),
      (outerLeft + pf.leftX) * 0.5,
      interpY(pf, 0.18),
      pf.leftX + pf.width * 0.26,
      interpY(pf, 0.36),
      pf.leftX + pf.width * 0.44,
      interpY(pf, 0.46),
      48,
      11,
      bark,
      moss,
      8811
    );
    drawPortraitOverhangBranch(
      ctx,
      outerRight,
      Math.min(pf.ceilingY, interpY(pf, 0.1)),
      (outerRight + pf.rightX) * 0.5,
      interpY(pf, 0.26),
      pf.rightX - pf.width * 0.26,
      interpY(pf, 0.46),
      pf.rightX - pf.width * 0.42,
      interpY(pf, 0.58),
      46,
      10,
      bark,
      moss,
      8812
    );
    drawPortraitAnubiasRosette(ctx, pf.leftX + pf.width * 0.26, interpY(pf, 0.38), 28, 8815, '#1e5c1a', '#5cb234');
    drawPortraitAnubiasRosette(ctx, pf.rightX - pf.width * 0.24, interpY(pf, 0.5), 26, 8816, '#1e5c1a', '#5cb234');
  } else if (theme === 'meadow') {
    // 오른쪽 상단에서 늘어진 동화 같은 수양 초원 나무 & 왼쪽 공중 이끼 작은 언덕
    drawPortraitWeepingTree(
      ctx,
      pf,
      pf.rightX - pf.width * 0.22,
      interpY(pf, 0.54),
      pf.width * 0.22,
      8911
    );
    drawPortraitFloatingIsland(
      ctx,
      pf.leftX + pf.width * 0.18,
      interpY(pf, 0.72),
      pf.width * 0.26,
      pf.extraHeight * 0.11,
      8912,
      { top: '#5e4632', mid: '#3e2c1e', bot: '#24180f', ridge: 'rgba(134, 108, 82, 0.22)', crack: 'rgba(18, 12, 6, 0.5)' },
      { dark: '#2a721a', mid: '#4eb62c', light: '#96ee50' }
    );
  } else if (theme === 'neonCoral') {
    const neonRock: CliffColors = {
      top: '#323856',
      mid: '#1b2036',
      bot: '#0b0e1c',
      ridge: 'rgba(156, 204, 255, 0.24)',
      crack: 'rgba(4, 6, 12, 0.85)',
    };
    drawPortraitCoralShelf(ctx, pf, 'left', 0.34, 0.31, 0.15, 9011, neonRock, [
      { stem: '#b81054', tip: '#ff4e92' },
      { stem: '#4c9418', tip: '#a6ea3c' },
      { stem: '#c87c12', tip: '#ffcb42' },
    ], true);
    drawPortraitCoralShelf(ctx, pf, 'right', 0.58, 0.3, 0.15, 9012, neonRock, [
      { stem: '#1876b8', tip: '#38f0ff' },
      { stem: '#a216a8', tip: '#ff64e4' },
      { stem: '#c83e0a', tip: '#ff9632' },
    ], true);
    drawPortraitCoralShelf(ctx, pf, 'left', 0.84, 0.25, 0.13, 9013, neonRock, [
      { stem: '#5c14a8', tip: '#28f0e4' },
      { stem: '#d81658', tip: '#ff52aa' },
    ], true);
  } else if (theme === 'deepReef') {
    const abyssRock: CliffColors = {
      top: '#244e8a',
      mid: '#132e58',
      bot: '#07142e',
      ridge: 'rgba(104, 194, 255, 0.25)',
      crack: 'rgba(2, 8, 22, 0.82)',
    };
    drawPortraitCoralShelf(ctx, pf, 'left', 0.36, 0.31, 0.16, 9111, abyssRock, [
      { stem: '#164c56', tip: '#64d6c2' },
      { stem: '#1e386e', tip: '#66a8f0' },
      { stem: '#3c246c', tip: '#b084f2' },
    ], true);
    drawPortraitCoralShelf(ctx, pf, 'right', 0.6, 0.3, 0.16, 9112, abyssRock, [
      { stem: '#1e386e', tip: '#8ea8f8' },
      { stem: '#164c56', tip: '#58c4b4' },
      { stem: '#2c54a8', tip: '#7ee8ff' },
    ], true);
  } else if (theme === 'neonRock') {
    const slateRock: CliffColors = {
      top: '#3858aa',
      mid: '#203678',
      bot: '#0e1a4a',
      ridge: 'rgba(138, 192, 255, 0.3)',
      crack: 'rgba(4, 10, 34, 0.82)',
    };
    const neonFlora = { dark: '#4a1478', mid: '#a826c8', light: '#ff66ff' };
    drawPortraitFloatingIsland(ctx, pf.leftX + pf.width * 0.2, interpY(pf, 0.36), pf.width * 0.32, pf.extraHeight * 0.15, 9211, slateRock, neonFlora);
    drawPortraitFloatingIsland(ctx, pf.rightX - pf.width * 0.2, interpY(pf, 0.6), pf.width * 0.32, pf.extraHeight * 0.15, 9212, slateRock, {
      dark: '#124a62',
      mid: '#2892b4',
      light: '#64eeff',
    });
    drawPortraitStemCurtain(ctx, pf.leftX + pf.width * 0.2, interpY(pf, 0.34), interpY(pf, 0.16), 5, 42, 12, '#621494', '#a822c8', '#ff64ff', 9213, 0.86, true);
    drawPortraitStemCurtain(ctx, pf.rightX - pf.width * 0.2, interpY(pf, 0.58), interpY(pf, 0.38), 5, 42, -12, '#145c82', '#34a8cc', '#72f0ff', 9214, 0.86, true);
  } else if (theme === 'iwagumi') {
    const seiryu: CliffColors = {
      top: '#5e7074',
      mid: '#3b484a',
      bot: '#172022',
      ridge: 'rgba(196, 218, 216, 0.24)',
      crack: 'rgba(6, 10, 12, 0.72)',
    };
    const grass = { dark: '#2c7e14', mid: '#56c226', light: '#9af248' };
    // 비대칭 산존 2단 세이류석 이끼 섬
    drawPortraitFloatingIsland(ctx, pf.leftX + pf.width * 0.22, interpY(pf, 0.42), pf.width * 0.32, pf.extraHeight * 0.15, 9311, seiryu, grass);
    drawPortraitFloatingIsland(ctx, pf.rightX - pf.width * 0.19, interpY(pf, 0.68), pf.width * 0.26, pf.extraHeight * 0.13, 9312, seiryu, grass);
  } else if (theme === 'reedStream') {
    const lava: CliffColors = {
      top: '#323a3a',
      mid: '#1b2020',
      bot: '#0b0e0e',
      ridge: 'rgba(116, 132, 128, 0.18)',
      crack: 'rgba(4, 6, 6, 0.78)',
    };
    const riccia = { dark: '#225418', mid: '#4e9c2c', light: '#98e252' };
    drawPortraitFloatingIsland(ctx, pf.leftX + pf.width * 0.19, interpY(pf, 0.42), pf.width * 0.3, pf.extraHeight * 0.14, 9411, lava, riccia);
    drawPortraitFloatingIsland(ctx, pf.rightX - pf.width * 0.19, interpY(pf, 0.64), pf.width * 0.28, pf.extraHeight * 0.13, 9412, lava, riccia);
  } else if (theme === 'paludarium') {
    const bark: BranchColors = { dark: '#180e07', mid: '#2b1b0e', light: '#442b18' };
    const fern = { dark: '#143c12', mid: '#328220', light: '#70ce36' };
    drawPortraitOverhangBranch(
      ctx,
      pf.leftX + pf.width * 0.12,
      pf.ceilingY - 8,
      pf.leftX + pf.width * 0.18,
      interpY(pf, 0.28),
      pf.leftX + pf.width * 0.32,
      interpY(pf, 0.56),
      pf.leftX + pf.width * 0.22,
      pf.seamY + 210,
      46,
      18,
      bark,
      fern,
      9511
    );
    drawPortraitOverhangBranch(
      ctx,
      pf.rightX - pf.width * 0.12,
      pf.ceilingY - 8,
      pf.rightX - pf.width * 0.18,
      interpY(pf, 0.32),
      pf.rightX - pf.width * 0.32,
      interpY(pf, 0.6),
      pf.rightX - pf.width * 0.22,
      pf.seamY + 210,
      46,
      18,
      bark,
      fern,
      9512
    );
    drawPortraitBroadleafBush(ctx, pf.leftX + pf.width * 0.16, interpY(pf, 0.26), pf.width * 0.12, pf.extraHeight * 0.08, 9515, '#58141c', '#a2243c', '#de4866');
    drawPortraitAnubiasRosette(ctx, pf.rightX - pf.width * 0.22, interpY(pf, 0.44), 32, 9516, '#144414', '#4ec432');
  }
}

/* ============================================================================
 * 3. 세로 전경 레이어 (Fore) — 상단 모서리 프레임 & 드리운 뿌리/이끼 실루엣
 * ========================================================================== */

export function drawPortraitScapeFore(
  ctx: CanvasRenderingContext2D,
  bounds: WorldBounds,
  theme: AquascapeTheme,
  palette: SeasonPalette
): void {
  const pf = bounds.portraitFrame;
  if (!pf) return;
  if (isSeasonalAquascapeTheme(theme)) {
    drawSeasonalPortraitFore(ctx, bounds, theme);
    return;
  }

  if (theme === 'coral' || theme === 'neonCoral' || theme === 'deepReef') {
    const isNeon = theme === 'neonCoral';
    const isDeep = theme === 'deepReef';
    const stemC = isDeep ? '#1c4268' : isNeon ? '#9c1c36' : '#8e3866';
    const tipC = isDeep ? '#64d6c2' : isNeon ? '#ff4e92' : '#f28eb8';
    const rng = createSeededRng(isDeep ? 9121 : isNeon ? 9021 : 8121);
    drawPortraitSeaFan(
      ctx,
      pf.leftX + pf.width * 0.06,
      pf.ceilingY + 2,
      1.15,
      Math.max(26, pf.extraHeight * 0.11),
      2.6,
      4,
      stemC,
      tipC,
      rng
    );
    drawPortraitSeaFan(
      ctx,
      pf.rightX - pf.width * 0.06,
      pf.ceilingY + 2,
      2.02,
      Math.max(26, pf.extraHeight * 0.11),
      2.6,
      4,
      stemC,
      isDeep ? '#8ea8f8' : isNeon ? '#28f0e4' : '#5fd4c8',
      rng
    );
    return;
  }

  if (theme === 'classic') {
    drawPortraitHangingVines(ctx, pf, 'left', 4, 0.12, 8521, palette.floatingRoot, undefined, 0.42);
    drawPortraitHangingVines(ctx, pf, 'right', 3, 0.1, 8522, palette.floatingRoot, undefined, 0.36);
    return;
  }

  if (theme === 'meadow') {
    drawPortraitHangingVines(ctx, pf, 'left', 3, 0.11, 8921, '#3d8f28', '#86e242', 0.68);
    drawPortraitHangingVines(ctx, pf, 'right', 4, 0.14, 8922, '#3d8f28', '#86e242', 0.72);
    return;
  }

  const vineCol =
    theme === 'neonRock'
      ? '#4a288a'
      : theme === 'dutch'
        ? '#5e1a28'
        : theme === 'paludarium'
          ? '#224a20'
          : '#2b4a26';
  const leafCol =
    theme === 'neonRock'
      ? '#ff5ee8'
      : theme === 'dutch'
        ? '#e07a52'
        : theme === 'iwagumi' || theme === 'reedStream'
          ? '#82ea38'
          : theme === 'paludarium'
            ? '#68cb3a'
            : '#64b842';

  drawPortraitHangingVines(ctx, pf, 'left', 5, 0.18, 9601 + AQUASCAPE_REF_WIDTH, vineCol, leafCol, 0.76);
  drawPortraitHangingVines(ctx, pf, 'right', 5, 0.18, 9602 + AQUASCAPE_REF_WIDTH, vineCol, leafCol, 0.76);
}
