import { getSubstrateY } from '../engine/layoutSystem';
import { clamp, createSeededRng } from '../engine/math';
import type { SeasonalAquascapeTheme } from '../services/seasonalSpecial';
import type { WorldBounds } from '../types/aquarium';

function drawBranchStroke(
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
  ctx.lineWidth = Math.max(1.5, width);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo(cx, cy, x1, y1);
  ctx.stroke();
}

function drawMapleLeaf(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  rot: number,
  fill: string,
  vein?: string
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.lineTo(size * 0.24, -size * 0.42);
  ctx.lineTo(size * 0.85, -size * 0.48);
  ctx.lineTo(size * 0.44, -size * 0.04);
  ctx.lineTo(size * 0.92, size * 0.36);
  ctx.lineTo(size * 0.25, size * 0.34);
  ctx.lineTo(0, size * 0.72);
  ctx.lineTo(-size * 0.25, size * 0.34);
  ctx.lineTo(-size * 0.92, size * 0.36);
  ctx.lineTo(-size * 0.44, -size * 0.04);
  ctx.lineTo(-size * 0.85, -size * 0.48);
  ctx.lineTo(-size * 0.24, -size * 0.42);
  ctx.closePath();
  ctx.fill();

  if (vein) {
    ctx.strokeStyle = vein;
    ctx.lineWidth = Math.max(0.7, size * 0.08);
    ctx.beginPath();
    ctx.moveTo(0, size * 0.9);
    ctx.lineTo(0, -size * 0.65);
    ctx.moveTo(0, 0);
    ctx.lineTo(size * 0.6, -size * 0.3);
    ctx.moveTo(0, 0);
    ctx.lineTo(-size * 0.6, -size * 0.3);
    ctx.stroke();
  }
  ctx.restore();
}

