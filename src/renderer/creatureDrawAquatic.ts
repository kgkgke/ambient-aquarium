import { clamp } from '../engine/math';
import type { SpineFrame } from './fishDrawRealistic';
import type { FishEntity } from '../types/aquarium';

/**
 * 해파리 3종(긴촉수·통통 점박이·보름달)과 해마의 사실적 2D 캔버스 드로잉 모듈.
 * (shadowBlur / ctx.filter 0건, 모든 크기는 fish.length · fish.bodyHeight 비례)
 */

interface BellTransform {
  bellAngle: number;
  bendX: number;
}

function computeBellTransform(
  fish: FishEntity,
  frames: SpineFrame[]
): BellTransform {
  const bellAngle = fish.heading + Math.PI / 2;
  const cosA = Math.cos(-bellAngle);
  const sinA = Math.sin(-bellAngle);
  const tail = frames[frames.length - 1] ?? frames[0];
  const dx = tail.x - fish.x;
  const dy = tail.y - fish.y;
  const rawBend = dx * cosA - dy * sinA;
  const bendX = clamp(rawBend, -fish.length * 0.9, fish.length * 0.9);
  return { bellAngle, bendX };
}

function drawScallopedBellPath(
  ctx: CanvasRenderingContext2D,
  rx: number,
  ry: number,
  lobes: number,
  scallopDepth: number,
  topBulge = 0.08
): void {
  ctx.beginPath();
  ctx.moveTo(-rx, ry * 0.16);
  ctx.bezierCurveTo(
    -rx * 1.02,
    -ry * (0.94 + topBulge),
    -rx * 0.45,
    -ry * (1.28 + topBulge),
    0,
    -ry * (1.28 + topBulge)
  );
  ctx.bezierCurveTo(
    rx * 0.45,
    -ry * (1.28 + topBulge),
    rx * 1.02,
    -ry * (0.94 + topBulge),
    rx,
    ry * 0.16
  );

  // 물결치듯 부드러운 우산 가장자리 스캘럽
  for (let i = lobes - 1; i >= 0; i--) {
    const t0 = (i + 1) / lobes;
    const t1 = i / lobes;
    const x0 = -rx + t0 * rx * 2;
    const x1 = -rx + t1 * rx * 2;
    const xm = (x0 + x1) * 0.5;
    const arcY = ry * 0.16 + Math.sin(Math.PI * ((t0 + t1) * 0.5)) * ry * 0.16;
    ctx.quadraticCurveTo(xm, arcY + scallopDepth, x1, ry * 0.16 + Math.sin(Math.PI * t1) * ry * 0.12);
  }
  ctx.closePath();
}