function drawStoneLantern(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  scale: number,
  glowColor: string
): void {
  ctx.save();
  ctx.translate(x, baseY);
  ctx.scale(scale, scale);

  // 받침대 & 기둥
  ctx.fillStyle = '#4e4842';
  ctx.fillRect(-14, -10, 28, 10);
  ctx.fillStyle = '#625a52';
  ctx.fillRect(-6, -34, 12, 24);
  ctx.fillStyle = '#48423c';
  ctx.fillRect(-13, -40, 26, 6);

  // 등불 창
  ctx.fillStyle = '#36302a';
  ctx.fillRect(-11, -60, 22, 20);
  const lanternGlow = ctx.createRadialGradient(0, -50, 2, 0, -50, 26);
  lanternGlow.addColorStop(0, glowColor);
  lanternGlow.addColorStop(0.5, 'rgba(255, 194, 92, 0.36)');
  lanternGlow.addColorStop(1, 'rgba(255, 160, 60, 0)');
  ctx.fillStyle = lanternGlow;
  ctx.beginPath();
  ctx.arc(0, -50, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = glowColor;
  ctx.fillRect(-6, -56, 12, 12);

  // 지붕
  ctx.fillStyle = '#5a524a';
  ctx.beginPath();
  ctx.moveTo(-22, -58);
  ctx.quadraticCurveTo(0, -78, 22, -58);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#6e665c';
  ctx.beginPath();
  ctx.arc(0, -72, 4, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawJackOLantern(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  r: number,
  grinVariant = 0
): void {
  ctx.save();
  ctx.translate(x, baseY - r * 0.78);

  // 은은한 호박 발광
  const halo = ctx.createRadialGradient(0, 0, r * 0.3, 0, 0, r * 2.1);
  halo.addColorStop(0, 'rgba(255, 162, 42, 0.38)');
  halo.addColorStop(0.55, 'rgba(255, 108, 24, 0.14)');
  halo.addColorStop(1, 'rgba(255, 90, 12, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, r * 2.1, 0, Math.PI * 2);
  ctx.fill();

  // 꼭지
  ctx.strokeStyle = '#3a6824';
  ctx.lineWidth = Math.max(2, r * 0.18);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.72);
  ctx.quadraticCurveTo(r * 0.18, -r * 1.15, r * 0.32, -r * 1.05);
  ctx.stroke();

  // 호박 골
  const grad = ctx.createLinearGradient(0, -r * 0.85, 0, r * 0.85);
  grad.addColorStop(0, '#ff9824');
  grad.addColorStop(0.55, '#e86814');
  grad.addColorStop(1, '#a6380a');
  ctx.fillStyle = grad;
  for (const [ox, rxRatio] of [
    [-r * 0.45, 0.56],
    [r * 0.45, 0.56],
    [-r * 0.2, 0.62],
    [r * 0.2, 0.62],
    [0, 0.64],
  ]) {
    ctx.beginPath();
    ctx.ellipse(ox, 0, r * rxRatio, r * 0.84, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(116, 32, 6, 0.45)';
    ctx.lineWidth = Math.max(1, r * 0.06);
    ctx.stroke();
  }

  // 눈 & 웃는 입
  ctx.fillStyle = '#ffe96b';
  for (const sx of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(sx * r * 0.16, -r * 0.12);
    ctx.lineTo(sx * r * 0.42, -r * 0.28);
    ctx.lineTo(sx * r * 0.36, 0);
    ctx.closePath();
    ctx.fill();
  }
  ctx.beginPath();
  if (grinVariant % 2 === 0) {
    ctx.moveTo(-r * 0.44, r * 0.18);
    ctx.quadraticCurveTo(0, r * 0.56, r * 0.44, r * 0.18);
    ctx.lineTo(r * 0.3, r * 0.34);
    ctx.lineTo(r * 0.12, r * 0.24);
    ctx.lineTo(-r * 0.12, r * 0.34);
    ctx.lineTo(-r * 0.28, r * 0.24);
  } else {
    ctx.arc(0, r * 0.18, r * 0.34, 0.1 * Math.PI, 0.9 * Math.PI);
  }
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function drawPineTree(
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
  // 줄기
  ctx.fillStyle = '#4e3222';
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

    // 가지 끝 눈 덮임
    ctx.fillStyle = snowC;
    ctx.beginPath();
    ctx.moveTo(x, tierTopY);
    ctx.lineTo(x + tierW * 0.32, tierTopY + (tierBotY - tierTopY) * 0.45);
    ctx.quadraticCurveTo(x, tierTopY + (tierBotY - tierTopY) * 0.32, x - tierW * 0.32, tierTopY + (tierBotY - tierTopY) * 0.45);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawGiftBox(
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
  ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.fillRect(-w * 0.54, -h, w * 1.08, h * 0.24);

  // 리본
  ctx.fillStyle = ribbonColor;
  ctx.fillRect(-w * 0.09, -h, w * 0.18, h);
  ctx.fillRect(-w * 0.5, -h * 0.58, w, h * 0.18);

  // 리본 매듭
  ctx.beginPath();
  ctx.ellipse(-w * 0.16, -h - 3, w * 0.16, h * 0.14, -0.35, 0, Math.PI * 2);
  ctx.ellipse(w * 0.16, -h - 3, w * 0.16, h * 0.14, 0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSnowCottage(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  w: number,
  h: number,
  wallColor: string,
  roofColor: string
): void {
  ctx.save();
  ctx.translate(x, baseY);

  // 굴뚝 & 연기
  ctx.fillStyle = '#6c4036';
  ctx.fillRect(w * 0.22, -h * 1.08, w * 0.14, h * 0.36);
  ctx.fillStyle = 'rgba(232, 244, 255, 0.55)';
  ctx.beginPath();
  ctx.arc(w * 0.29, -h * 1.15, w * 0.06, 0, Math.PI * 2);
  ctx.arc(w * 0.34, -h * 1.24, w * 0.08, 0, Math.PI * 2);
  ctx.fill();

  // 벽체
  ctx.fillStyle = wallColor;
  ctx.fillRect(-w * 0.46, -h * 0.62, w * 0.92, h * 0.62);

  // 통나무 모서리 프레임
  ctx.fillStyle = '#563626';
  ctx.fillRect(-w * 0.48, -h * 0.62, w * 0.06, h * 0.62);
  ctx.fillRect(w * 0.42, -h * 0.62, w * 0.06, h * 0.62);

  // 아치형 문
  ctx.fillStyle = '#4e2c1d';
  ctx.beginPath();
  ctx.arc(0, -h * 0.22, w * 0.12, Math.PI, 0);
  ctx.lineTo(w * 0.12, 0);
  ctx.lineTo(-w * 0.12, 0);
  ctx.closePath();
  ctx.fill();

  // 따뜻한 황금 창문 + 글로우
  for (const wx of [-w * 0.27, w * 0.27]) {
    const winGlow = ctx.createRadialGradient(wx, -h * 0.34, 2, wx, -h * 0.34, w * 0.26);
    winGlow.addColorStop(0, 'rgba(255, 224, 128, 0.56)');
    winGlow.addColorStop(1, 'rgba(255, 196, 80, 0)');
    ctx.fillStyle = winGlow;
    ctx.beginPath();
    ctx.arc(wx, -h * 0.34, w * 0.26, 0, Math.PI * 2);
    ctx.fill();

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

  // 눈 덮인 삼각 지붕
  ctx.fillStyle = roofColor;
  ctx.beginPath();
  ctx.moveTo(-w * 0.58, -h * 0.58);
  ctx.lineTo(0, -h * 1.05);
  ctx.lineTo(w * 0.58, -h * 0.58);
  ctx.closePath();
  ctx.fill();

  // 두꺼운 흰 눈 이불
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

export function drawAutumnWinterBackdrop(
  ctx: CanvasRenderingContext2D,
  bounds: WorldBounds,
  theme: Extract<
    SeasonalAquascapeTheme,
    'autumnMaple' | 'autumnHalloween' | 'winterTree' | 'winterVillage'
  >
): void {
  const w = bounds.width;
  const h = bounds.height;
  const surf = bounds.waterSurfaceY;
  const depth = Math.max(120, h - surf);

  if (theme === 'autumnMaple') {
    const g = ctx.createRadialGradient(
      w * 0.52,
      surf + depth * 0.22,
      16,
      w * 0.52,
      surf + depth * 0.38,
      Math.max(w, h) * 0.56
    );
    g.addColorStop(0, 'rgba(255, 206, 118, 0.32)');
    g.addColorStop(0.55, 'rgba(218, 108, 42, 0.14)');
    g.addColorStop(1, 'rgba(42, 16, 8, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, surf, w, h - surf);
  } else if (theme === 'autumnHalloween') {
    const moonX = w * 0.52;
    const moonY = surf + depth * 0.24;
    const moonR = clamp(Math.min(w, depth) * 0.14, 34, 72);
    const halo = ctx.createRadialGradient(
      moonX,
      moonY,
      moonR * 0.6,
      moonX,
      moonY,
      moonR * 3.4
    );
    halo.addColorStop(0, 'rgba(255, 232, 164, 0.42)');
    halo.addColorStop(0.45, 'rgba(182, 116, 224, 0.16)');
    halo.addColorStop(1, 'rgba(18, 10, 34, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, surf, w, h - surf);

    ctx.fillStyle = '#fff0b8';
    ctx.beginPath();
    ctx.arc(moonX, moonY, moonR, 0, Math.PI * 2);
    ctx.fill();

    // 달 위 박쥐 실루엣
    ctx.fillStyle = '#1b1128';
    for (const [bx, by, bs] of [
      [w * 0.44, surf + depth * 0.2, 10],
      [w * 0.6, surf + depth * 0.18, 8],
      [w * 0.34, surf + depth * 0.15, 7],
      [w * 0.68, surf + depth * 0.26, 9],
    ]) {
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.quadraticCurveTo(bx - bs, by - bs * 0.8, bx - bs * 1.4, by + bs * 0.15);
      ctx.quadraticCurveTo(bx - bs * 0.5, by - bs * 0.15, bx, by + bs * 0.28);
      ctx.quadraticCurveTo(bx + bs * 0.5, by - bs * 0.15, bx + bs * 1.4, by + bs * 0.15);
      ctx.quadraticCurveTo(bx + bs, by - bs * 0.8, bx, by);
      ctx.fill();
    }
  } else {
    // winterTree / winterVillage: 오로라 리본 + 별빛 밤하늘
    const aurora = ctx.createLinearGradient(w * 0.1, surf, w * 0.85, surf + depth * 0.52);
    aurora.addColorStop(0, 'rgba(56, 212, 184, 0)');
    aurora.addColorStop(0.35, 'rgba(72, 224, 194, 0.16)');
    aurora.addColorStop(0.65, 'rgba(116, 174, 255, 0.18)');
    aurora.addColorStop(1, 'rgba(164, 118, 255, 0)');
    ctx.fillStyle = aurora;
    ctx.beginPath();
    ctx.moveTo(0, surf + depth * 0.08);
    ctx.quadraticCurveTo(w * 0.35, surf + depth * 0.32, w * 0.72, surf + depth * 0.1);
    ctx.lineTo(w, surf + depth * 0.24);
    ctx.lineTo(w, surf + depth * 0.48);
    ctx.quadraticCurveTo(w * 0.55, surf + depth * 0.26, w * 0.2, surf + depth * 0.44);
    ctx.lineTo(0, surf + depth * 0.34);
    ctx.closePath();
    ctx.fill();

    const rng = createSeededRng(theme === 'winterTree' ? 1224 : 1225);
    for (let i = 0; i < 42; i++) {
      const sx = rng() * w;
      const sy = surf + depth * (0.04 + rng() * 0.45);
      const sr = 0.9 + rng() * 1.5;
      ctx.fillStyle = `rgba(236, 248, 255, ${0.35 + rng() * 0.55})`;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export function drawAutumnWinterScapeBack(
  ctx: CanvasRenderingContext2D,
  bounds: WorldBounds,
  theme: Extract<
    SeasonalAquascapeTheme,
    'autumnMaple' | 'autumnHalloween' | 'winterTree' | 'winterVillage'
  >
): void {
  const w = bounds.width;
  const sub = bounds.substrateBaseY;
  const depth = Math.max(120, sub - bounds.waterSurfaceY);

  const minX = Math.min(0, bounds.canonicalMinX ?? 0);
  const maxX = Math.max(w, bounds.canonicalMaxX ?? w);
  const leftEdge = Math.min(-1640, minX);
  const rightEdge = Math.max(w + 1640, maxX);

  if (theme === 'autumnMaple') {
    // 원경 황금빛 가을 언덕과 원거리 단풍나무 실루엣 (고정 월드 좌표 기반 좌우 파노라마 연장)
    ctx.fillStyle = '#5c2818';
    ctx.beginPath();
    if (minX < 0) {
      ctx.moveTo(leftEdge, sub + 8);
      ctx.lineTo(leftEdge, sub - depth * 0.18);
      ctx.quadraticCurveTo(-1160, sub - depth * 0.28, -660, sub - depth * 0.16);
      ctx.quadraticCurveTo(-260, sub - depth * 0.29, 0, sub - depth * 0.1);
    } else {
      ctx.moveTo(0, sub + 8);
      ctx.lineTo(0, sub - depth * 0.1);
    }
    ctx.quadraticCurveTo(w * 0.25, sub - depth * 0.34, w * 0.55, sub - depth * 0.2);
    ctx.quadraticCurveTo(w * 0.82, sub - depth * 0.38, w, sub - depth * 0.16);
    if (maxX > w) {
      ctx.quadraticCurveTo(w + 340, sub - depth * 0.08, w + 780, sub - depth * 0.27);
      ctx.quadraticCurveTo(w + 1220, sub - depth * 0.12, rightEdge, sub - depth * 0.24);
      ctx.lineTo(rightEdge, sub + 8);
    } else {
      ctx.lineTo(w, sub + 8);
    }
    ctx.closePath();
    ctx.fill();

    const rng = createSeededRng(4101);
    for (let i = 0; i < 7; i++) {
      const cx = w * (0.08 + i * 0.14);
      const cy = sub - depth * (0.38 + (i % 2) * 0.12);
      const r = depth * (0.16 + rng() * 0.06);
      ctx.fillStyle = i % 2 === 0 ? 'rgba(196, 74, 34, 0.58)' : 'rgba(226, 138, 42, 0.54)';
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (theme === 'autumnHalloween') {
    // 어두운 보랏빛 언덕 + 언덕 위 고딕 유령 저택 실루엣 (고정 월드 좌표 기반 좌우 파노라마 연장)
    ctx.fillStyle = '#1b112c';
    ctx.beginPath();
    if (minX < 0) {
      ctx.moveTo(leftEdge, sub + 8);
      ctx.lineTo(leftEdge, sub - depth * 0.24);
      ctx.quadraticCurveTo(-1180, sub - depth * 0.34, -680, sub - depth * 0.2);
      ctx.quadraticCurveTo(-280, sub - depth * 0.33, 0, sub - depth * 0.14);
    } else {
      ctx.moveTo(0, sub + 8);
      ctx.lineTo(0, sub - depth * 0.14);
    }
    ctx.quadraticCurveTo(w * 0.22, sub - depth * 0.36, w * 0.5, sub - depth * 0.26);
    ctx.quadraticCurveTo(w * 0.78, sub - depth * 0.4, w, sub - depth * 0.22);
    if (maxX > w) {
      ctx.quadraticCurveTo(w + 360, sub - depth * 0.12, w + 820, sub - depth * 0.32);
      ctx.quadraticCurveTo(w + 1240, sub - depth * 0.16, rightEdge, sub - depth * 0.3);
      ctx.lineTo(rightEdge, sub + 8);
    } else {
      ctx.lineTo(w, sub + 8);
    }
    ctx.closePath();
    ctx.fill();

    // 중앙 좌측 언덕 위 작은 고딕 저택
    const mx = w * 0.26;
    const my = sub - depth * 0.29;
    ctx.fillStyle = '#120a1f';
    ctx.fillRect(mx - 44, my - 56, 88, 62);
    ctx.beginPath();
    ctx.moveTo(mx - 54, my - 56);
    ctx.lineTo(mx, my - 102);
    ctx.lineTo(mx + 54, my - 56);
    ctx.closePath();
    ctx.fill();
    // 뾰족 탑
    ctx.fillRect(mx + 22, my - 118, 22, 64);
    ctx.beginPath();
    ctx.moveTo(mx + 18, my - 118);
    ctx.lineTo(mx + 33, my - 152);
    ctx.lineTo(mx + 48, my - 118);
    ctx.closePath();
    ctx.fill();
    // 불 켜진 노란 창문
    ctx.fillStyle = '#ffcb47';
    ctx.fillRect(mx - 22, my - 42, 12, 16);
    ctx.fillRect(mx + 2, my - 42, 12, 16);
    ctx.fillRect(mx + 29, my - 102, 8, 14);
  } else {
    // winterTree / winterVillage: 알프스 설산 봉우리 (고정 월드 좌표 기반 좌우 파노라마 연장)
    ctx.fillStyle = '#162d48';
    ctx.beginPath();
    if (minX < 0) {
      ctx.moveTo(leftEdge, sub + 8);
      ctx.lineTo(leftEdge, sub - depth * 0.24);
      ctx.lineTo(-1420, sub - depth * 0.49);
      ctx.lineTo(-1180, sub - depth * 0.25);
      ctx.lineTo(-940, sub - depth * 0.53);
      ctx.lineTo(-680, sub - depth * 0.26);
      ctx.lineTo(-460, sub - depth * 0.47);
      ctx.lineTo(-260, sub - depth * 0.24);
      ctx.lineTo(-140, sub - depth * 0.44);
      ctx.lineTo(0, sub - depth * 0.22);
    } else {
      ctx.moveTo(0, sub + 8);
    }
    ctx.lineTo(w * 0.16, sub - depth * 0.56);
    ctx.lineTo(w * 0.36, sub - depth * 0.28);
    ctx.lineTo(w * 0.54, sub - depth * 0.62);
    ctx.lineTo(w * 0.76, sub - depth * 0.3);
    ctx.lineTo(w * 0.9, sub - depth * 0.52);
    ctx.lineTo(w, sub - depth * 0.26);
    if (maxX > w) {
      ctx.lineTo(w + 220, sub - depth * 0.54);
      ctx.lineTo(w + 460, sub - depth * 0.27);
      ctx.lineTo(w + 720, sub - depth * 0.49);
      ctx.lineTo(w + 960, sub - depth * 0.25);
      ctx.lineTo(w + 1240, sub - depth * 0.52);
      ctx.lineTo(rightEdge, sub - depth * 0.24);
      ctx.lineTo(rightEdge, sub + 8);
    } else {
      ctx.lineTo(w, sub + 8);
    }
    ctx.closePath();
    ctx.fill();

    // 설산 정상 눈 모자 (중앙 + 고정 월드 좌표 확장 윙 봉우리)
    ctx.fillStyle = 'rgba(226, 242, 255, 0.72)';
    const snowPeaks: Array<[number, number, number, number]> = [
      [w * 0.16, sub - depth * 0.56, w * 0.08, depth * 0.16],
      [w * 0.54, sub - depth * 0.62, w * 0.1, depth * 0.18],
      [w * 0.9, sub - depth * 0.52, w * 0.08, depth * 0.14],
    ];
    if (minX < 0) {
      for (const [px, hFrac, sw, shFrac] of [
        [-1420, 0.49, 98, 0.15],
        [-940, 0.53, 108, 0.16],
        [-460, 0.47, 92, 0.14],
        [-140, 0.44, 86, 0.14],
      ] as const) {
        if (px >= minX - 140) {
          snowPeaks.push([px, sub - depth * hFrac, sw, depth * shFrac]);
        }
      }
    }
    if (maxX > w) {
      for (const [px, hFrac, sw, shFrac] of [
        [w + 220, 0.54, 102, 0.15],
        [w + 720, 0.49, 96, 0.14],
        [w + 1240, 0.52, 104, 0.15],
      ] as const) {
        if (px <= maxX + 140) {
          snowPeaks.push([px, sub - depth * hFrac, sw, depth * shFrac]);
        }
      }
    }
    for (const [px, py, sw, sh] of snowPeaks) {
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + sw, py + sh);
      ctx.lineTo(px, py + sh * 0.75);
      ctx.lineTo(px - sw, py + sh);
      ctx.closePath();
      ctx.fill();
    }

    // 원경 작은 전나무들
    for (let i = 0; i < 6; i++) {
      const tx = w * (0.06 + i * 0.18);
      drawPineTree(
        ctx,
        tx,
        sub - depth * 0.08,
        w * 0.06,
        depth * 0.26,
        3,
        '#143430',
        '#1d4b44',
        '#c8e4f6'
      );
    }
  }
}

export function drawAutumnWinterScapeMid(
  ctx: CanvasRenderingContext2D,
  bounds: WorldBounds,
  theme: Extract<
    SeasonalAquascapeTheme,
    'autumnMaple' | 'autumnHalloween' | 'winterTree' | 'winterVillage'
  >
): void {
  const w = bounds.width;
  const sub = bounds.substrateBaseY;
  const depth = Math.max(120, sub - bounds.waterSurfaceY);
  const rng = createSeededRng(theme === 'autumnMaple' ? 5101 : theme === 'autumnHalloween' ? 5201 : theme === 'winterTree' ? 5301 : 5401);

  if (theme === 'autumnMaple') {
    // 중앙 아치형 붉은 목조 다리
    const bridgeY = getSubstrateY(w * 0.5, bounds) - depth * 0.06;
    ctx.strokeStyle = '#681a14';
    ctx.lineWidth = Math.max(10, depth * 0.045);
    ctx.beginPath();
    ctx.moveTo(w * 0.34, bridgeY + 18);
    ctx.quadraticCurveTo(w * 0.5, bridgeY - depth * 0.1, w * 0.66, bridgeY + 18);
    ctx.stroke();

    ctx.strokeStyle = '#9c2c1e';
    ctx.lineWidth = Math.max(4, depth * 0.018);
    ctx.beginPath();
    ctx.moveTo(w * 0.35, bridgeY + 2);
    ctx.quadraticCurveTo(w * 0.5, bridgeY - depth * 0.15, w * 0.65, bridgeY + 2);
    ctx.stroke();

    // 좌우 웅장한 단풍나무 기둥과 붉고 노란 수관
    for (const side of [-1, 1] as const) {
      const baseX = side < 0 ? w * 0.14 : w * 0.86;
      const trunkY = getSubstrateY(baseX, bounds) + 4;
      const topX = side < 0 ? w * 0.24 : w * 0.76;
      const topY = sub - depth * 0.62;
      drawBranchStroke(ctx, baseX, trunkY, baseX + side * 12, trunkY - depth * 0.32, topX, topY, w * 0.028, '#4a2e1e');
      drawBranchStroke(ctx, topX, topY + 24, topX - side * w * 0.08, topY - 12, topX - side * w * 0.16, topY + 8, w * 0.015, '#583824');

      const leafColors = ['#c82e1e', '#e85824', '#f29828', '#f6c238'];
      for (let i = 0; i < 24; i++) {
        const lx = topX + (rng() - 0.5) * w * 0.26;
        const ly = topY + (rng() - 0.5) * depth * 0.26;
        const lr = clamp(w * (0.012 + rng() * 0.01), 10, 22);
        drawMapleLeaf(ctx, lx, ly, lr, rng() * Math.PI * 2, leafColors[i % leafColors.length]);
      }
    }

    drawStoneLantern(ctx, w * 0.72, getSubstrateY(w * 0.72, bounds) + 4, clamp(depth / 380, 0.8, 1.3), '#ffe188');
  } else if (theme === 'autumnHalloween') {
    // 앙상하고 뒤틀린 할로윈 고목 + 매달린 호박 등불
    const treeX = w * 0.78;
    const treeBaseY = getSubstrateY(treeX, bounds) + 6;
    drawBranchStroke(ctx, treeX, treeBaseY, treeX - 24, treeBaseY - depth * 0.34, treeX + 12, sub - depth * 0.68, w * 0.026, '#21162c');
    drawBranchStroke(ctx, treeX - 2, sub - depth * 0.45, treeX - w * 0.12, sub - depth * 0.56, treeX - w * 0.19, sub - depth * 0.48, w * 0.013, '#281b35');
    drawBranchStroke(ctx, treeX + 6, sub - depth * 0.54, treeX + w * 0.09, sub - depth * 0.66, treeX + w * 0.14, sub - depth * 0.56, w * 0.011, '#281b35');

    // 고목 가지에 매달린 작은 호박 랜턴
    const hangX = treeX - w * 0.16;
    const hangY = sub - depth * 0.44;
    ctx.strokeStyle = '#78668c';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(hangX, sub - depth * 0.51);
    ctx.lineTo(hangX, hangY);
    ctx.stroke();
    drawJackOLantern(ctx, hangX, hangY + 18, 13, 1);

    // 철제 묘지/정원 울타리
    const fenceBaseY = sub - depth * 0.02;
    ctx.strokeStyle = '#251a34';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(w * 0.06, fenceBaseY - 26);
    ctx.lineTo(w * 0.44, fenceBaseY - 26);
    ctx.stroke();
    for (let x = w * 0.08; x <= w * 0.42; x += w * 0.042) {
      ctx.beginPath();
      ctx.moveTo(x, fenceBaseY + 10);
      ctx.lineTo(x, fenceBaseY - 38);
      ctx.stroke();
    }
  } else if (theme === 'winterTree') {
    // 양옆 작은 설송
    drawPineTree(ctx, w * 0.16, getSubstrateY(w * 0.16, bounds) + 6, w * 0.13, depth * 0.48, 4, '#134436', '#1e6650', '#eaf6ff');
    drawPineTree(ctx, w * 0.84, getSubstrateY(w * 0.84, bounds) + 6, w * 0.13, depth * 0.46, 4, '#134436', '#1e6650', '#eaf6ff');

    // 중앙 초대형 크리스마스 트리
    const tx = w * 0.5;
    const ty = getSubstrateY(tx, bounds) + 8;
    const tw = w * 0.27;
    const th = depth * 0.76;
    drawPineTree(ctx, tx, ty, tw, th, 5, '#124a34', '#227852', '#f0f8ff');

    // 금빛 가랜드 리본
    ctx.strokeStyle = '#ffd85c';
    ctx.lineWidth = 3.2;
    for (let tier = 0; tier < 4; tier++) {
      const y = ty - th * (0.24 + tier * 0.15);
      const span = tw * (0.34 - tier * 0.07);
      ctx.beginPath();
      ctx.moveTo(tx - span, y - 6);
      ctx.quadraticCurveTo(tx, y + 12, tx + span, y - 4);
      ctx.stroke();
    }

    // 빛나는 오너먼트 방울
    const ornamentPalette = ['#ff4254', '#ffd648', '#52dcff', '#ff8ae2', '#ffffff'];
    for (let i = 0; i < 18; i++) {
      const level = i / 17;
      const oy = ty - th * (0.2 + level * 0.64);
      const maxSpan = tw * 0.36 * (1 - level * 0.78);
      const ox = tx + ((rng() - 0.5) * 2) * maxSpan;
      const col = ornamentPalette[i % ornamentPalette.length];
      const halo = ctx.createRadialGradient(ox, oy, 1, ox, oy, 13);
      halo.addColorStop(0, col);
      halo.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(ox, oy, 13, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(ox, oy, 4.6, 0, Math.PI * 2);
      ctx.fill();
    }

    // 꼭대기 황금 별 + 부드러운 별빛 후광
    const starY = ty - th - 4;
    const starGlow = ctx.createRadialGradient(tx, starY, 3, tx, starY, 38);
    starGlow.addColorStop(0, 'rgba(255, 240, 128, 0.86)');
    starGlow.addColorStop(0.45, 'rgba(255, 208, 72, 0.3)');
    starGlow.addColorStop(1, 'rgba(255, 190, 48, 0)');
    ctx.fillStyle = starGlow;
    ctx.beginPath();
    ctx.arc(tx, starY, 38, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffe658';
    ctx.beginPath();
    for (let p = 0; p < 10; p++) {
      const a = (p / 10) * Math.PI * 2 - Math.PI / 2;
      const rad = p % 2 === 0 ? 15 : 6.5;
      const px = tx + Math.cos(a) * rad;
      const py = starY + Math.sin(a) * rad;
      if (p === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  } else {
    // winterVillage: 산타마을 코티지 2채 + 중앙 광장 트리 & 가로등
    drawSnowCottage(ctx, w * 0.23, getSubstrateY(w * 0.23, bounds) + 6, w * 0.17, depth * 0.36, '#b85c48', '#522c24');
    drawSnowCottage(ctx, w * 0.77, getSubstrateY(w * 0.77, bounds) + 6, w * 0.16, depth * 0.34, '#5a7898', '#3c4a64');

    // 광장 트리
    const treeX = w * 0.5;
    const treeY = getSubstrateY(treeX, bounds) + 6;
    drawPineTree(ctx, treeX, treeY, w * 0.15, depth * 0.5, 4, '#144c38', '#227652', '#eff8ff');
    for (const [ox, oy, c] of [
      [treeX - 18, treeY - depth * 0.18, '#ff4858'],
      [treeX + 16, treeY - depth * 0.22, '#ffd84c'],
      [treeX - 8, treeY - depth * 0.34, '#62e0ff'],
      [treeX + 10, treeY - depth * 0.38, '#ff78d0'],
    ] as const) {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(ox, oy, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // 빈티지 가로등 2개
    for (const lx of [w * 0.39, w * 0.61]) {
      const ly = getSubstrateY(lx, bounds) + 4;
      const topY = ly - depth * 0.26;
      ctx.fillStyle = '#24303c';
      ctx.fillRect(lx - 2.5, topY, 5, ly - topY);
      ctx.fillRect(lx - 8, topY - 12, 16, 12);
      const lampHalo = ctx.createRadialGradient(lx, topY - 6, 2, lx, topY - 6, 30);
      lampHalo.addColorStop(0, 'rgba(255, 228, 134, 0.78)');
      lampHalo.addColorStop(1, 'rgba(255, 206, 92, 0)');
      ctx.fillStyle = lampHalo;
      ctx.beginPath();
      ctx.arc(lx, topY - 6, 30, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffea94';
      ctx.fillRect(lx - 5, topY - 10, 10, 8);
    }
  }
}

export function drawAutumnWinterScapeFore(
  ctx: CanvasRenderingContext2D,
  bounds: WorldBounds,
  theme: Extract<
    SeasonalAquascapeTheme,
    'autumnMaple' | 'autumnHalloween' | 'winterTree' | 'winterVillage'
  >
): void {
  const w = bounds.width;
  const rng = createSeededRng(theme === 'autumnMaple' ? 6101 : theme === 'autumnHalloween' ? 6201 : theme === 'winterTree' ? 6301 : 6401);

  if (theme === 'autumnMaple') {
    const colors = ['#c82e1e', '#e86824', '#f4a828', '#d84824'];
    for (let i = 0; i < 65; i++) {
      const lx = rng() * w;
      const ly = getSubstrateY(lx, bounds) + rng() * 14;
      drawMapleLeaf(ctx, lx, ly, 4.5 + rng() * 4.5, rng() * Math.PI * 2, colors[i % colors.length]);
    }
    // 작은 가을 버섯 무리
    for (const mx of [w * 0.18, w * 0.21, w * 0.84]) {
      const my = getSubstrateY(mx, bounds) + 6;
      ctx.fillStyle = '#e8dcc4';
      ctx.fillRect(mx - 2, my - 10, 4, 10);
      ctx.fillStyle = '#c83e28';
      ctx.beginPath();
      ctx.arc(mx, my - 10, 7, Math.PI, 0);
      ctx.fill();
    }
  } else if (theme === 'autumnHalloween') {
    drawJackOLantern(ctx, w * 0.16, getSubstrateY(w * 0.16, bounds) + 6, 20, 0);
    drawJackOLantern(ctx, w * 0.24, getSubstrateY(w * 0.24, bounds) + 8, 14, 1);
    drawJackOLantern(ctx, w * 0.85, getSubstrateY(w * 0.85, bounds) + 6, 18, 0);

    // 보글거리는 마녀의 가마솥
    const cx = w * 0.62;
    const cy = getSubstrateY(cx, bounds) + 8;
    ctx.fillStyle = '#181422';
    ctx.beginPath();
    ctx.arc(cx, cy - 14, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#32f282';
    ctx.beginPath();
    ctx.ellipse(cx, cy - 26, 14, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    const brewGlow = ctx.createRadialGradient(cx, cy - 28, 2, cx, cy - 28, 28);
    brewGlow.addColorStop(0, 'rgba(72, 255, 144, 0.45)');
    brewGlow.addColorStop(1, 'rgba(32, 220, 102, 0)');
    ctx.fillStyle = brewGlow;
    ctx.beginPath();
    ctx.arc(cx, cy - 28, 28, 0, Math.PI * 2);
    ctx.fill();
  } else if (theme === 'winterTree') {
    // 트리 밑 선물 상자 4개 & 지팡이 사탕
    drawGiftBox(ctx, w * 0.39, getSubstrateY(w * 0.39, bounds) + 6, 26, 22, '#d83044', '#ffd858');
    drawGiftBox(ctx, w * 0.44, getSubstrateY(w * 0.44, bounds) + 8, 20, 16, '#289868', '#ffffff');
    drawGiftBox(ctx, w * 0.56, getSubstrateY(w * 0.56, bounds) + 7, 28, 24, '#3474d8', '#ffd858');
    drawGiftBox(ctx, w * 0.62, getSubstrateY(w * 0.62, bounds) + 8, 18, 15, '#e89628', '#d83044');

    // 지팡이 사탕 장식
    for (const cx of [w * 0.24, w * 0.76]) {
      const cy = getSubstrateY(cx, bounds) + 6;
      ctx.strokeStyle = '#ff4454';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx, cy - 22);
      ctx.arc(cx + 5, cy - 22, 5, Math.PI, 0);
      ctx.stroke();
    }
  } else {
    // winterVillage: 목도리 두른 눈사람 소품 & 선물 상자
    const sx = w * 0.43;
    const sy = getSubstrateY(sx, bounds) + 6;
    ctx.fillStyle = '#eff6ff';
    ctx.beginPath();
    ctx.arc(sx, sy - 11, 11, 0, Math.PI * 2);
    ctx.arc(sx, sy - 27, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d83644';
    ctx.fillRect(sx - 7, sy - 21, 14, 3.5);
    ctx.fillStyle = '#242a34';
    ctx.fillRect(sx - 6, sy - 38, 12, 5);
    ctx.fillRect(sx - 9, sy - 34, 18, 2);

    drawGiftBox(ctx, w * 0.56, getSubstrateY(w * 0.56, bounds) + 6, 22, 18, '#d83644', '#ffd858');
    drawGiftBox(ctx, w * 0.6, getSubstrateY(w * 0.6, bounds) + 8, 16, 14, '#2e8c68', '#ffffff');
  }
}