function drawLongTentacleJellyfish(
  ctx: CanvasRenderingContext2D,
  fish: FishEntity,
  frames: SpineFrame[],
  time: number
): void {
  const L = fish.length;
  const phase = fish.swimPhase;
  const contraction = Math.sin(phase);
  const rx = L * 0.48 * (1 - 0.13 * contraction);
  const ry = L * 0.42 * (1 + 0.12 * contraction);
  const { bellAngle, bendX } = computeBellTransform(fish, frames);

  ctx.save();
  ctx.translate(fish.x, fish.y);
  ctx.rotate(bellAngle);

  // 1. 뒤쪽 초극세사 실촉수 7가닥 (물결 따라 우아하게 흐르는 필라멘트)
  const backCount = 7;
  for (let i = 0; i < backCount; i++) {
    const ratio = i / (backCount - 1) - 0.5;
    const startX = ratio * rx * 1.56;
    const startY = ry * 0.18;
    const len = L * (2.05 + ((i * 7) % 3) * 0.28 + 0.12 * Math.sin(i * 1.9));
    const sway1 =
      Math.sin(time * 1.35 + i * 1.15 + fish.id) * L * 0.22 +
      bendX * 0.35;
    const sway2 =
      Math.cos(time * 1.05 + i * 0.9 + fish.id) * L * 0.36 +
      bendX * 0.78;
    const sway3 =
      Math.sin(time * 0.85 + i * 1.7 + fish.id) * L * 0.44 +
      bendX * 1.08;

    const grad = ctx.createLinearGradient(startX, startY, startX + sway3, startY + len);
    grad.addColorStop(0, 'rgba(248, 240, 232, 0.46)');
    grad.addColorStop(0.55, fish.finColor);
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');

    ctx.strokeStyle = grad;
    ctx.lineWidth = Math.max(0.55, L * 0.022);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.bezierCurveTo(
      startX + sway1,
      startY + len * 0.32,
      startX + sway2,
      startY + len * 0.68,
      startX + sway3,
      startY + len
    );
    ctx.stroke();
  }

  // 2. 풍성한 프릴 구완 (Ruffled lacy oral arms 4가닥)
  const armOffsets = [-0.28, -0.09, 0.09, 0.28];
  for (let a = 0; a < armOffsets.length; a++) {
    const ax = armOffsets[a] * rx * 1.3;
    const ay = ry * 0.14;
    const armLen = L * (a === 1 || a === 2 ? 1.92 : 1.56);
    const waveA = Math.sin(time * 1.5 + a * 1.3 + fish.id) * L * 0.18 + bendX * 0.38;
    const waveB = Math.cos(time * 1.15 + a * 1.7 + fish.id) * L * 0.28 + bendX * 0.82;

    // 반투명 프릴 띠 본체
    const steps = 11;
    ctx.beginPath();
    const leftPts: Array<{ x: number; y: number }> = [];
    const rightPts: Array<{ x: number; y: number }> = [];
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const cx =
        ax +
        waveA * Math.sin(t * Math.PI * 0.9) +
        waveB * t * t +
        Math.sin(time * 2.2 - t * 6.5 + a * 1.8) * L * (0.04 + t * 0.06);
      const cy = ay + armLen * t;
      const ribbonW =
        L *
        (0.085 * (1 - t * 0.68)) *
        (0.65 + 0.45 * Math.abs(Math.sin(t * Math.PI * 4.5 - time * 2.6 + a)));
      leftPts.push({ x: cx - ribbonW, y: cy });
      rightPts.push({ x: cx + ribbonW, y: cy });
    }
    ctx.moveTo(leftPts[0].x, leftPts[0].y);
    for (let s = 1; s < leftPts.length; s++) {
      ctx.lineTo(leftPts[s].x, leftPts[s].y);
    }
    for (let s = rightPts.length - 1; s >= 0; s--) {
      ctx.lineTo(rightPts[s].x, rightPts[s].y);
    }
    ctx.closePath();

    const armGrad = ctx.createLinearGradient(ax, ay, ax + waveB, ay + armLen);
    armGrad.addColorStop(0, fish.finColor);
    armGrad.addColorStop(0.55, fish.primaryColor);
    armGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.globalAlpha = fish.opacity * 0.52;
    ctx.fillStyle = armGrad;
    ctx.fill();

    // 프릴 가장자리 밝은 빛줄기
    ctx.globalAlpha = fish.opacity * 0.42;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(0.6, L * 0.022);
    ctx.beginPath();
    for (let s = 0; s < leftPts.length; s++) {
      if (s === 0) ctx.moveTo(leftPts[s].x, leftPts[s].y);
      else ctx.lineTo(leftPts[s].x, leftPts[s].y);
    }
    ctx.stroke();
  }

  // 3. 우산 내부 은은한 펄 발광 코어
  ctx.globalAlpha = fish.opacity * 0.56;
  const coreGrad = ctx.createRadialGradient(0, -ry * 0.25, L * 0.03, 0, -ry * 0.25, rx * 0.72);
  coreGrad.addColorStop(0, '#ffffff');
  coreGrad.addColorStop(0.42, fish.finColor);
  coreGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = coreGrad;
  ctx.beginPath();
  ctx.ellipse(0, -ry * 0.24, rx * 0.66, ry * 0.56, 0, 0, Math.PI * 2);
  ctx.fill();

  // 4. 반투명 우산 갓 (벨)
  ctx.globalAlpha = fish.opacity * 0.84;
  drawScallopedBellPath(ctx, rx, ry, 6, L * 0.045, 0.08);
  const bellGrad = ctx.createRadialGradient(
    -rx * 0.16,
    -ry * 0.55,
    L * 0.04,
    0,
    -ry * 0.35,
    rx * 1.15
  );
  bellGrad.addColorStop(0, 'rgba(255, 255, 255, 0.76)');
  bellGrad.addColorStop(0.55, fish.primaryColor);
  bellGrad.addColorStop(1, 'rgba(218, 232, 245, 0.38)');
  ctx.fillStyle = bellGrad;
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.58)';
  ctx.lineWidth = Math.max(0.8, L * 0.028);
  ctx.stroke();

  // 5. 컴퍼스 해파리 방사형 왕관 줄무늬
  ctx.globalAlpha = fish.opacity * 0.48;
  ctx.strokeStyle = fish.secondaryColor;
  ctx.lineWidth = Math.max(1.0, L * 0.045);
  ctx.lineCap = 'round';
  const stripePositions = [-0.72, -0.44, -0.16, 0.16, 0.44, 0.72];
  for (const sp of stripePositions) {
    ctx.beginPath();
    ctx.moveTo(sp * rx * 0.12, -ry * 1.12);
    ctx.quadraticCurveTo(
      sp * rx * 0.62,
      -ry * 0.58,
      sp * rx * 0.9,
      ry * 0.06
    );
    ctx.stroke();
  }

  // 6. 상단 유리질 하이라이트 아크
  ctx.globalAlpha = fish.opacity * 0.55;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = Math.max(1.0, L * 0.036);
  ctx.beginPath();
  ctx.ellipse(-rx * 0.18, -ry * 0.68, rx * 0.36, ry * 0.2, -0.25, Math.PI * 1.08, Math.PI * 1.85);
  ctx.stroke();

  // 7. 앞쪽 초극세사 실촉수 3가닥 (입체감)
  ctx.globalAlpha = fish.opacity * 0.62;
  for (let i = 0; i < 3; i++) {
    const startX = (i - 1) * rx * 0.68;
    const startY = ry * 0.24;
    const len = L * (1.85 + i * 0.25);
    const s1 = Math.sin(time * 1.45 + i * 2.1 + fish.id) * L * 0.18 + bendX * 0.36;
    const s2 = Math.cos(time * 1.1 + i * 1.4 + fish.id) * L * 0.28 + bendX * 0.85;
    const grad = ctx.createLinearGradient(startX, startY, startX + s2, startY + len);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.52)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.strokeStyle = grad;
    ctx.lineWidth = Math.max(0.5, L * 0.02);
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.bezierCurveTo(
      startX + s1,
      startY + len * 0.36,
      startX + s2 * 0.85,
      startY + len * 0.72,
      startX + s2,
      startY + len
    );
    ctx.stroke();
  }

  ctx.restore();
}

function drawChubbyJellyfish(
  ctx: CanvasRenderingContext2D,
  fish: FishEntity,
  frames: SpineFrame[],
  time: number
): void {
  const L = fish.length;
  const phase = fish.swimPhase;
  const contraction = Math.sin(phase);
  const rx = L * 0.56 * (1 - 0.15 * contraction);
  const ry = L * 0.46 * (1 + 0.14 * contraction);
  const { bellAngle, bendX } = computeBellTransform(fish, frames);

  ctx.save();
  ctx.translate(fish.x, fish.y);
  ctx.rotate(bellAngle);

  // 1. 짧고 통통한 프릴 다리 5개 + 끝부분 물방울 펜던트
  const armConfigs = [
    { xRatio: -0.44, lenMul: 0.62, tip: true },
    { xRatio: -0.22, lenMul: 0.74, tip: false },
    { xRatio: 0.0, lenMul: 0.82, tip: true },
    { xRatio: 0.22, lenMul: 0.72, tip: false },
    { xRatio: 0.44, lenMul: 0.64, tip: true },
  ];

  for (let i = 0; i < armConfigs.length; i++) {
    const cfg = armConfigs[i];
    const ax = cfg.xRatio * rx * 1.18;
    const ay = ry * 0.16;
    const armLen = L * cfg.lenMul;
    const tipX =
      ax +
      Math.sin(time * 2.1 + i * 1.4 + fish.id) * L * 0.09 +
      bendX * 0.45;
    const tipY = ay + armLen;

    // 중앙 줄기
    ctx.globalAlpha = fish.opacity * 0.74;
    ctx.strokeStyle = fish.primaryColor;
    ctx.lineWidth = Math.max(1.8, L * 0.085);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.quadraticCurveTo((ax + tipX) * 0.5 + bendX * 0.2, ay + armLen * 0.5, tipX, tipY);
    ctx.stroke();

    // 몽실몽실 뭉게구름형 프릴 (배추 모양 프릴)
    const puffCount = 5;
    for (let p = 0; p < puffCount; p++) {
      const t = (p + 0.6) / puffCount;
      const px =
        ax +
        (tipX - ax) * t +
        Math.sin(t * 7 + time * 3.1 + i) * L * 0.035;
      const py = ay + armLen * t * 0.86;
      const puffR = L * (0.068 + 0.04 * Math.sin(t * Math.PI));

      ctx.globalAlpha = fish.opacity * 0.54;
      ctx.fillStyle = fish.finColor;
      ctx.beginPath();
      ctx.arc(px - puffR * 0.45, py, puffR * 0.82, 0, Math.PI * 2);
      ctx.arc(px + puffR * 0.45, py + puffR * 0.18, puffR * 0.78, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = fish.opacity * 0.72;
      ctx.fillStyle = fish.secondaryColor;
      ctx.beginPath();
      ctx.arc(px, py + puffR * 0.25, puffR * 0.44, 0, Math.PI * 2);
      ctx.fill();
    }

    // 귀여운 빛나는 물방울 곤봉 팁
    if (cfg.tip) {
      const dropLen = L * 0.22;
      const dropW = L * 0.068;
      const dropTilt = Math.sin(time * 2.0 + i * 1.9 + fish.id) * 0.16;
      ctx.save();
      ctx.translate(tipX, tipY + dropLen * 0.35);
      ctx.rotate(dropTilt);
      ctx.globalAlpha = fish.opacity * 0.84;
      ctx.fillStyle = fish.primaryColor;
      ctx.beginPath();
      ctx.ellipse(0, 0, dropW, dropLen * 0.52, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = fish.opacity * 0.86;
      ctx.fillStyle = fish.secondaryColor;
      ctx.beginPath();
      ctx.ellipse(0, dropLen * 0.05, dropW * 0.42, dropLen * 0.34, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // 2. 포동포동 갓 안쪽 은은한 코어 빛
  ctx.globalAlpha = fish.opacity * 0.72;
  const innerGrad = ctx.createRadialGradient(0, -ry * 0.22, L * 0.03, 0, -ry * 0.22, rx * 0.74);
  innerGrad.addColorStop(0, fish.secondaryColor);
  innerGrad.addColorStop(0.55, fish.finColor);
  innerGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = innerGrad;
  ctx.beginPath();
  ctx.ellipse(0, -ry * 0.2, rx * 0.72, ry * 0.55, 0, 0, Math.PI * 2);
  ctx.fill();

  // 3. 통통한 푸른 돔 갓
  ctx.globalAlpha = fish.opacity * 0.88;
  drawScallopedBellPath(ctx, rx, ry, 7, L * 0.05, 0.12);
  const bellGrad = ctx.createRadialGradient(
    -rx * 0.22,
    -ry * 0.6,
    L * 0.05,
    0,
    -ry * 0.3,
    rx * 1.12
  );
  bellGrad.addColorStop(0, fish.finColor);
  bellGrad.addColorStop(0.58, fish.primaryColor);
  bellGrad.addColorStop(1, 'rgba(18, 72, 168, 0.66)');
  ctx.fillStyle = bellGrad;
  ctx.fill();

  ctx.strokeStyle = fish.secondaryColor;
  ctx.lineWidth = Math.max(0.85, L * 0.032);
  ctx.stroke();

  // 4. 시그니처 밝은 물방울 점박이 무늬 (가장자리 + 윗 돔)
  ctx.globalAlpha = fish.opacity * 0.88;
  ctx.fillStyle = fish.secondaryColor;
  const rimDotAngles = [-0.82, -0.58, -0.34, -0.1, 0.14, 0.38, 0.62, 0.82];
  for (let d = 0; d < rimDotAngles.length; d++) {
    const a = rimDotAngles[d];
    const dx = a * rx * 0.92;
    const dy = -ry * 0.06 + (1 - a * a) * ry * 0.14;
    const r = L * (d % 2 === 0 ? 0.044 : 0.032);
    ctx.beginPath();
    ctx.arc(dx, dy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const crownDots: Array<[number, number, number]> = [
    [-0.45, -0.45, 0.038],
    [-0.18, -0.68, 0.028],
    [0.14, -0.78, 0.034],
    [0.48, -0.42, 0.042],
    [0.02, -0.36, 0.03],
    [-0.64, -0.22, 0.028],
    [0.64, -0.24, 0.03],
  ];
  for (const [ux, uy, sr] of crownDots) {
    ctx.beginPath();
    ctx.arc(ux * rx, uy * ry, L * sr, 0, Math.PI * 2);
    ctx.fill();
  }

  // 5. 귀여운 유리질 광택 아크
  ctx.globalAlpha = fish.opacity * 0.56;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = Math.max(1.1, L * 0.042);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.ellipse(-rx * 0.24, -ry * 0.68, rx * 0.34, ry * 0.18, -0.32, Math.PI * 1.1, Math.PI * 1.85);
  ctx.stroke();

  ctx.restore();
}

function drawMoonJellyfish(
  ctx: CanvasRenderingContext2D,
  fish: FishEntity,
  frames: SpineFrame[],
  time: number
): void {
  const L = fish.length;
  const phase = fish.swimPhase;
  const contraction = Math.sin(phase);
  const rx = L * 0.66 * (1 - 0.11 * contraction);
  const ry = L * 0.36 * (1 + 0.1 * contraction);
  const { bellAngle } = computeBellTransform(fish, frames);

  ctx.save();
  ctx.translate(fish.x, fish.y);
  ctx.rotate(bellAngle);

  // 1. 긴 촉수 없음! 가장자리 초단형 여린 섬모 16가닥만 살짝 흔들림
  ctx.strokeStyle = 'rgba(232, 246, 255, 0.42)';
  ctx.lineWidth = Math.max(0.45, L * 0.015);
  ctx.lineCap = 'round';
  const fringeCount = 16;
  for (let i = 0; i < fringeCount; i++) {
    const ratio = i / (fringeCount - 1) - 0.5;
    const fx = ratio * rx * 1.86;
    const fy = ry * 0.14 + Math.sin(Math.PI * (ratio + 0.5)) * ry * 0.18;
    const fLen = L * (0.11 + (i % 3) * 0.025);
    const flutter = Math.sin(time * 2.8 + i * 0.9 + fish.id) * L * 0.032;
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.quadraticCurveTo(fx + flutter * 0.5, fy + fLen * 0.55, fx + flutter, fy + fLen);
    ctx.stroke();
  }

  // 2. 갓 바로 아래로 살짝만 비치는 투명 레이스 주름 (길게 늘어지지 않음)
  ctx.globalAlpha = fish.opacity * 0.34;
  ctx.fillStyle = fish.primaryColor;
  ctx.beginPath();
  ctx.ellipse(-rx * 0.18, ry * 0.12, rx * 0.24, ry * 0.3, -0.25, 0, Math.PI * 2);
  ctx.ellipse(rx * 0.18, ry * 0.12, rx * 0.24, ry * 0.3, 0.25, 0, Math.PI * 2);
  ctx.fill();

  // 3. 수정처럼 맑고 넓은 접시형 갓 (Moon saucer bell)
  ctx.globalAlpha = fish.opacity * 0.72;
  drawScallopedBellPath(ctx, rx, ry, 8, L * 0.025, 0.04);
  const saucerGrad = ctx.createRadialGradient(
    0,
    -ry * 0.38,
    rx * 0.08,
    0,
    -ry * 0.28,
    rx * 1.08
  );
  saucerGrad.addColorStop(0, 'rgba(235, 248, 255, 0.22)');
  saucerGrad.addColorStop(0.65, fish.primaryColor);
  saucerGrad.addColorStop(0.92, 'rgba(238, 248, 255, 0.58)');
  saucerGrad.addColorStop(1, 'rgba(255, 255, 255, 0.72)');
  ctx.fillStyle = saucerGrad;
  ctx.fill();

  ctx.strokeStyle = 'rgba(242, 250, 255, 0.76)';
  ctx.lineWidth = Math.max(0.9, L * 0.03);
  ctx.stroke();

  // 4. 거미줄처럼 섬세한 방사관 (12줄)
  ctx.globalAlpha = fish.opacity * 0.28;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = Math.max(0.45, L * 0.014);
  for (let c = 0; c < 12; c++) {
    const u = (c / 11) * 2 - 1;
    ctx.beginPath();
    ctx.moveTo(u * rx * 0.12, -ry * 0.56);
    ctx.quadraticCurveTo(u * rx * 0.52, -ry * 0.34, u * rx * 0.94, ry * 0.1);
    ctx.stroke();
  }

  // 5. 보름달 해파리의 상징: 투명한 갓 중앙의 4잎 클로버 / 말굽 모양 생식선 (핑크·라벤더)
  const cloverCenterY = -ry * 0.42;
  const ringOffsets: Array<[number, number, number]> = [
    [-rx * 0.19, cloverCenterY - ry * 0.14, 0.6],
    [rx * 0.19, cloverCenterY - ry * 0.14, 2.54],
    [-rx * 0.21, cloverCenterY + ry * 0.16, -0.6],
    [rx * 0.21, cloverCenterY + ry * 0.16, -2.54],
  ];
  const lobeR = L * 0.095 * (1 + 0.06 * Math.sin(phase));
  ctx.lineCap = 'round';
  for (const [lx, ly, rot] of ringOffsets) {
    ctx.globalAlpha = fish.opacity * 0.68;
    ctx.strokeStyle = fish.secondaryColor;
    ctx.lineWidth = Math.max(1.8, L * 0.056);
    ctx.beginPath();
    ctx.arc(lx, ly, lobeR, rot - 1.75, rot + 1.75);
    ctx.stroke();

    ctx.globalAlpha = fish.opacity * 0.62;
    ctx.strokeStyle = fish.finColor;
    ctx.lineWidth = Math.max(0.85, L * 0.025);
    ctx.beginPath();
    ctx.arc(lx, ly, lobeR * 0.92, rot - 1.55, rot + 1.55);
    ctx.stroke();
  }

  // 6. 유리돔 은은한 상단 아크 하이라이트
  ctx.globalAlpha = fish.opacity * 0.48;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = Math.max(0.9, L * 0.03);
  ctx.beginPath();
  ctx.ellipse(-rx * 0.2, -ry * 0.72, rx * 0.42, ry * 0.16, -0.18, Math.PI * 1.12, Math.PI * 1.85);
  ctx.stroke();

  ctx.restore();
}

export function drawRealisticJellyfish(
  ctx: CanvasRenderingContext2D,
  fish: FishEntity,
  frames: SpineFrame[],
  time: number
): void {
  if (fish.species === 'jellyfishLong') {
    drawLongTentacleJellyfish(ctx, fish, frames, time);
  } else if (fish.species === 'jellyfishChubby') {
    drawChubbyJellyfish(ctx, fish, frames, time);
  } else if (fish.species === 'jellyfishMoon') {
    drawMoonJellyfish(ctx, fish, frames, time);
  }
}

export function drawRealisticJellyfishNightGlow(
  ctx: CanvasRenderingContext2D,
  fish: FishEntity,
  time: number,
  glowStrength: number
): void {
  if (fish.opacity <= 0.05 || glowStrength <= 0.01) return;

  const L = fish.length;
  const phase = fish.swimPhase;
  const contraction = Math.sin(phase);
  const bellAngle = fish.heading + Math.PI / 2;
  const shimmer = 0.88 + 0.12 * Math.sin(time * 1.9 + fish.id * 1.4);
  const alpha = clamp(fish.opacity * glowStrength * shimmer, 0, 1);

  ctx.save();
  ctx.translate(fish.x, fish.y);
  ctx.rotate(bellAngle);

  if (fish.species === 'jellyfishMoon') {
    const rx = L * 0.66 * (1 - 0.11 * contraction);
    const ry = L * 0.36 * (1 + 0.1 * contraction);
    const cloverCenterY = -ry * 0.42;
    const lobeR = L * 0.1;

    // 4잎 클로버 중앙 발광 + 유리갓 가장자리 은은한 아우라
    const glowGrad = ctx.createRadialGradient(0, cloverCenterY, L * 0.02, 0, cloverCenterY, rx * 0.85);
    glowGrad.addColorStop(0, fish.secondaryColor);
    glowGrad.addColorStop(0.55, fish.primaryColor);
    glowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.globalAlpha = alpha * 0.28;
    ctx.fillStyle = glowGrad;
    ctx.beginPath();
    ctx.ellipse(0, cloverCenterY, rx * 0.82, ry * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();

    const ringOffsets: Array<[number, number, number]> = [
      [-rx * 0.19, cloverCenterY - ry * 0.14, 0.6],
      [rx * 0.19, cloverCenterY - ry * 0.14, 2.54],
      [-rx * 0.21, cloverCenterY + ry * 0.16, -0.6],
      [rx * 0.21, cloverCenterY + ry * 0.16, -2.54],
    ];
    ctx.lineCap = 'round';
    ctx.strokeStyle = fish.finColor;
    ctx.lineWidth = Math.max(1.8, L * 0.06);
    ctx.globalAlpha = alpha * 0.46;
    for (const [lx, ly, rot] of ringOffsets) {
      ctx.beginPath();
      ctx.arc(lx, ly, lobeR, rot - 1.7, rot + 1.7);
      ctx.stroke();
    }

    drawScallopedBellPath(ctx, rx, ry, 8, L * 0.025, 0.04);
    ctx.globalAlpha = alpha * 0.24;
    ctx.strokeStyle = fish.primaryColor;
    ctx.lineWidth = Math.max(1.0, L * 0.036);
    ctx.stroke();
  } else if (fish.species === 'jellyfishChubby') {
    const rx = L * 0.56 * (1 - 0.15 * contraction);
    const ry = L * 0.46 * (1 + 0.14 * contraction);

    // 갓 내부 & 물방울 점박이·곤봉 끝 발광
    const innerGrad = ctx.createRadialGradient(0, -ry * 0.25, L * 0.03, 0, -ry * 0.22, rx * 0.88);
    innerGrad.addColorStop(0, fish.secondaryColor);
    innerGrad.addColorStop(0.55, fish.primaryColor);
    innerGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.globalAlpha = alpha * 0.34;
    ctx.fillStyle = innerGrad;
    ctx.beginPath();
    ctx.ellipse(0, -ry * 0.22, rx * 0.84, ry * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = alpha * 0.46;
    ctx.fillStyle = fish.secondaryColor;
    const rimDotAngles = [-0.82, -0.58, -0.34, -0.1, 0.14, 0.38, 0.62, 0.82];
    for (let d = 0; d < rimDotAngles.length; d++) {
      const a = rimDotAngles[d];
      const dx = a * rx * 0.92;
      const dy = -ry * 0.06 + (1 - a * a) * ry * 0.14;
      const r = L * (d % 2 === 0 ? 0.05 : 0.038);
      ctx.beginPath();
      ctx.arc(dx, dy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (fish.species === 'jellyfishLong') {
    const rx = L * 0.48 * (1 - 0.13 * contraction);
    const ry = L * 0.42 * (1 + 0.12 * contraction);

    const crownGrad = ctx.createRadialGradient(0, -ry * 0.32, L * 0.03, 0, -ry * 0.25, rx * 0.9);
    crownGrad.addColorStop(0, fish.finColor);
    crownGrad.addColorStop(0.58, fish.primaryColor);
    crownGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.globalAlpha = alpha * 0.3;
    ctx.fillStyle = crownGrad;
    ctx.beginPath();
    ctx.ellipse(0, -ry * 0.26, rx * 0.88, ry * 0.76, 0, 0, Math.PI * 2);
    ctx.fill();

    drawScallopedBellPath(ctx, rx, ry, 6, L * 0.045, 0.08);
    ctx.globalAlpha = alpha * 0.22;
    ctx.strokeStyle = fish.finColor;
    ctx.lineWidth = Math.max(0.9, L * 0.034);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * 귀여운 직립 해마 드로잉: 튜브형 주둥이, 작은 왕관, 팔랑이는 등지느러미, 나선형 말린 꼬리.
 */
export function drawRealisticSeahorse(
  ctx: CanvasRenderingContext2D,
  fish: FishEntity,
  time: number
): void {
  const S = fish.length * 0.52;
  const facing = Math.cos(fish.heading) >= 0 ? 1 : -1;
  const speedNorm = clamp(fish.speed / 28, 0, 1);
  const leanAngle =
    0.08 + speedNorm * 0.14 + Math.sin(time * 1.7 + fish.id * 1.3) * 0.04;
  const tailCurlShift = Math.sin(fish.swimPhase * 0.65 + fish.id) * 0.14;
  const dorsalFlutter = Math.sin(time * 16 + fish.id * 1.7);

  ctx.save();
  ctx.translate(fish.x, fish.y);
  ctx.scale(facing, 1);
  ctx.rotate(leanAngle);

  // 1. 빠르게 팔랑이는 반투명 등지느러미 (힐링 부유감)
  ctx.save();
  ctx.globalAlpha = fish.opacity * 0.74;
  ctx.fillStyle = fish.finColor;
  ctx.beginPath();
  ctx.moveTo(-S * 0.2, -S * 0.14);
  ctx.quadraticCurveTo(
    -S * (0.58 + dorsalFlutter * 0.07),
    -S * 0.1,
    -S * (0.56 - dorsalFlutter * 0.05),
    S * 0.14
  );
  ctx.quadraticCurveTo(
    -S * (0.48 + dorsalFlutter * 0.06),
    S * 0.34,
    -S * 0.18,
    S * 0.26
  );
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = Math.max(0.55, S * 0.035);
  for (let r = 0; r < 4; r++) {
    const rt = r / 3;
    ctx.beginPath();
    ctx.moveTo(-S * 0.2, -S * 0.08 + rt * S * 0.3);
    ctx.lineTo(
      -S * (0.52 + (r % 2 === 0 ? dorsalFlutter : -dorsalFlutter) * 0.06),
      -S * 0.04 + rt * S * 0.32
    );
    ctx.stroke();
  }
  ctx.restore();

  // 2. 아치형 목 + 동글동글 배 + 우아하게 말린 꼬리 본체
  ctx.save();
  ctx.globalAlpha = fish.opacity;
  const tailTipX = S * (0.28 + tailCurlShift * 0.35);
  const tailTipY = S * (0.86 - tailCurlShift * 0.25);

  ctx.beginPath();
  // 머리 꼭대기 -> 주둥이 -> 턱 -> 볼록한 배 -> 꼬리 끝(바깥쪽 곡선)
  ctx.moveTo(-S * 0.08, -S * 0.88);
  ctx.quadraticCurveTo(S * 0.14, -S * 0.9, S * 0.22, -S * 0.72);
  // 튜브형 주둥이
  ctx.lineTo(S * 0.58, -S * 0.64);
  ctx.quadraticCurveTo(S * 0.62, -S * 0.58, S * 0.58, -S * 0.52);
  ctx.lineTo(S * 0.16, -S * 0.54);
  // 목 앞선 & 볼록한 가슴배
  ctx.quadraticCurveTo(S * 0.02, -S * 0.34, S * 0.22, -S * 0.12);
  ctx.bezierCurveTo(
    S * 0.38,
    S * 0.1,
    S * 0.24,
    S * 0.42,
    -S * 0.02,
    S * 0.64
  );
  // 말린 꼬리 외곽 곡선 (나선형 감김)
  ctx.bezierCurveTo(
    -S * 0.24,
    S * 0.84,
    -S * 0.14,
    S * 1.16,
    S * 0.2,
    S * 1.1
  );
  ctx.bezierCurveTo(
    S * 0.42,
    S * 1.04,
    S * 0.4,
    S * 0.78,
    tailTipX,
    tailTipY
  );
  // 꼬리 내측 -> 등라인 복귀
  ctx.bezierCurveTo(
    S * 0.14,
    S * 0.84,
    S * 0.22,
    S * 0.98,
    S * 0.1,
    S * 1.0
  );
  ctx.bezierCurveTo(
    -S * 0.08,
    S * 1.02,
    -S * 0.12,
    S * 0.78,
    -S * 0.02,
    S * 0.52
  );
  ctx.bezierCurveTo(
    -S * 0.24,
    S * 0.28,
    -S * 0.26,
    -S * 0.14,
    -S * 0.16,
    -S * 0.38
  );
  ctx.quadraticCurveTo(-S * 0.22, -S * 0.64, -S * 0.08, -S * 0.88);
  ctx.closePath();

  const bodyGrad = ctx.createLinearGradient(-S * 0.2, -S * 0.8, S * 0.35, S * 0.6);
  bodyGrad.addColorStop(0, fish.primaryColor);
  bodyGrad.addColorStop(0.48, fish.secondaryColor);
  bodyGrad.addColorStop(1, fish.primaryColor);
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 248, 224, 0.55)';
  ctx.lineWidth = Math.max(0.7, S * 0.042);
  ctx.stroke();

  // 3. 몸통 골판 가로 마디 무늬
  ctx.strokeStyle = 'rgba(120, 68, 22, 0.22)';
  ctx.lineWidth = Math.max(0.6, S * 0.038);
  ctx.lineCap = 'round';
  const rings: Array<[number, number, number, number]> = [
    [-S * 0.12, -S * 0.34, S * 0.08, -S * 0.3],
    [-S * 0.18, -S * 0.18, S * 0.17, -S * 0.12],
    [-S * 0.2, 0.0, S * 0.26, S * 0.06],
    [-S * 0.18, S * 0.18, S * 0.24, S * 0.24],
    [-S * 0.12, S * 0.36, S * 0.14, S * 0.4],
    [-S * 0.06, S * 0.52, S * 0.06, S * 0.56],
  ];
  for (const [x1, y1, x2, y2] of rings) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo((x1 + x2) * 0.5, (y1 + y2) * 0.5 + S * 0.04, x2, y2);
    ctx.stroke();
  }

  // 4. 머리 위 귀여운 작은 왕관 돌기 3개
  ctx.fillStyle = fish.finColor;
  ctx.beginPath();
  ctx.moveTo(-S * 0.12, -S * 0.85);
  ctx.lineTo(-S * 0.18, -S * 0.99);
  ctx.lineTo(-S * 0.04, -S * 0.89);
  ctx.lineTo(S * 0.01, -S * 1.02);
  ctx.lineTo(S * 0.08, -S * 0.88);
  ctx.lineTo(S * 0.18, -S * 0.96);
  ctx.lineTo(S * 0.13, -S * 0.82);
  ctx.closePath();
  ctx.fill();

  // 5. 뺨 옆 작은 지느러미 귀
  const cheekWave = Math.sin(time * 12 + fish.id) * 0.22;
  ctx.save();
  ctx.translate(-S * 0.04, -S * 0.58);
  ctx.rotate(cheekWave);
  ctx.globalAlpha = fish.opacity * 0.65;
  ctx.fillStyle = fish.finColor;
  ctx.beginPath();
  ctx.ellipse(-S * 0.08, 0, S * 0.1, S * 0.07, -0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 6. 동그랗고 초롱초롱한 눈
  const ex = S * 0.09;
  const ey = -S * 0.7;
  const er = Math.max(1.8, S * 0.12);
  ctx.fillStyle = '#fff5cf';
  ctx.beginPath();
  ctx.arc(ex, ey, er, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#121820';
  ctx.beginPath();
  ctx.arc(ex + er * 0.15, ey, er * 0.62, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.beginPath();
  ctx.arc(ex - er * 0.24, ey - er * 0.24, er * 0.28, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
  ctx.restore();
}
